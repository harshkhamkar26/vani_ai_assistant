import json
import re
from typing import Any
from .base import ProviderError


def parse_provider_json(raw_text: str, provider_name: str) -> dict[str, Any]:
    """Extract and validate JSON returned by an LLM provider."""
    cleaned = raw_text.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, re.S)
    if fence:
        cleaned = fence.group(1)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ProviderError(
            code="INVALID_AI_RESPONSE",
            user_message=f"The writing helper ({provider_name}) returned an unreadable response. Please try again.",
            status_code=502,
            retryable=True,
        ) from exc
    if not isinstance(data, dict) or "primary" not in data:
        raise ProviderError(
            code="INCOMPLETE_AI_RESPONSE",
            user_message="The writing helper returned an incomplete suggestion. Please try again.",
            status_code=502,
            retryable=True,
        )
    return data
