import asyncio
from ..schemas import TransformRequest
from .base import ProviderError, ProviderResult
from .json_utils import parse_provider_json


class GeminiAdapter:
    name = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-2.5-flash"):
        if not api_key:
            raise ProviderError("MISSING_API_KEY", "Gemini API key is not configured on the server.", 500, False)
        from google import genai
        self.model = model
        self._client = genai.Client(api_key=api_key)

    async def transform(
        self,
        req: TransformRequest,
        system_prompt: str,
        user_prompt: str,
        timeout_s: float = 12.0,
    ) -> ProviderResult:
        from google.genai import types

        def _call() -> str:
            resp = self._client.models.generate_content(
                model=self.model,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    temperature=0.4,
                ),
            )
            return resp.text or ""

        try:
            raw = await asyncio.wait_for(asyncio.to_thread(_call), timeout=timeout_s)
        except asyncio.TimeoutError as exc:
            raise ProviderError("PROVIDER_TIMEOUT", "Gemini took too long to respond. Please try again.", 504, True) from exc
        except Exception as exc:
            raise ProviderError("PROVIDER_ERROR", f"Gemini request failed: {exc}", 502, True) from exc

        return ProviderResult(provider=self.name, model=self.model, payload=parse_provider_json(raw, self.name))

    async def health_check(self) -> bool:
        return bool(self._client)
