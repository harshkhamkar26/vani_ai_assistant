import hashlib
import time
from collections import OrderedDict
from typing import Any, Optional
from ..schemas import TransformRequest


class TransformCache:
    """Safe LRU + TTL transformation cache keyed by full normalized request signature (no raw text logged)."""

    def __init__(self, max_entries: int = 512, ttl_seconds: int = 900) -> None:
        self._max_entries = max_entries
        self._ttl_seconds = ttl_seconds
        self._store: OrderedDict[str, tuple[float, dict[str, Any]]] = OrderedDict()
        self.hits = 0
        self.misses = 0

    def build_key(self, req: TransformRequest, provider_name: str) -> str:
        raw_parts = "|".join([
            provider_name,
            req.text.strip(),
            req.action,
            str(req.outcome or ""),
            req.context,
            req.target_language,
            req.thinking_language,
            req.regional_variety,
            str(req.preserve_mixed_language),
            req.style_preference,
            req.generation_mode,
            str(req.variant_count),
            (req.custom_instruction or "").strip(),
            (req.incoming_message or "").strip(),
        ])
        return hashlib.sha256(raw_parts.encode("utf-8")).hexdigest()

    def get(self, key: str) -> Optional[dict[str, Any]]:
        entry = self._store.get(key)
        if not entry:
            self.misses += 1
            return None
        expires_at, payload = entry
        if expires_at < time.monotonic():
            self._store.pop(key, None)
            self.misses += 1
            return None
        self._store.move_to_end(key)
        self.hits += 1
        return payload

    def set(self, key: str, payload: dict[str, Any]) -> None:
        self._store[key] = (time.monotonic() + self._ttl_seconds, payload)
        self._store.move_to_end(key)
        while len(self._store) > self._max_entries:
            self._store.popitem(last=False)

    def stats(self) -> dict[str, Any]:
        total = self.hits + self.misses
        return {
            "entries": len(self._store),
            "hits": self.hits,
            "misses": self.misses,
            "hit_rate": round((self.hits / total), 3) if total else 0.0,
        }
