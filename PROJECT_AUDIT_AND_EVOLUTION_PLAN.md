# Vani AI Communication Keyboard — Project Audit & Evolution Plan

> **Product Positioning:** *"Your thoughts. Your language. Your voice."* — **AI that lives where you communicate.**

---

## 1. Repository Audit (Current State)

### Existing Directory Architecture
- **`apps/api/` (FastAPI Python Backend):**
  - `app/main.py`: `/v1/health`, `/v1/auth/register`, `/v1/auth/login`, `/v1/transform`, `/v1/bridge/channels`, `/v1/bridge/webhook/{channel}`, `/v1/preferences`, `/v1/sites`, `/v1/user/data`.
  - `app/providers/`: `AIProviderAdapter` supporting Gemini (`gemini.py`), OpenAI / Groq / OpenRouter / HuggingFace / Ollama (`openai_adapter.py`), Anthropic (`anthropic_adapter.py`), and an offline linguistic engine (`mock.py`).
  - `app/prompts/builder.py`: Context pragmatics (10 contexts), 10 emotion outcomes, 5 style preferences, Hinglish rule, AI-cliché filter.
  - `app/db/`: SQLite local/serverless fallback + `postgres_schema.sql`.
  - `app/rate_limit.py`: Sliding-window in-memory rate limiter + Argon2 + HMAC-SHA256 JWT (`auth.py`).
- **`apps/web/` (React 19 + TypeScript + Tailwind SPA + Vercel Entry):**
  - `src/App.tsx`, `src/components/MobileWhatsAppCompanion.tsx`, `src/components/SocialBridgeView.tsx`, `src/components/DesignSystemReactView.tsx`.
  - Web Speech API mic dictation + TTS playback, PWA `manifest.webmanifest` (`share_target`), deployed at `https://vani-ai-companion.vercel.app/`.
- **`apps/extension/` (Chrome Manifest V3 Extension):**
  - Shadow DOM host `<vani-companion-host>`, context menus, `Alt+Shift+Space` shortcut, site allow/block controls, WhatsApp Web / Gmail / LinkedIn / Discord / Instagram Web adapters.
- **`apps/android-keyboard/` (Android IME + `ACTION_PROCESS_TEXT`):**
  - Kotlin `VaniInputMethodService.kt` + `VaniProcessTextActivity.kt` + Gradle build scripts + `.github/workflows/build-android-apk.yml`.
- **`apps/desktop/` & `apps/ios-keyboard/`:**
  - Runnable Python Windows clipboard bridge (`windows_bridge.py`), Tauri v2 UIA scaffold (`src-tauri/`), iOS `KeyboardViewController.swift` + SwiftUI companion scaffold.
- **`packages/*`:** `@vani/shared-types`, `@vani/design-system`, `@vani/sdk-client`, `@vani/editor-adapters`.

### Working Features Verified Today
- FastAPI REST transform pipeline (`9/9` pytest cases pass locally; `/v1/health` and `/v1/transform` live on Vercel).
- Auth registration/login, preferences CRUD, site privacy allow/block list, one-click delete.
- Multilingual eval harness (`15/15` structural cases in `tests/multilingual/results.md`).
- React MV3 extension Shadow DOM isolation (`11/11` headless Chrome DOM assertions).
- PWA installability & Web Share Target (`/?mode=whatsapp`).

---

## 2. Gap Analysis (Current Project vs. Keyboard-First Vision)

