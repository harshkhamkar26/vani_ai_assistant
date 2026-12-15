import httpx
from ..schemas import TransformRequest
from .base import ProviderError, ProviderResult
from .json_utils import parse_provider_json


class OpenAIAdapter:
    """Adapter for OpenAI and OpenAI-compatible inference endpoints (Groq, OpenRouter, HF Router, Ollama)."""

    def __init__(
        self,
        api_key: str,
        model: str = "gpt-4o-mini",
        endpoint_url: str = "https://api.openai.com/v1/chat/completions",
        provider_name: str = "openai",
    ):
        if not api_key and provider_name != "ollama":
            raise ProviderError(
                "MISSING_API_KEY",
                f"{provider_name.title()} API key is not configured on the server.",
                500,
                False,
            )
        self.api_key = api_key or "ollama"
        self.model = model
        self.endpoint_url = endpoint_url
        self.name = provider_name

    async def transform(
        self,
        req: TransformRequest,
        system_prompt: str,
        user_prompt: str,
        timeout_s: float = 12.0,
    ) -> ProviderResult:
        try:
            async with httpx.AsyncClient(timeout=timeout_s) as client:
                resp = await client.post(
                    self.endpoint_url,
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json={
                        "model": self.model,
                        "response_format": {"type": "json_object"},
                        "temperature": 0.45,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                resp.raise_for_status()
                raw = resp.json()["choices"][0]["message"]["content"]
        except httpx.TimeoutException as exc:
            raise ProviderError("PROVIDER_TIMEOUT", f"{self.name.title()} took too long to respond. Please try again.", 504, True) from exc
        except httpx.HTTPError as exc:
            raise ProviderError("PROVIDER_ERROR", f"{self.name.title()} request failed: {exc}", 502, True) from exc

        return ProviderResult(provider=self.name, model=self.model, payload=parse_provider_json(raw, self.name))

    async def health_check(self) -> bool:
        return bool(self.api_key)
