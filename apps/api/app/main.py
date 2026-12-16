import asyncio
import json
import sqlite3
import time
import uuid
from typing import Optional
from urllib.parse import quote
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from .auth import (
    create_access_token,
    get_optional_user_id,
    hash_password,
    require_user_id,
    verify_password,
)
from .config import Settings, get_settings
from .db.repository import Repository
from .engine import (
    ModelRouter,
    TransformCache,
    build_local_suggestions,
    summarize_conversation,
    verify_semantic_preservation,
)
from .prompts.builder import build_prompts, strip_ai_cliches
from .providers.base import AIProviderAdapter, ProviderError
from .providers.factory import create_provider
from .rate_limit import SlidingWindowRateLimiter
from .schemas import (
    AuthSession,
    AuthUser,
    BridgeChannel,
    BridgeReturnPath,
    BridgeWebhookRequest,
    BridgeWebhookResponse,
    CommunicationContext,
    LocalSuggestRequest,
    LocalSuggestResponse,
    LoginRequest,
    RegisterRequest,
    SitePermission,
    SitePermissionRequest,
    SummarizeRequest,
    SummarizeResponse,
    TransformOption,
    TransformRequest,
    TransformResponse,
    UserPreferences,
)

CHANNEL_DEFAULT_CONTEXT: dict[BridgeChannel, CommunicationContext] = {
    "whatsapp_business": "customer_support",
    "telegram": "friend",
    "slack": "colleague",
    "gmail": "professor",
    "linkedin": "recruiter",
    "x": "social_media",
}


def _build_return_path(channel: BridgeChannel, suggested_text: str) -> BridgeReturnPath:
    encoded = quote(suggested_text)
    if channel == "whatsapp_business":
        return BridgeReturnPath(
            mode="deep_link",
            deep_link_url=f"https://wa.me/?text={encoded}",
            summary="Open WhatsApp with reply prefilled, or inject directly in WhatsApp Web via Chrome Extension.",
        )
    if channel == "gmail":
        return BridgeReturnPath(
            mode="deep_link",
            deep_link_url=f"https://mail.google.com/mail/?view=cm&fs=1&body={encoded}",
            summary="Open Gmail compose prefilled, or insert directly into Gmail via Chrome Extension.",
        )
    if channel == "linkedin":
        return BridgeReturnPath(
            mode="deep_link",
            deep_link_url=f"https://www.linkedin.com/feed/?shareActive=true&text={encoded}",
            summary="Inject directly into LinkedIn via Chrome Extension or open LinkedIn composer.",
        )
    if channel == "x":
        return BridgeReturnPath(
            mode="deep_link",
            deep_link_url=f"https://x.com/intent/tweet?text={encoded}",
            summary="Open X post/reply intent prefilled, or inject directly on x.com via Chrome Extension.",
        )
    return BridgeReturnPath(
        mode="webhook_reply",
        deep_link_url=None,
        summary=f"Ready for human-approved webhook dispatch back to {channel}.",
    )