| Area | Existing State | Missing / Weakness | Target Evolution |
| :--- | :--- | :--- | :--- |
| **P1: Android Keyboard (`apps/android-keyboard`)** | Only 5 macro buttons (`Hello`, `Sir`, `Thanks`, `Space`, `⌫`); hardcoded `professor` / `en-IN`; manual click only. | Not a daily-usable QWERTY IME; no typing-pause local suggestion strip; no inline context/language selector; no cache/debounce. | Full 3-row QWERTY + shift/numbers/enter IME, **280ms debounced typing-pause local suggestions**, live context & language chips in toolbar, `InputConnection` atomic replace + Undo, local LRU cache + password guard. |
| **P1: Browser Extension (`apps/extension`)** | Focus pill + click-triggered modal overlay. | No debounced live typing-pause hint while composing in WhatsApp/Gmail; concurrent fetches not cancelled. | Debounced (`350ms`) non-blocking local intent/language badge (`<50ms`), `AbortController` request cancellation & deduplication, quick context/mode bar. |
| **P2: Multilingual NLP & Scripts** | 16 languages; Hindi/Hinglish/Marathi/Gujarati/Tamil/Telugu/Bengali/Punjabi regex markers; English/Hinglish clause engine. | Missing **Kannada, Malayalam, Urdu** script detection & transliteration support; missing automatic semantic-preservation verification (`numbers`, `dates`, `entities`). | Expand to **20+ languages**, local `<5ms` script/code-mix detector + intent recommender + instant local grammar/punctuation fixer, post-transform **Semantic Guardrail** verifying numbers/dates/times. |
| **P2: Contexts & Generational Modes** | 10 contexts; 5 style preferences. | Missing 8 requested contexts (`best_friend`, `parent`, `university`, `interviewer`, `customer`, `manager`, `professional`, `formal_application`, `general`); missing **Generational & Elder-Friendly UI modes**. | **18 communication contexts** + AI context recommender + context locking + **4 Communication/Accessibility Modes (`standard`, `gen_z`, `professional`, `simple`, `elder_friendly`)** with larger touch targets & high-legibility UI. |
| **P3: Low-Latency Infrastructure** | Single synchronous `/v1/transform` endpoint; no cache; no streaming; single provider lookup. | No transformation cache, no SSE streaming (`/v1/transform/stream`), no lightweight `/v1/suggest/local` fast path, no complexity-based model router, no real p50/p95/p99 benchmark suite. | **Two-tier engine**: Tier 1 Local Instant Engine (`<15ms`, zero network) + Safe Normalized LRU/TTL Cache (`<5ms`); Tier 2 Complexity **Model Router** + Fallback chain + SSE `/v1/transform/stream`; reproducible benchmark script (`benchmarks/run_benchmarks.py`). |

---

## 3. Technical Limitations & Platform Honesty
1. **Local Build Toolchains:** This Windows host has Python `3.14.7` and Node `24.20.0`, and does **not** have `Android SDK/Gradle`, `Rust/Cargo`, or `macOS/Xcode`. Therefore Android Kotlin code is statically validated and compiled via GitHub Actions (`.github/workflows/build-android-apk.yml`), while `.apk`, Tauri `.exe`, and iOS `.ipa` binaries cannot be executed on-device from this terminal.
2. **Third-Party App Sandbox Boundaries (Meta / Apple / Google):**
   - No third-party app can directly inject UI widgets inside native WhatsApp or Instagram binaries. Supported integrations are **Android IME (`InputMethodService`)**, **`ACTION_PROCESS_TEXT`**, **iOS Custom Keyboard Extension (`hasFullAccess` required for cloud requests; `isSecureTextEntry` blocks capture)**, **Browser Extension on Web versions**, and **Windows Clipboard/UIA Companion**.
3. **Production LLM Key Configuration:** Live Vercel (`https://vani-ai-companion.vercel.app`) currently runs with `provider: "mock"` (`vani-linguistic-v2`) until `GEMINI_API_KEY`, `GROQ_API_KEY`, or `OPENAI_API_KEY` is added in Vercel Project Environment Variables.

---

## 4. Implementation Phases (Executing Now)
1. **Phase 1 (Complete):** Repository audit + `PROJECT_AUDIT_AND_EVOLUTION_PLAN.md`.
2. **Phase 2 (Backend P3 + P2):** Model router + LRU/TTL cache + local `<15ms` fast-suggestion engine (`/v1/suggest/local`) + SSE `/v1/transform/stream` + Semantic Preservation Guardrails + 20 languages (including Kannada/Malayalam/Urdu) + 18 contexts + Generational/Elder accessibility modes.
3. **Phase 3 (Clients P1):** `@vani/sdk-client` request cancellation (`AbortController`), client cache, & stream reader -> Real QWERTY Android IME with debounced typing-pause suggestions, context/language chips, local fallback, and `InputConnection` replacement -> Chrome extension debounced real-time suggestion strip & generation mode -> Web Dashboard Elder-Friendly/Gen-Z accessibility & live benchmark inspector.
4. **Phase 4 (Validation & Reports):** Run automated API tests, multilingual + semantic-preservation evals, and actual p50/p95/p99 latency benchmarks (`benchmarks/run_benchmarks.py`), then author `ARCHITECTURE.md`, `PERFORMANCE_REPORT.md`, `MULTILINGUAL_EVALUATION.md`, `IMPLEMENTATION_STATUS.md`, `PRIVACY_AND_SECURITY.md`, and updated `README.md`.
