import httpx
from ..schemas import TransformRequest
from .base import ProviderError, ProviderResult
from .json_utils import parse_provider_json


class AnthropicAdapter:
    name = "anthropic"

    def __init__(self, api_key: str, model: str = "claude-3-5-haiku-latest"):
        if not api_key:
            raise ProviderError("MISSING_API_KEY", "Anthropic API key is not configured on the server.", 500, False)
        self.api_key = api_key
        self.model = model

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
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": self.api_key,
                        "anthropic-version": "2023-06-01",
                    },
                    json={
                        "model": self.model,
                        "max_tokens": 1024,
                        "system": system_prompt,
                        "messages": [{"role": "user", "content": user_prompt}],
                    },
                )
                resp.raise_for_status()
                raw = resp.json()["content"][0]["text"]
        except httpx.TimeoutException as exc:
            raise ProviderError("PROVIDER_TIMEOUT", "Claude took too long to respond. Please try again.", 504, True) from exc
        except httpx.HTTPError as exc:
            raise ProviderError("PROVIDER_ERROR", f"Claude request failed: {exc}", 502, True) from exc

        return ProviderResult(provider=self.name, model=self.model, payload=parse_provider_json(raw, self.name))

    async def health_check(self) -> bool:
        return bool(self.api_key)
