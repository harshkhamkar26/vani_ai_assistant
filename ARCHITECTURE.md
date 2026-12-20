# Vani Universal AI Communication Keyboard — Architecture

> **Positioning:** *"Your thoughts. Your language. Your voice."* — **One Shared AI Engine. Every Keyboard & Editor.**

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    A["Android IME (QWERTY + ACTION_PROCESS_TEXT)"] --> C["@vani Shared Contracts"]
    B["Chrome/Edge MV3 Extension (Shadow DOM)"] --> C
    D["Web Studio & Phone/WhatsApp PWA"] --> C
    E["Windows Bridge & Tauri/iOS Scaffolds"] --> C

    C --> F["FastAPI Backend (apps/api)"]
    F --> G["Tier 1: On-Device / Local NLP (low-latency)"]
    F --> H["LRU + TTL Safe Cache"]
    F --> I["Complexity Model Router"]
    I --> J["Fast Tier: Gemini Flash / Groq / GPT-4o-mini"]
    I --> K["Strong Multilingual Tier: Multilingual LLMs + Semantic Guardrail"]
```

---

## 2. Backend & Low-Latency Pipeline (`apps/api/app/`)

1. **`engine/local_nlp.py` (`POST /v1/suggest/local`):**
   - Sub-millisecond script, code-mix, and keyword detection covering **20 languages** (English, Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Bengali, Punjabi, Kannada, Malayalam, Urdu, French, Spanish, German, Portuguese, Arabic, Japanese, Korean, Chinese).
   - Recommends top 3 contexts out of **19 communication contexts** (`professor`, `university`, `college`, `manager`, `employer`, `interviewer`, `recruiter`, `client`, `customer`, `colleague`, `professional`, `formal_application`, `friend`, `best_friend`, `family`, `parent`, `social_media`, `customer_support`, `general`).
   - Returns immediate local punctuation/shorthand cleanup (`quick_fix`) and recommended transformation chips with zero cloud latency.

2. **`engine/cache.py` (`TransformCache`):**
   - LRU + TTL (`900s`, max `512` entries) cache keyed by SHA-256 of `(provider, text, action, outcome, context, target_language, thinking_language, regional_variety, preserve_mixed_language, style_preference, generation_mode, variant_count, custom_instruction, incoming_message)`.
   - Never logs raw user message text inside metrics (`/v1/metrics`).

3. **`engine/router.py` (`ModelRouter`):**
   - Classifies incoming requests into:
     - `local` (short <= 4-word grammar fixes without code-mixing)
     - `fast` (standard English rewrites / shorten / simplify)
     - `strong_multilingual` (code-mixed / Hinglish / translation / intent generation / diplomatic & empathetic emotion calibration)
   - Provider factory (`providers/factory.py`) supports `gemini`, `groq`, `openrouter`, `openai`, `anthropic`, `huggingface`, local `ollama`, and offline fallback (`mock`).

4. **`engine/guardrails.py` (`verify_semantic_preservation`):**
   - Extracts numeric facts, clock times, and amounts from source drafts and flags if omitted during rewriting (`semantic_preserved: bool`).

5. **SSE Real-Time Streaming (`POST /v1/transform/stream`):**
   - Emits `event: meta` (detected language + recommended contexts), incremental `event: chunk` text updates, and final `event: done` payload consumed by `@vani/sdk-client`.

6. **Persistence & Auth (`auth.py`, `db/repository.py`, `db/postgres_schema.sql`):**
   - Argon2id password hashing + HMAC-SHA256 bearer JWT.
   - PostgreSQL schema ready (`postgres_schema.sql`), SQLite runtime fallback (`vani_dev.db` locally / `/tmp/vani_dev.db` on Vercel serverless).

---

## 3. Client Surfaces & Platform Boundaries

- **Android Keyboard (`apps/android-keyboard`):**
  - Full 4-row QWERTY + shift + `123` symbols layout (`VaniInputMethodService.kt`) with **280ms debounced** typing-pause local heuristics (no network request per keystroke), `LruCache<String, String>` client cache, `InputConnection.beginBatchEdit()` atomic replacement + Undo, context & language selector chips, password-field suppression, plus `VaniProcessTextActivity.kt` (`ACTION_PROCESS_TEXT`) for direct text-selection rewriting inside WhatsApp/Gmail.
- **Browser Extension (`apps/extension`):**
  - Chrome Manifest V3 React UI inside Shadow DOM (`<vani-companion-host>`), **350ms debounced** typing listener updating pill hints without blocking input, `Alt+Shift+Space` shortcut, sequence-guarded request cancellation, and site-specific adapters (`packages/editor-adapters`) prioritizing WhatsApp Web, Instagram Web, Discord, Gmail, LinkedIn, Google Docs, X.
- **Web Studio & Phone Companion (`apps/web`):**
  - React 19 + Tailwind + Direction B design tokens (`packages/design-system`), live Voice Mic + TTS Speak Aloud, Generational/Accessibility modes (`standard`, `gen_z`, `professional`, `simple`, `elder_friendly`), and installable PWA (`/?mode=whatsapp` + Web Share Target).
- **Windows Desktop (`apps/desktop`) & iOS Keyboard (`apps/ios-keyboard`):**
  - Runnable Python Windows clipboard bridge (`windows_bridge.py`), Tauri v2 UIA scaffold (`src-tauri/`), and Swift `KeyboardViewController.swift` (`hasFullAccess` + `isSecureTextEntry` guards).

### Supported vs. Restricted Platform Realities
- Third-party software cannot inject native UI buttons directly inside closed Android/iOS WhatsApp or Instagram binaries. Supported mechanisms (`InputMethodService`, `ACTION_PROCESS_TEXT`, iOS `UIInputViewController`, Browser DOM extension adapters, Windows UIA/clipboard) are strictly respected.
