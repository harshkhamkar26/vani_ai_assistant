# Chapter 3: Code Architecture & Core Implementation Walkthrough

## 3.1 How the Components Work Together

![System Architecture](diagrams/fig1_system_architecture.png)

1. **Request Initiation & Cancellation (`packages/sdk-client/index.ts`):**
   - `VaniClient` computes a normalized client cache key (text, action, outcome, context, target language, style preference). Cache hits return in `< 1 ms`.
   - Rapid new triggers abort older HTTP requests via `AbortController`, preventing stale suggestions from overwriting newer text.
2. **Tier 1 On-Device Local NLP (`apps/api/app/engine/local_nlp.py`):**
   - `detect_language_tag()` checks Unicode ranges across 20+ scripts (Devanagari, Gujarati, Tamil, Telugu, Bengali, Punjabi, Kannada, Malayalam, Urdu vs. Arabic, Japanese, Korean, Chinese) and Hinglish/Marathi lexical markers.
   - `recommend_contexts()` infers top 3 target relationships (`professor`, `manager`, `recruiter`, `friend`, etc.) purely locally.
3. **SOV-to-SVO Grammatical Transformation (`apps/api/app/engine/linguistic.py`):**
   - Solves why literal Hindi-to-English word mapping breaks grammar (Hindi uses Time-Object-Verb order: `"kal report bhej do"`, whereas English uses Modal-Verb-Object-Time: `"Could you please share the report tomorrow?"`).
   - Extracts `salutation`, `time_phrase`, `reason` (`because`/`kyunki`), `urgent` modifier, and verb frame (`send`, `absence`, `delay`, `late`, `review`, `call`, `apology`, `update`), then reassembles fluent SVO English calibrated to the selected tone (`more_polite`, `softer`, `firmer`, `warmer`, etc.).
4. **Model Router & Safe Caching (`apps/api/app/engine/router.py`, `cache.py`):**
   - Short (`<= 4` words) non-mixed grammar fixes route locally (`local`); standard rewrites route to `fast`; code-mixed translation, Intent Mode, and nuanced emotions (`more_diplomatic`, `more_empathetic`) route to `strong_multilingual`.
   - Server `TransformCache` stores SHA-256 keyed responses (`max=512`, `ttl=900s`) without logging plaintext messages.
5. **Semantic Preservation Guardrail (`apps/api/app/engine/guardrails.py`):**
   - Extracts numbers and clock times (`4 PM`, `2500`, dates) before rewriting and flags `semantic_preserved = False` if any critical numeric detail is dropped.
6. **Live Android IME & Web Demo (`VaniInputMethodService.kt`, `LiveDemoPhoneApp.tsx`):**
   - Every keystroke cancels pending debounce callbacks (`280 ms`), ensuring zero network traffic on individual keystrokes.
   - Tapping **Polite** updates the active compose field atomically via `InputConnection.beginBatchEdit()` (Android) or React state with instant **Undo**.
