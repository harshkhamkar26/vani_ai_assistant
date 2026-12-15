import httpx
from ..schemas import TransformRequest
from .base import ProviderError, ProviderResult
from .json_utils import parse_provider_json


class OpenAIAdapter:
    name = "openai"

    def __init__(self, api_key: str, model: str = "gpt-4o-mini"):
        if not api_key:
            raise ProviderError("MISSING_API_KEY", "OpenAI API key is not configured on the server.", 500, False)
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
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json={
                        "model": self.model,
                        "response_format": {"type": "json_object"},
                        "temperature": 0.4,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                resp.raise_for_status()
                raw = resp.json()["choices"][0]["message"]["content"]
        except httpx.TimeoutException as exc:
            raise ProviderError("PROVIDER_TIMEOUT", "OpenAI took too long to respond. Please try again.", 504, True) from exc
        except httpx.HTTPError as exc:
            raise ProviderError("PROVIDER_ERROR", f"OpenAI request failed: {exc}", 502, True) from exc

        return ProviderResult(provider=self.name, model=self.model, payload=parse_provider_json(raw, self.name))

    async def health_check(self) -> bool:
        return bool(self.api_key)
