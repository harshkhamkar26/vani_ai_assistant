import time
from collections import defaultdict, deque
from fastapi import HTTPException


class SlidingWindowRateLimiter:
    def __init__(self, max_per_minute: int = 30):
        self.max_per_minute = max_per_minute
        self._events: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        q = self._events[key]
        while q and now - q[0] > 60.0:
            q.popleft()
        if len(q) >= self.max_per_minute:
            raise HTTPException(
                status_code=429,
                detail={
                    "code": "RATE_LIMITED",
                    "user_message": "You are sending requests very quickly. Please pause a few seconds and try again.",
                    "retryable": True,
                },
            )
        q.append(now)

    def reset(self) -> None:
        self._events.clear()
