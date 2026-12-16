# Vani AI Communication Keyboard — Performance & Latency Benchmark Report

> All numbers below were measured directly by running `python benchmarks/run_benchmarks.py` in-process against the FastAPI ASGI app (`Settings(ai_provider="mock")`) on the project host (`Python 3.14.7`, Windows). Live over-the-internet neural LLM calls (`Gemini` / `Groq` / `OpenAI`) will add network TLS + upstream model inference latency depending on provider and region.

---

## 1. Latency Engineering Targets vs. Measured Baseline

| Operation | Engineering Target | Measured p50 | Measured p95 | Measured p99 | Sample Size (`n`) | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Local NLP direct (`build_local_suggestions`) | < 100 ms | **0.031 ms** | **0.048 ms** | **2.250 ms** | 30 | **Meets Target** |
| `/v1/suggest/local` HTTP endpoint | < 50 ms | **1.373 ms** | **1.740 ms** | **2.363 ms** | 30 | **Meets Target (In-Process)** |
| `/v1/transform` cache miss (local engine) | <= 1000 ms | **2.038 ms** | **2.842 ms** | **3.461 ms** | 30 | **Meets Target (Local Engine)** |
| `/v1/transform` cache hit (server LRU) | < 50 ms | **1.892 ms** | **2.228 ms** | **2.484 ms** | 30 | **Meets Target** |
| `/v1/transform/stream` first SSE chunk | < 500 ms | **2.715 ms** | **3.593 ms** | **4.118 ms** | 20 | **Meets Target (Local Engine)** |
| `/v1/transform/stream` full stream | <= 1000 ms | **2.730 ms** | **3.613 ms** | **4.135 ms** | 20 | **Meets Target (Local Engine)** |
| Keyboard UI blocking on network | 0 ms | **0 ms** | **0 ms** | **0 ms** | — | Dispatch runs off UI thread |

---

## 2. Implemented Optimizations

1. **Zero Network Calls Per Keystroke:**
   - Android IME (`VaniInputMethodService.kt`) waits for a **280ms typing pause** (min `8` chars) and runs local language/context heuristics + punctuation cleanup completely offline in `< 1 ms`.
   - Browser extension (`content.tsx`) runs a **350ms debounced** local heuristic check (`suggestActionForText`) with zero network calls during typing.
   - Web Studio (`App.tsx`) uses a **250ms debounce** before querying `/v1/suggest/local`.
2. **Multi-Layer LRU Caching:**
   - **On-device Kotlin `LruCache(64)`** (`VaniInputMethodService.kt`) and **browser `Map(64)` TTL 5m cache** (`@vani/sdk-client`) avoid redundant network calls entirely on repeat triggers.
   - **Server-side `TransformCache(512, ttl=900s)`** deduplicates identical requests across sessions (`30 hits / 50 misses = 37.5% hit rate` in benchmark sweep).
3. **Request Cancellation & Anti-Stale Protection:**
   - `@vani/sdk-client` cancels outdated in-flight transforms with `AbortController` whenever newer user input supersedes them.
   - Android IME cancels `activeTransformJob?.cancel()` cleanly; Chrome extension discards stale async responses using a monotonic `latestTransformRequestId`.
4. **Model Routing & Streaming:**
   - `ModelRouter` routes short 1-4 word grammar fixes locally (`local`), simple rewrites to fast tier (`fast`), and complex Hinglish / Indic / emotional calibration to `strong_multilingual`.
   - `/v1/transform/stream` delivers SSE metadata immediately before chunks complete.

---

## 3. Reproducing Locally

```powershell
python benchmarks/run_benchmarks.py
```

*Note: Production WAN round-trip latency and upstream LLM TTFT (`GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY`) must be benchmarked against a deployed server with a live provider key enabled before quoting cloud LLM p50/p95/p99 latency.*
