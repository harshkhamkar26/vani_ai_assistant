# Vani Privacy & Security Specification

Communication drafts are deeply personal. Privacy and security are architectural constraints across every Vani client and backend module.

---

## 1. Core Guarantees

1. **Zero Silent Keystroke Capture:**
   - Neither the Browser Extension (`apps/extension/src/content.tsx`), Android IME (`VaniInputMethodService.kt`), nor Web App streams individual keystrokes to remote servers.
   - Typing-pause heuristics run **strictly locally on-device** (`250ms`–`350ms` debounce). Remote `/v1/transform` calls happen **only on explicit user action** (tapping an action/tone chip or keyboard shortcut).
2. **Automatic Sensitive-Field & Site Blocking:**
   - **Android IME:** Inspects `EditorInfo.inputType` (`TYPE_TEXT_VARIATION_PASSWORD`, `VISIBLE_PASSWORD`, `WEB_PASSWORD`, `NUMBER_VARIATION_PASSWORD`) and completely hides/disables AI UI inside secure fields.
   - **iOS Keyboard:** Respects `hasFullAccess` and disables AI triggers whenever `UITextInputTraits.isSecureTextEntry` is true.
   - **Browser Extension:** `packages/editor-adapters/privacy.ts` blocks `<input type="password">`, sensitive credit-card/OTP `autocomplete` attributes, banking domains (`hdfcbank.com`, `chase.com`, etc.) by default, and enforces per-site allow/block lists.
3. **No Auto-Send & Reversible Previews:**
   - Every transformation displays a preview alongside **Replace** / **Copy** / **Undo** controls. Vani **never presses Send / Submit** on any platform.
4. **Server-Side Secrets Only:**
   - All LLM credentials (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `ANTHROPIC_API_KEY`, `HF_TOKEN`) remain strictly on the Python FastAPI backend (`apps/api/app/config.py`), never embedded in React, Extension, Android, or iOS bundles.
5. **Minimal Data Retention & One-Click Erasure:**
   - Draft message contents are **not stored** in the database (`apps/api/app/db/repository.py`).
   - Personal `style_notes` are stripped server-side unless `style_opt_in == True`.
   - `DELETE /v1/user/data` permanently erases preferences, site permissions, and user account records.
   - Server cache (`TransformCache`) hashes request payloads in transient RAM (`TTL = 900s`) without logging plaintext drafts in telemetry (`/v1/metrics`).
6. **Authentication & Transport:**
   - Passwords hashed with **Argon2** (`argon2-cffi`), sessions signed with **HMAC-SHA256 JWT**, deployed over HTTPS (`vani-ai-companion.vercel.app`), with per-subject sliding-window rate limiting (`rate_limit.py`).
