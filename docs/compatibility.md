# Website Compatibility & Hardening Matrix

**Project:** Multilingual AI Communication Companion (*Vani Studio*)  
**Date:** December 15, 2026  
**Honesty Policy:** Only surfaces actually executed against our built Chrome MV3 extension (`apps/extension/dist/content.js`) in this session are marked **Tested**. Authenticated third-party web apps that require live user login are marked **Not Live-Tested (Adapter Implemented)** with exact manual verification steps.

---

## 1. Website & Editor Compatibility Matrix

| Surface / Site | Adapter (`packages/editor-adapters`) | Status | Insertion Behavior | Undo Behavior | Known Risks / Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Plain HTML Form** (`<input>`, `<textarea>`, `<div contenteditable="true">`) | `StandardInputAdapter` / `RichSiteAdapter` | **Tested (Pass)** *(Headless Chrome harness [`tests/extension_dom_harness.html`](../tests/extension_dom_harness.html))* | Native prototype setter + `input`/`change` events; `execCommand('insertText')` / `InputEvent` for `contenteditable`. Verified on `<input>`, `<textarea>`, and `contenteditable`. | Multi-step local `UndoRedoManager` restored exact original text on all 3 field types. | `<input type="password">` strictly blocked (`passwordBlocked: true`). |
| **Gmail** (`mail.google.com`) | `RichSiteAdapter` (`div[role="textbox"][g_editable="true"]`) | **Planned / Adapter Implemented — Not Live-Tested** | Replaces active `contenteditable` node via `execCommand('insertText')` to keep Gmail undo history intact. | Local `UndoRedoManager` + native `Ctrl+Z` when `execCommand` succeeds. | Requires authenticated Gmail session to verify cursor placement in quoted reply threads. |
| **LinkedIn** (`linkedin.com`) | `RichSiteAdapter` (`div[contenteditable="true"]`) | **Planned / Adapter Implemented — Not Live-Tested** | Targets LinkedIn DM & post composer `contenteditable` fields with `InputEvent` dispatch. | Local `UndoRedoManager` restores original DOM text. | LinkedIn's Ember/React composer state must be verified in a logged-in Chrome profile. |
| **WhatsApp Web** (`web.whatsapp.com`) | `RichSiteAdapter` | **Planned / Adapter Implemented — Not Live-Tested** | Lexical editor requires `execCommand('insertText')` or synthetic `beforeinput`; fallback sets `textContent` + `InputEvent`. | Local `UndoRedoManager`. | Lexical editors occasionally reject direct `textContent` assignment if `execCommand` returns false—must verify with logged-in WhatsApp Web. |
| **Google Docs** (`docs.google.com`) | `GoogleDocsFallbackAdapter` | **Planned / Fallback Implemented — Not Live-Tested** | Intentionally detects `.kix-appview-editor` canvas renderer and returns `mode: 'copy_fallback'` rather than breaking the document. | N/A (does not mutate canvas directly). | **Known Failure Mode:** Docs renders text on `<canvas>`, blocking direct DOM text replacement. Users receive `"Copy"` + `Ctrl+V` guidance. |
| **Outlook Web** (`outlook.live.com`) | `RichSiteAdapter` | **Planned / Adapter Implemented — Not Live-Tested** | RoosterJS `contenteditable` editor via `execCommand('insertText')`. | Local `UndoRedoManager` + editor undo. | Needs authenticated Outlook Web verification. |
| **Slack** (`app.slack.com`) | `RichSiteAdapter` | **Planned / Adapter Implemented — Not Live-Tested** | Quill `ql-editor` `contenteditable` via `execCommand('insertText')`. | Local `UndoRedoManager`. | Multi-paragraph Slack blocks may flatten newlines if pasted as plain text—needs live verification. |
| **X (Twitter)** (`x.com`) | `RichSiteAdapter` | **Planned / Adapter Implemented — Not Live-Tested** | Draft.js composer (`role="textbox"`). | Local `UndoRedoManager`. | **Known Risk:** Draft.js frequently ignores `textContent = ...` unless `execCommand('insertText')` or `ClipboardEvent('paste')` is handled—needs live verification. |

---

## 2. Hardening & Cross-Cutting Verification Results

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| **Extension Style Isolation (Shadow DOM)** | **Tested (Pass)** | Injected hostile host CSS (`button { background: red !important; } * { letter-spacing: 8px; }`) into `tests/extension_dom_harness.html`; `#vani-replace` inside `vani-companion-host.shadowRoot` computed background was not red and `letterSpacing !== '8px'` (`styleIsolated: true`). |
| **Keyboard Accessibility** | **Tested (Pass)** | `Escape` key dismissed Shadow DOM overlay (`escapeDismissed: true`). Semantic `<button>`, `<select>`, `aria-live="polite"`, `aria-busy`, and `:focus-visible` rules verified in `@vani/design-system`. |
| **Loading & Error States** | **Tested (Pass)** | `apps/api/tests/test_api.py` verified 504 timeout and malformed LLM JSON `502` structured responses (`retryable: true`); UI loading skeletons & error banners implemented in `apps/web/src/components/DesignSystemReactView.tsx` and `apps/web`. |
| **Offline Behaviour** | **Implemented (Code Verified)** | `packages/sdk-client/index.ts` checks `navigator.onLine === false` before fetching and throws `VaniApiError(0, 'OFFLINE', 'You appear to be offline. Your original text is untouched.')`. |
| **Rate Limiting** | **Tested (Pass)** | `test_rate_limiting_and_provider_timeout_error_ux` verified sliding-window `429 RATE_LIMITED` response on the 3rd request when `rate_limit_per_minute=2`. |
| **Performance (Time-to-Suggestion)** | **Tested (Mock Baseline)** | Full `pytest` suite (6 tests) + `10`-case multilingual eval ran against `MockAdapter` in `< 1.3s` total (`~1–15ms` per request). Live Gemini/OpenAI/Anthropic latency (`target < 1.5s p95`) requires a live API key in `apps/api/.env`. |
| **Multilingual Test Set (`/tests/multilingual`)** | **Tested (10/10 Structural Pass under Mock)** | Executed [`tests/multilingual/run_multilingual_eval.py`](../tests/multilingual/run_multilingual_eval.py) → [`tests/multilingual/results.md`](../tests/multilingual/results.md) covering Hinglish, Marathi-English, pure Hindi, mixed scripts, short fragments, 700+ char text, Gen Z emoji/slang, emotional leave requests, and English→Hindi. Live LLM semantic pass pending API key. |
| **Backend Auth, Privacy & Data Deletion** | **Tested (Pass)** | Argon2id password hash, HMAC JWT auth, `style_opt_in=false` stripping `style_notes`, `hdfcbank.com` default blocked, and `DELETE /v1/user/data` all verified in `apps/api/tests/test_api.py`. |

---

## 3. How to Run Live Authenticated Site Verification Locally

1. Start the FastAPI backend with your real key in `apps/api/.env`:
   ```powershell
   cd apps/api
   Copy-Item .env.example .env
   # Set AI_PROVIDER=gemini and GEMINI_API_KEY=...
   python -m uvicorn app.main:app --reload --port 8000
   ```
2. Load `apps/extension/dist` via `chrome://extensions` → **Developer mode** → **Load unpacked**.
3. Open Gmail, LinkedIn, WhatsApp Web, Google Docs, Outlook Web, Slack, and X in Chrome, test `Alt+Shift+Space` / selection → **Use This** → **Go Back (Undo)**, and update Section 1 of this file with live observations.
