"""
Reproducible Latency Benchmark Runner for Vani AI Communication Keyboard.
Measures real p50, p95, and p99 timings against FastAPI TestClient (in-process ASGI)
and local NLP pipeline:
  1. Direct local language & context detection
  2. /v1/suggest/local endpoint
  3. /v1/transform (cache miss vs cache hit)
  4. /v1/transform/stream (SSE time-to-first-chunk & total stream completion)
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps" / "api"))

from fastapi.testclient import TestClient  # noqa: E402
from app.config import Settings  # noqa: E402
from app.engine.local_nlp import build_local_suggestions  # noqa: E402
from app.main import create_app  # noqa: E402
from app.schemas import LocalSuggestRequest  # noqa: E402


def percentile(values: list[float], pct: float) -> float:
    ordered = sorted(values)
    idx = min(len(ordered) - 1, max(0, int(round((pct / 100.0) * (len(ordered) - 1)))))
    return round(ordered[idx], 3)


def stats(values: list[float]) -> dict[str, float]:
    return {
        "n": len(values),
        "p50_ms": percentile(values, 50),
        "p95_ms": percentile(values, 95),
        "p99_ms": percentile(values, 99),
        "max_ms": round(max(values), 3),
    }


def main() -> None:
    cfg = Settings(
        ai_provider="mock",
        database_url="sqlite:///:memory:",
        jwt_secret="bench-secret",
        rate_limit_per_minute=1000,
        daily_free_limit=1000,
    )
    client = TestClient(create_app(settings_override=cfg))
    reg = client.post(
        "/v1/auth/register",
        json={"email": "bench@vani.test", "password": "BenchPassword123!", "display_name": "Bench"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Direct local NLP heuristic latency (30 runs)
    local_times: list[float] = []
    for i in range(30):
        t0 = time.perf_counter()
        build_local_suggestions(
            LocalSuggestRequest(text=f"Sir kal leave chahiye #{i} because tabiyat kharab hai")
        )
        local_times.append((time.perf_counter() - t0) * 1000)

    # 2. /v1/suggest/local HTTP endpoint (30 runs)
    suggest_http_times: list[float] = []
    for i in range(30):
        t0 = time.perf_counter()
        r = client.post(
            "/v1/suggest/local",
            json={"text": f"i need leave tomorrow because i have work {i}"},
        )
        assert r.status_code == 200
        suggest_http_times.append((time.perf_counter() - t0) * 1000)

    # 3. /v1/transform cache miss (30 unique requests) & cache hit (30 repeated requests)
    miss_times: list[float] = []
    for i in range(30):
        t0 = time.perf_counter()
        r = client.post(
            "/v1/transform",
            headers=headers,
            json={
                "text": f"kal report bhej do batch {i}",
                "action": "say_it_better",
                "outcome": "more_polite",
                "context": "manager",
                "target_language": "hi-Latn",
                "client_platform": "android_ime",
            },
        )
        assert r.status_code == 200
        assert r.json()["cache_hit"] is False
        miss_times.append((time.perf_counter() - t0) * 1000)

    hit_times: list[float] = []
    for _ in range(30):
        t0 = time.perf_counter()
        r = client.post(
            "/v1/transform",
            headers=headers,
            json={
                "text": "kal report bhej do batch 0",
                "action": "say_it_better",
                "outcome": "more_polite",
                "context": "manager",
                "target_language": "hi-Latn",
                "client_platform": "android_ime",
            },
        )
        assert r.status_code == 200
        assert r.json()["cache_hit"] is True
        hit_times.append((time.perf_counter() - t0) * 1000)

    # 4. /v1/transform/stream SSE time-to-first-chunk & completion (20 runs)
    ttfc_times: list[float] = []
    stream_total_times: list[float] = []
    for i in range(20):
        t0 = time.perf_counter()
        first_chunk_at: float | None = None
        with client.stream(
            "POST",
            "/v1/transform/stream",
            headers=headers,
            json={
                "text": f"send me the details fast #{i}",
                "action": "say_it_better",
                "outcome": "softer",
                "context": "client",
                "target_language": "en-IN",
            },
        ) as resp:
            assert resp.status_code == 200
            for line in resp.iter_lines():
                if line.startswith("event: chunk") and first_chunk_at is None:
                    first_chunk_at = (time.perf_counter() - t0) * 1000
        stream_total_times.append((time.perf_counter() - t0) * 1000)
        ttfc_times.append(first_chunk_at if first_chunk_at is not None else stream_total_times[-1])

    report = {
        "local_nlp_direct": stats(local_times),
        "suggest_local_endpoint": stats(suggest_http_times),
        "transform_cache_miss_mock": stats(miss_times),
        "transform_cache_hit": stats(hit_times),
        "stream_first_chunk": stats(ttfc_times),
        "stream_total": stats(stream_total_times),
        "metrics": client.get("/v1/metrics").json(),
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
