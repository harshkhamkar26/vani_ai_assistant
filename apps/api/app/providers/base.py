from dataclasses import dataclass
from typing import Any, Protocol
from ..schemas import TransformRequest


class ProviderError(Exception):
    def __init__(self, code: str, user_message: str, status_code: int = 502, retryable: bool = True):
        super().__init__(user_message)
        self.code = code
        self.user_message = user_message
        self.status_code = status_code
        self.retryable = retryable


@dataclass
class ProviderResult:
    provider: str
    model: str
    payload: dict[str, Any]


class AIProviderAdapter(Protocol):
    name: str
    model: str

    async def transform(
        self,
        req: TransformRequest,
        system_prompt: str,
        user_prompt: str,
        timeout_s: float = 12.0,
    ) -> ProviderResult:
        ...

    async def health_check(self) -> bool:
        ...