def create_app(
    settings_override: Optional[Settings] = None,
    provider_override: Optional[AIProviderAdapter] = None,
) -> FastAPI:
    cfg = settings_override or get_settings()
    repo = Repository(cfg.database_url)
    limiter = SlidingWindowRateLimiter(max_per_minute=cfg.rate_limit_per_minute)
    provider = provider_override or create_provider(cfg)
    cache = TransformCache()
    router = ModelRouter(cfg, primary_override=provider_override)
    metrics_state = {"local_suggest_count": 0, "transform_count": 0}

    app = FastAPI(title="Vani Multilingual AI Companion API", version="0.2.0")
    app.state.repo = repo
    app.state.limiter = limiter
    app.state.provider = provider
    app.state.cache = cache
    app.state.router = router
    app.state.settings = cfg

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(cfg.allowed_origins) or ["*"],
        allow_origin_regex=r"^chrome-extension://.*$",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/v1/health")
    async def health() -> dict:
        ok = await app.state.provider.health_check()
        return {"status": "ok" if ok else "degraded", "provider": app.state.provider.name}

    @app.post("/v1/auth/register", response_model=AuthSession)
    async def register(body: RegisterRequest) -> AuthSession:
        try:
            user = repo.create_user(body.email, hash_password(body.password), body.display_name)
        except sqlite3.IntegrityError as exc:
            raise HTTPException(
                status_code=409,
                detail={
                    "code": "EMAIL_EXISTS",
                    "user_message": "An account with this email already exists.",
                    "retryable": False,
                },
            ) from exc
        token = create_access_token(user.id, user.email, cfg.jwt_secret)
        return AuthSession(access_token=token, user=user)

    @app.post("/v1/auth/login", response_model=AuthSession)
    async def login(body: LoginRequest) -> AuthSession:
        rec = repo.get_user_by_email(body.email)
        if not rec or not verify_password(body.password, rec["password_hash"]):
            raise HTTPException(
                status_code=401,
                detail={
                    "code": "INVALID_CREDENTIALS",
                    "user_message": "Invalid email or password.",
                    "retryable": False,
                },
            )
        user = AuthUser(id=rec["id"], email=rec["email"], display_name=rec["display_name"])
        token = create_access_token(user.id, user.email, cfg.jwt_secret)
        return AuthSession(access_token=token, user=user)

    async def _run_transform_pipeline(
        body: TransformRequest,
        request: Request,
        user_id: Optional[str],
    ) -> TransformResponse:
        client_host = request.client.host if request.client else "unknown"
        subject_key = f"user:{user_id}" if user_id else f"anon:{client_host}"
        limiter.check(subject_key)

        count = repo.increment_usage(subject_key)
        limit = cfg.daily_free_limit if user_id else 10
        if count > limit:
            raise HTTPException(
                status_code=429,
                detail={
                    "code": "QUOTA_EXCEEDED" if user_id else "TRIAL_LIMIT_REACHED",
                    "user_message": (
                        "Daily free limit reached. Your original text is untouched."
                        if user_id
                        else "Free guest preview limit reached—sign in for 50 free improvements every day."
                    ),
                    "retryable": False,
                },
            )

        t0 = time.perf_counter()
        metrics_state["transform_count"] += 1
        route_tier = router.classify_tier(body)
        active_provider = router.select_provider(route_tier)
        cache_key = cache.build_key(body, active_provider.name)
        cached_payload = cache.get(cache_key)
        cache_hit = cached_payload is not None

        if cached_payload is None:
            system_prompt, user_prompt = build_prompts(body)
            try:
                result = await active_provider.transform(body, system_prompt, user_prompt)
            except ProviderError as exc:
                raise HTTPException(
                    status_code=exc.status_code,
                    detail={"code": exc.code, "user_message": exc.user_message, "retryable": exc.retryable},
                ) from exc
            payload = dict(result.payload)
            payload["_provider"] = result.provider
            payload["_model"] = result.model
            cache.set(cache_key, payload)
        else:
            payload = cached_payload

        primary_raw = payload["primary"]
        primary_text = strip_ai_cliches(str(primary_raw.get("text", "")))
        semantic_ok, missing_facts = verify_semantic_preservation(body.text, primary_text, body.action)
        reassurance = primary_raw.get("reassurance_note")
        if not semantic_ok and missing_facts:
            reassurance = (
                f"{reassurance + ' ' if reassurance else ''}"
                f"(Check original details retained: {', '.join(missing_facts)})"
            )

        primary = TransformOption(
            label=str(primary_raw.get("label", "Suggested")),
            variant_key=primary_raw.get("variant_key"),
            text=primary_text,
            reassurance_note=reassurance,
        )
        alternatives = [
            TransformOption(
                label=str(alt.get("label", "Alternative")),
                variant_key=alt.get("variant_key"),
                text=strip_ai_cliches(str(alt.get("text", ""))),
            )
            for alt in payload.get("alternatives", [])
        ]

        local_meta = build_local_suggestions(
            LocalSuggestRequest(
                text=body.text,
                context=body.context,
                target_language=body.target_language,
                generation_mode=body.generation_mode,
            )
        )
        elapsed_ms = max(1, int((time.perf_counter() - t0) * 1000))
        return TransformResponse(
            request_id=f"req_{uuid.uuid4().hex[:12]}",
            detected_language=str(payload.get("detected_language", "auto")),
            target_language=str(payload.get("target_language", body.target_language)),
            context=body.context,
            primary=primary,
            alternatives=alternatives,
            explanation=payload.get("explanation"),
            provider=str(payload.get("_provider", active_provider.name)),
            model=str(payload.get("_model", active_provider.model)),
            latency_ms=elapsed_ms,
            cache_hit=cache_hit,
            route_tier=route_tier,
            semantic_preserved=semantic_ok,
            recommended_contexts=local_meta.recommended_contexts,
        )

    @app.post("/v1/suggest/local", response_model=LocalSuggestResponse)
    async def suggest_local(body: LocalSuggestRequest) -> LocalSuggestResponse:
        metrics_state["local_suggest_count"] += 1
        return build_local_suggestions(body)

    @app.post("/v1/summarize", response_model=SummarizeResponse)
    async def summarize_thread(body: SummarizeRequest) -> SummarizeResponse:
        return summarize_conversation(body)

    @app.post("/v1/transform", response_model=TransformResponse)
    async def transform_text(
        body: TransformRequest,
        request: Request,
        user_id: Optional[str] = Depends(get_optional_user_id),
    ) -> TransformResponse:
        return await _run_transform_pipeline(body, request, user_id)

    @app.post("/v1/transform/stream")
    async def transform_stream(
        body: TransformRequest,
        request: Request,
        user_id: Optional[str] = Depends(get_optional_user_id),
    ) -> StreamingResponse:
        local_meta = build_local_suggestions(
            LocalSuggestRequest(
                text=body.text,
                context=body.context,
                target_language=body.target_language,
                generation_mode=body.generation_mode,
            )
        )
        res = await _run_transform_pipeline(body, request, user_id)

        async def event_gen():
            yield f"event: meta\ndata: {json.dumps(local_meta.model_dump())}\n\n"
            words = res.primary.text.split(" ")
            buf: list[str] = []
            for idx, word in enumerate(words):
                buf.append(word)
                if len(buf) >= 3 or idx == len(words) - 1:
                    yield f"event: chunk\ndata: {json.dumps({'text': ' '.join(buf)})}\n\n"
                    buf = []
                    await asyncio.sleep(0)
            yield f"event: done\ndata: {json.dumps(res.model_dump())}\n\n"

        return StreamingResponse(event_gen(), media_type="text/event-stream")

    @app.get("/v1/metrics")
    async def get_metrics() -> dict:
        return {
            "provider": app.state.provider.name,
            "cache": cache.stats(),
            "requests": metrics_state,
        }

    @app.get("/v1/bridge/channels")
    async def list_bridge_channels() -> dict:
        return {
            "channels": [
                {"id": "whatsapp_business", "name": "WhatsApp Web & Business", "two_way_mode": "Extension Overlay + Deep Link + Cloud Webhook"},
                {"id": "gmail", "name": "Gmail", "two_way_mode": "Extension Thread Reader + Compose Insert"},
                {"id": "linkedin", "name": "LinkedIn", "two_way_mode": "Extension In-Page Overlay + Share Launcher"},
                {"id": "x", "name": "X (Twitter)", "two_way_mode": "Extension In-Page Overlay + Reply Intent"},
                {"id": "slack", "name": "Slack", "two_way_mode": "Extension Overlay + Slash Webhook"},
                {"id": "telegram", "name": "Telegram", "two_way_mode": "Bot Webhook Drafts (Requires Confirmation)"},
            ]
        }

    @app.post("/v1/bridge/webhook/{channel}", response_model=BridgeWebhookResponse)
    async def bridge_webhook_reply(
        channel: BridgeChannel,
        body: BridgeWebhookRequest,
        request: Request,
        user_id: Optional[str] = Depends(get_optional_user_id),
    ) -> BridgeWebhookResponse:
        resolved_context = body.context or CHANNEL_DEFAULT_CONTEXT[channel]
        seed_text = body.draft_intent.strip() or body.incoming_message.strip()
        tx_req = TransformRequest(
            text=seed_text,
            action="generate_reply",
            context=resolved_context,
            target_language=body.target_language,
            preserve_mixed_language=body.preserve_mixed_language,
            incoming_message=body.incoming_message,
            client_platform="web_dashboard",
        )
        tx = await _run_transform_pipeline(tx_req, request, user_id)
        return BridgeWebhookResponse(
            channel=channel,
            sender_name=body.sender_name,
            requires_user_confirmation=True,
            transform=tx,
            return_path=_build_return_path(channel, tx.primary.text),
        )

    @app.get("/v1/preferences", response_model=UserPreferences)
    async def get_prefs(user_id: str = Depends(require_user_id)) -> UserPreferences:
        return repo.get_preferences(user_id)

    @app.put("/v1/preferences", response_model=UserPreferences)
    async def put_prefs(body: UserPreferences, user_id: str = Depends(require_user_id)) -> UserPreferences:
        return repo.save_preferences(user_id, body)

    @app.get("/v1/sites")
    async def get_sites(user_id: str = Depends(require_user_id)) -> dict[str, list[SitePermission]]:
        return {"sites": repo.list_sites(user_id)}

    @app.put("/v1/sites", response_model=SitePermission)
    async def put_site(body: SitePermissionRequest, user_id: str = Depends(require_user_id)) -> SitePermission:
        return repo.set_site_permission(user_id, body.domain, body.status)

    @app.delete("/v1/user/data")
    async def delete_all_data(user_id: str = Depends(require_user_id)) -> dict:
        repo.delete_user_data(user_id)
        return {"deleted": True, "message": "All saved preferences and account records have been deleted."}

    return app


app = create_app()
