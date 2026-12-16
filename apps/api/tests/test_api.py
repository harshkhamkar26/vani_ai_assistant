import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.config import Settings
from app.main import create_app
from app.providers.base import ProviderError
from app.prompts.builder import strip_ai_cliches


def make_test_client(rate_limit: int = 100, daily_limit: int = 50, provider_override=None) -> TestClient:
    cfg = Settings(
        ai_provider="mock",
        database_url="sqlite:///:memory:",
        jwt_secret="test-secret-key-123",
        rate_limit_per_minute=rate_limit,
        daily_free_limit=daily_limit,
    )
    app = create_app(settings_override=cfg, provider_override=provider_override)
    return TestClient(app)


def test_health_and_cliche_filter():
    client = make_test_client()
    r = client.get("/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert strip_ai_cliches("Certainly! Here is a polite email: I hope this email finds you well. Can we meet?") == "Can we meet?"


def test_auth_preferences_sites_and_deletion():
    client = make_test_client()
    reg = client.post(
        "/v1/auth/register",
        json={"email": "rohit@example.com", "password": "StrongPassword123!", "display_name": "Rohit"},
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    bad_login = client.post("/v1/auth/login", json={"email": "rohit@example.com", "password": "wrongpassword"})
    assert bad_login.status_code == 401

    good_login = client.post("/v1/auth/login", json={"email": "rohit@example.com", "password": "StrongPassword123!"})
    assert good_login.status_code == 200

    prefs = client.get("/v1/preferences", headers=headers).json()
    prefs["thinking_language"] = "mr"
    prefs["style_opt_in"] = False
    prefs["style_notes"] = "should be stripped when style_opt_in is false"
    saved = client.put("/v1/preferences", headers=headers, json=prefs)
    assert saved.status_code == 200
    assert saved.json()["thinking_language"] == "mr"
    assert saved.json()["style_notes"] == ""

    sites = client.get("/v1/sites", headers=headers).json()["sites"]
    assert any(s["domain"] == "hdfcbank.com" and s["status"] == "blocked" for s in sites)

    updated_site = client.put("/v1/sites", headers=headers, json={"domain": "mail.google.com", "status": "allowed"})
    assert updated_site.status_code == 200
    assert updated_site.json()["status"] == "allowed"

    deleted = client.delete("/v1/user/data", headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True


def test_hinglish_and_context_differentiation():
    client = make_test_client()
    hinglish_input = "Sir kal assignment submit nahi kar paunga because thoda pending work hai."
    r = client.post(
        "/v1/transform",
        json={
            "text": hinglish_input,
            "action": "say_it_better",
            "outcome": "more_polite",
            "context": "professor",
            "target_language": "en-IN",
        },
    )
    assert r.status_code == 200
    data = r.json()
    assert data["detected_language"] == "hi-Latn+en"
    assert "Professor" in data["primary"]["text"]
    assert "tomorrow" in data["primary"]["text"].lower()

    # Same intent across professor vs friend vs employer must differ meaningfully
    prof = client.post("/v1/transform", json={"text": "I need more time", "context": "professor"}).json()["primary"]["text"]
    friend = client.post("/v1/transform", json={"text": "I need more time", "context": "friend"}).json()["primary"]["text"]
    emp = client.post("/v1/transform", json={"text": "I need more time", "context": "employer"}).json()["primary"]["text"]
    assert len({prof, friend, emp}) == 3
    assert "Dear Professor" in prof
    assert not friend.endswith(".")


def test_intent_mode_five_variants_and_preserve_mixed_language():
    client = make_test_client()
    r = client.post(
        "/v1/transform",
        json={
            "text": "tell professor need two more days project",
            "action": "intent_mode",
            "context": "professor",
            "variant_count": 5,
        },
    )
    assert r.status_code == 200
    body = r.json()
    keys = [body["primary"]["variant_key"]] + [a["variant_key"] for a in body["alternatives"]]
    assert keys == ["natural", "professional", "short", "friendly", "confident"]

    # Preserve mixed-language Hinglish in Friend context
    r_mix = client.post(
        "/v1/transform",
        json={
            "text": "kal assignment submit nahi kar paunga because thoda pending work hai",
            "action": "say_it_better",
            "context": "friend",
            "preserve_mixed_language": True,
        },
    )
    assert r_mix.status_code == 200
    assert r_mix.json()["target_language"] == "hi-Latn"
    assert "nahi kar paunga" in r_mix.json()["primary"]["text"]


def test_rate_limiting_and_provider_timeout_error_ux():
    limited_client = make_test_client(rate_limit=2)
    assert limited_client.post("/v1/transform", json={"text": "hello", "context": "friend"}).status_code == 200
    assert limited_client.post("/v1/transform", json={"text": "hello", "context": "friend"}).status_code == 200
    third = limited_client.post("/v1/transform", json={"text": "hello", "context": "friend"})
    assert third.status_code == 429
    assert third.json()["detail"]["code"] == "RATE_LIMITED"

    class FailingProvider:
        name = "failing"
        model = "none"

        async def transform(self, req, system_prompt, user_prompt, timeout_s=12.0):
            raise ProviderError("PROVIDER_TIMEOUT", "Provider timed out cleanly", 504, True)

        async def health_check(self):
            return False

    err_client = make_test_client(provider_override=FailingProvider())
    res = err_client.post("/v1/transform", json={"text": "test", "context": "colleague"})
    assert res.status_code == 504
    assert res.json()["detail"]["retryable"] is True


def test_all_contexts_outcomes_and_actions_plus_bad_json_guard():
    client = make_test_client()
    reg = client.post(
        "/v1/auth/register",
        json={"email": "ananya@example.com", "password": "StrongPassword123!", "display_name": "Ananya"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
    contexts = [
        "college", "professor", "friend", "family", "employer",
        "recruiter", "client", "colleague", "social_media", "customer_support",
    ]
    for ctx in contexts:
        r = client.post("/v1/transform", headers=headers, json={"text": "I need more time on this", "context": ctx})
        assert r.status_code == 200
        assert r.json()["context"] == ctx

    for outcome in ["softer", "firmer", "warmer", "shorter", "more_polite", "simpler"]:
        r = client.post("/v1/transform", headers=headers, json={"text": "Please share the file today", "action": "say_it_better", "outcome": outcome})
        assert r.status_code == 200

    for action in ["fix_grammar", "translate", "change_tone", "simplify", "shorten", "expand", "explain", "generate_reply", "custom"]:
        r = client.post("/v1/transform", headers=headers, json={"text": "can we move release to monday", "action": action, "incoming_message": "Can we push the release to Friday?"})
        assert r.status_code == 200
        assert r.json()["primary"]["text"]

    from app.providers.json_utils import parse_provider_json
    import pytest
    with pytest.raises(ProviderError) as exc_info:
        parse_provider_json("not valid json", "test-provider")
    assert exc_info.value.code == "INVALID_AI_RESPONSE"


def test_two_way_bridge_channels_and_webhook_reply():
    client = make_test_client()
    ch = client.get("/v1/bridge/channels")
    assert ch.status_code == 200
    assert any(c["id"] == "whatsapp_business" for c in ch.json()["channels"])

    r = client.post(
        "/v1/bridge/webhook/whatsapp_business",
        json={
            "sender_name": "Kulkarni Sir",
            "incoming_message": "Can we push the release to Friday?",
            "draft_intent": "say monday is safer because testing needs time",
            "context": "client",
            "target_language": "en-IN",
        },
    )
    assert r.status_code == 200
    data = r.json()
    assert data["requires_user_confirmation"] is True
    assert data["channel"] == "whatsapp_business"
    assert data["transform"]["primary"]["text"]
    assert data["return_path"]["deep_link_url"].startswith("https://wa.me/?text=")


def test_evolution_emotions_voice_and_cross_platform_clients():
    client = make_test_client()
    for emotion in ["more_confident", "more_assertive", "more_diplomatic", "more_empathetic"]:
        r = client.post(
            "/v1/transform",
            json={
                "text": "tell sir i cant submit project today need more time",
                "action": "say_it_better",
                "outcome": emotion,
                "context": "professor",
                "style_preference": "professional",
                "client_platform": "windows_desktop",
            },
        )
        assert r.status_code == 200
        assert r.json()["latency_ms"] >= 1

    voice = client.post(
        "/v1/transform",
        json={
            "text": "um hello like kal nahi aa paunga sir thoda kaam hai",
            "action": "voice_polish",
            "context": "employer",
            "client_platform": "android_ime",
        },
    )
    assert voice.status_code == 200
    assert "um " not in voice.json()["primary"]["text"].lower()

    ios = client.post(
        "/v1/transform",
        json={
            "text": "kal nahi aa paunga sir thoda kaam hai",
            "context": "employer",
            "client_platform": "ios_keyboard",
        },
    )
    assert ios.status_code == 200
    assert "commitments" in ios.json()["primary"]["text"]


def test_hinglish_and_arbitrary_outcomes_truly_differentiate():
    client = make_test_client()
    # Test arbitrary input across distinct tones in Hinglish output mode
    outputs = {}
    for outcome in ["softer", "more_polite", "warmer", "firmer", "more_confident"]:
        res = client.post(
            "/v1/transform",
            json={
                "text": "kal report bhej do bahut jaldi chahiye",
                "action": "say_it_better",
                "outcome": outcome,
                "context": "colleague",
                "target_language": "hi-Latn",
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["target_language"] == "hi-Latn"
        outputs[outcome] = body["primary"]["text"]

    # Every selected outcome must yield a distinct natural Hinglish formulation
    assert len(set(outputs.values())) == 5
    assert "aaram se" in outputs["softer"] or "convenient" in outputs["softer"]
    assert "maaf kijiyega" in outputs["more_polite"].lower()

    # Check factory supports groq / openrouter / huggingface / ollama cleanly (explicitly clearing host env keys)
    from app.providers.factory import create_provider
    base_clear = dict(gemini_api_key="", groq_api_key="", openrouter_api_key="", openai_api_key="", anthropic_api_key="", hf_token="", ollama_base_url="")
    assert create_provider(Settings(ai_provider="auto", **{**base_clear, "groq_api_key": "gsk_test"})).name == "groq"
    assert create_provider(Settings(ai_provider="auto", **{**base_clear, "openrouter_api_key": "or_test"})).name == "openrouter"
    assert create_provider(Settings(ai_provider="auto", **{**base_clear, "hf_token": "hf_test"})).name == "huggingface"
    assert create_provider(Settings(ai_provider="auto", **{**base_clear, "ollama_base_url": "http://127.0.0.1:11434"})).name == "ollama"


def test_local_suggest_cache_stream_guardrails_and_modes():
    client = make_test_client(daily_limit=100)

    # 1. Local fast suggestion & context recommendation (<50ms, 20 languages + Urdu/Kannada)
    loc = client.post(
        "/v1/suggest/local",
        json={"text": "i need leave tomorrow because i have some work"},
    )
    assert loc.status_code == 200
    ld = loc.json()
    assert ld["detected_language"] == "en"
    assert "manager" in ld["recommended_contexts"]
    assert ld["latency_ms"] < 50

    kn_loc = client.post("/v1/suggest/local", json={"text": "ನಾಳೆ ಮೀಟಿಂಗ್ ಇದೆ"})
    assert kn_loc.json()["detected_language"] == "kn"
    ur_loc = client.post("/v1/suggest/local", json={"text": "کل میٹنگ میں نہیں آ سکوں گا"})
    assert ur_loc.json()["detected_language"] == "ur"

    # 2. LRU Cache miss -> hit + expanded contexts + generational modes
    payload = {
        "text": "send me the details fast by 4 PM",
        "action": "say_it_better",
        "outcome": "more_polite",
        "context": "manager",
        "generation_mode": "elder_friendly",
    }
    first = client.post("/v1/transform", json=payload)
    assert first.status_code == 200
    assert first.json()["cache_hit"] is False
    assert first.json()["semantic_preserved"] is True

    second = client.post("/v1/transform", json=payload)
    assert second.status_code == 200
    assert second.json()["cache_hit"] is True

    # 3. SSE Stream endpoint emits meta, chunk, and done events
    with client.stream(
        "POST",
        "/v1/transform/stream",
        json={"text": "send me the details fast", "outcome": "softer", "context": "client"},
    ) as stream_res:
        assert stream_res.status_code == 200
        body = "".join(stream_res.iter_text())
        assert "event: meta" in body
        assert "event: chunk" in body
        assert "event: done" in body

    # 4. Semantic preservation guardrail catches dropped numeric facts
    from app.engine.guardrails import verify_semantic_preservation
    ok, missing = verify_semantic_preservation("Meet at 4 PM for 2500 Rs.", "Let us meet tomorrow afternoon.", "say_it_better")
    assert ok is False
    assert "4" in missing and "2500" in missing

    # 5. Metrics endpoint reports live cache hits
    metrics = client.get("/v1/metrics").json()
    assert metrics["cache"]["hits"] >= 1
    assert metrics["requests"]["local_suggest_count"] >= 3


def test_sov_to_svo_hinglish_and_imperative_sentence_framing():
    client = make_test_client(daily_limit=100)

    # Arbitrary Hinglish SOV -> Grammatical SVO English (never half-translated "bahut ... chahiye")
    r1 = client.post(
        "/v1/transform",
        json={
            "text": "kal report bhej do bahut jaldi chahiye",
            "action": "say_it_better",
            "outcome": "more_polite",
            "context": "colleague",
            "target_language": "en-IN",
        },
    ).json()["primary"]["text"]
    assert "bahut" not in r1.lower() and "chahiye" not in r1.lower()
    assert "share the report tomorrow" in r1.lower()

    # Bare imperative with time constraint -> polite modal preserving 4 PM without "fast"
    r2 = client.post(
        "/v1/transform",
        json={
            "text": "send me the details fast by 4 PM",
            "action": "say_it_better",
            "outcome": "softer",
            "context": "client",
            "target_language": "en-IN",
        },
    ).json()["primary"]["text"]
    assert "by 4 pm" in r2.lower()
    assert "fast" not in r2.lower()
    assert "could you please" in r2.lower()

    # Running late + traffic reason
    r3 = client.post(
        "/v1/transform",
        json={
            "text": "aaj office late aaunga because traffic bahut hai",
            "action": "say_it_better",
            "outcome": "more_polite",
            "context": "manager",
            "target_language": "en-IN",
        },
    ).json()["primary"]["text"]
    assert "heavy traffic" in r3.lower()
    assert "aaunga" not in r3.lower()


def test_tone_friction_radar_and_thread_summarize():
    client = make_test_client(daily_limit=100)

    # 1. Abrupt Hinglish draft for formal recipient triggers Tone Friction Radar
    radar = client.post(
        "/v1/suggest/local",
        json={
            "text": "kal report bhej do bahut jaldi chahiye",
            "context": "client",
            "target_language": "en-IN",
        },
    )
    assert radar.status_code == 200
    rdata = radar.json()
    assert 35 <= rdata["clarity_score"] < 80
    assert "Code-mixed" in rdata["tone_signals"]
    assert rdata["friction_warning"] is not None

    # 2. Thread / voice transcript summarization extracts summary + action items + reply
    summary = client.post(
        "/v1/summarize",
        json={
            "text": "Prof. Mehta: Please confirm capstone submission.\nYou: Sir kal viral fever tha, by Friday 4 PM submit kar denge.",
            "context": "professor",
            "target_language": "en-IN",
        },
    )
    assert summary.status_code == 200
    sdata = summary.json()
    assert len(sdata["summary"]) > 10
    assert len(sdata["action_items"]) >= 1
    assert "Dear Professor" in sdata["suggested_reply"]





