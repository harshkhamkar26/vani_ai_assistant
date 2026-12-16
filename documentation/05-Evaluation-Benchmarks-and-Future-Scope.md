# Chapter 5: Experimental Benchmarks, Multilingual Evaluation & Future Scope

## 5.1 Performance Benchmarks (`benchmarks/run_benchmarks.py`)
Measured in-process on FastAPI ASGI (`Python 3.14.7`, offline linguistic engine):

![Latency Benchmarks](diagrams/fig4_latency_benchmark_chart.png)

| Pipeline Stage | Samples (`n`) | p50 (ms) | p95 (ms) | p99 (ms) | Engineering Target |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Direct Local NLP (`build_local_suggestions`) | 30 | 0.031 | 0.048 | 2.250 | < 100 ms |
| `/v1/suggest/local` HTTP Endpoint | 30 | 1.373 | 1.740 | 2.363 | < 50 ms |
| Server LRU Cache Hit (`/v1/transform`) | 30 | 1.892 | 2.228 | 2.484 | < 50 ms |
| Offline Engine Cache Miss (`/v1/transform`) | 30 | 2.038 | 2.842 | 3.461 | <= 1000 ms |
| SSE Stream Time-to-First-Chunk | 20 | 2.715 | 3.593 | 4.118 | < 500 ms |

---

## 5.2 Automated Functional & Multilingual Results
- **FastAPI Backend Test Suite (`apps/api/tests/test_api.py`):** **11 / 11 passed** (covering Argon2 auth, preferences sync, rate limits, 19 contexts, SOV→SVO Hinglish transforms, 4 PM preservation guardrail, SSE streaming, LRU cache hits, and metrics).
- **Multilingual Benchmark (`tests/multilingual/run_multilingual_eval.py`):** **18 / 18 passed** across Hinglish, Hindi Devanagari, Marathi-English, Gujarati, Kannada, Malayalam, emoji/Gen-Z slang, broken intent fragments, and spoken transcript cleanup under offline deterministic mode.
- **Honest Deployment Scope:** Full generative translation across arbitrary unseen Tamil, Telugu, Kannada, Malayalam, Urdu, Japanese, Korean, and European sentences requires setting a live LLM provider key (`GEMINI_API_KEY`, `GROQ_API_KEY`, or `OPENAI_API_KEY`) on Vercel.

---

## 5.3 Research & Product Future Scope
1. **Quantized On-Device Small Language Models (SLMs):** Deploying quantized 1B–3B multilingual models (e.g., Gemma / Qwen via MediaPipe / ONNX Runtime / NNAPI) directly on Android devices for sub-300ms completely offline Hinglish semantic translation.
2. **Federated & Opt-In Personal Style Adaptation:** Lightweight on-device LoRA or embedding style adaptation that learns personal vocabulary without uploading raw chat logs to central servers.
3. **Enterprise Communication SDK:** Allowing university portals, hospital patient apps, and fintech support desks to embed Vani's `ModelRouter` and `OverlayApp` natively.
4. **Voice-First Hinglish Conversation Mode:** Real-time code-switched ASR tuned specifically for Indian English + Hindi/Marathi accents.
5. **Official Meta WhatsApp Cloud API Integration:** Scaling `/v1/bridge/webhook/whatsapp_business` into a verified WhatsApp companion bot for SMEs alongside desktop & iOS binary releases.
