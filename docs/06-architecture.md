# Phase 6 (Docs): System Architecture & Technical Design

**Project:** Multilingual AI Communication Companion (*Vani Studio*)  
**Phase:** Phase 5 — Architecture Deliverable (`/docs/06-architecture.md`)  
**Date:** December 15, 2026  
**Status:** Architecture **Planned** (implementation starts in Phase 7; `@vani/design-system` tokens already created in Phase 4).

---

## 1. High-Level Modular Monorepo Layout

Designed so future **Desktop (Tauri/Electron)**, **Mobile PWA / React Native**, and **Custom Mobile Keyboards** reuse the exact same FastAPI backend, normalized AI contracts, design tokens, and SDK client without duplicating business logic:

```text
/
├── apps/
│   ├── api/                        # Python 3.12 + FastAPI backend (AI keys live ONLY here)
│   │   ├── app/
│   │   │   ├── main.py             # FastAPI app, CORS, rate-limit middleware, /v1 routes
│   │   │   ├── config.py           # Env settings (provider selection, DB URL, JWT secret)
│   │   │   ├── auth/               # JWT + Argon2 auth, trial token handler
│   │   │   ├── db/                 # SQLAlchemy async models & Alembic migrations (PostgreSQL)
│   │   │   ├── providers/          # Provider-independent AI adapter interface + implementations
│   │   │   │   ├── base.py         # AIProviderAdapter ABC + normalized Request/Response models
│   │   │   │   ├── gemini.py       # Google Gemini adapter
│   │   │   │   ├── openai_client.py# OpenAI adapter
│   │   │   │   ├── anthropic_client.py # Anthropic Claude adapter
│   │   │   │   └── mock.py         # Deterministic offline/test adapter
│   │   │   └── prompts/            # Context pragmatics, Hinglish/code-mix rules, anti-cliché guards
│   │   └── tests/                  # pytest unit & integration tests
│   ├── web/                        # React + TypeScript + Tailwind settings & privacy dashboard (Vercel)
│   └── extension/                  # Chrome Manifest V3 extension
│       ├── manifest.json
│       ├── background/             # Service worker: API proxy, commands, contextMenus, blocklist
│       ├── content/                # Selection/shortcut listener + Shadow DOM UI mount
│       └── popup/                  # Direction B pocket extension popup
├── packages/
│   ├── design-system/              # [Implemented in Phase 4] tokens.css, tokens.ts, components.css
│   ├── shared-types/               # Canonical TypeScript schemas matching FastAPI Pydantic models
│   ├── sdk-client/                 # Reusable API client (shared by web, extension, future mobile/desktop)
│   └── editor-adapters/            # Pure TS DOM editor adapters (input, textarea, contenteditable, site-specific)
├── prototypes/                     # [Implemented in Phase 3] Clickable HTML exploration prototypes
├── tests/
│   └── multilingual/               # Golden multilingual & Hinglish test suite + evaluation runner
└── docs/                           # Phase 1–7 specifications, compatibility matrix & decisions
```

---

## 2. End-to-End Request & Security Flow

```text
[Host Webpage Field]
   │  (User highlights text OR presses Alt+Shift+Space OR right-clicks)
   ▼
[Content Script + Editor Adapter] ──► Checks Sensitive Field Guard (password/cc) & Site Allowlist
   │  (Mounts Direction B UI inside isolated Shadow DOM; ZERO passive keystroke capture)
   ▼
[Chrome Background Service Worker] ──► Attaches user JWT / trial token (NEVER holds AI API keys)
   │  HTTPS POST /v1/transform
   ▼
[FastAPI Backend (/apps/api)]
   ├─► Rate Limiter & Auth Guard
   ├─► Prompt Builder (Context + Outcome + Multilingual/Code-Mix Policy + User Preferences)
   ├─► Provider-Independent Adapter (Gemini / OpenAI / Claude / Mock)
   └─► Response Normalizer + Anti-Cliché Post-Check
   │  Normalized JSON (variants[], detected_language, reassurance_note, latency_ms)
   ▼
[Shadow DOM Suggestion Card] ──► User previews Before/After → clicks Replace / Copy / Undo
```

**Security Boundary:** No AI provider SDK or API key is ever bundled into `/apps/extension`, `/apps/web`, or `/packages/*`. All AI calls flow exclusively through `/apps/api`.

---

## 3. Chrome Manifest V3 Extension Architecture (`/apps/extension`)

### 3.1 Manifest V3 Capabilities & Minimal Permissions
- **Permissions:** `activeTab`, `storage`, `contextMenus`, `scripting` (minimal least-privilege footprint; avoid alarming `"tabs"` or `"history"` permissions).
- **Commands (`chrome.commands`):** `trigger-companion` bound to `Alt+Shift+Space` (cross-platform friendly, avoids OS/browser conflicts).
- **Context Menu (`chrome.contextMenus`):** Created once on `runtime.onInstalled` for `"editable"` and `"selection"` contexts (`"Vani: Say It Better"`, `"Vani: From Rough Idea"`, `"Vani: Translate"`).

### 3.2 Shadow DOM Style Isolation
- Mount a custom `<vani-companion-host>` element attached to `document.documentElement` with `attachShadow({ mode: 'open' })` *(Trade-off: `'open'` Shadow DOM still fully isolates CSS/fonts via `@vani/design-system/tokens.css` `:host` variables and `all: initial` reset, while remaining inspectable by automated Playwright accessibility/DOM-isolation tests)*.
- Font fallbacks (`Plus Jakarta Sans`, `Fraunces`, `Noto Sans Devanagari`) are packaged or safely loaded with system-serif/sans fallbacks so CSP-strict sites like Gmail never render broken text.

### 3.3 Editor Adapter Strategy (`packages/editor-adapters`)
Instead of a brittle one-size-fits-all `element.value = ...` hack (which breaks React controlled inputs, Draft.js, ProseMirror, Lexical, and WhatsApp Web), insertion routes through an ordered adapter registry:
1. **`StandardInputAdapter`** (`<input>`, `<textarea>`): Uses native `HTMLInputElement.prototype.value` / `HTMLTextAreaElement.prototype.value` setter + dispatches `input` & `change` events so React/Vue state updates cleanly.
2. **`ContentEditableAdapter`** (Gmail, Outlook Web, generic rich boxes): Saves `Range` selection; replaces via `document.execCommand('insertText', false, text)` (preserves host native Undo stack where supported) with `Range.deleteContents()` + `insertNode` + `InputEvent` fallback.
3. **Site-Specific Adapters** (extending `ContentEditableAdapter` with host DOM selectors & caret restoration):
   - `GmailAdapter` (`div[role="textbox"][g_editable="true"]`)
   - `LinkedInAdapter` (`div.msg-form__contenteditable`, post modal)
   - `WhatsAppAdapter` (`div[contenteditable="true"][data-tab="10"]`, Lexical editor `InputEvent('beforeinput')` dispatch)
   - `SlackAdapter` (Quill `ql-editor`)
   - `XAdapter` (Draft.js `public-DraftEditor-content` `beforeinput` / clipboard paste event simulation)
   - `GoogleDocsAdapter`: Explicitly detects Docs' canvas renderer (`kix-appview-editor`), surfaces a clear *"Google Docs blocks direct auto-replace — click Copy & press Ctrl+V"* mode rather than silently failing!
4. **Local Undo/Redo Manager:** Every `Replace` records `{ previousText, selectionStart, selectionEnd }` per field instance so clicking `Go Back (Undo)` restores the exact original draft deterministically.

---

## 4. Backend & Provider-Independent AI Layer (`/apps/api`)

### 4.1 Normalized API Contract (`POST /v1/transform`)
A single normalized request/response schema powers every action (`say_it_better`, `intent_mode`, `fix_grammar`, `translate`, `change_tone`, `simplify`, `shorten`, `expand`, `explain`, `generate_reply`, `custom`):

```json
// Normalized Request
{
  "text": "Sir kal assignment submit nahi kar paunga because thoda pending work hai.",
  "action": "say_it_better",
  "outcome": "more_polite",
  "context": "professor",
  "target_language": "en-IN",
  "thinking_language": "hi-Latn",
  "preserve_mixed_language": false,
  "custom_instruction": null,
  "incoming_message": null,
  "variant_count": 3
}

// Normalized Response
{
  "request_id": "req_01J...",
  "detected_language": "hi-Latn+en",
  "target_language": "en-IN",
  "context": "professor",
  "primary": {
    "text": "Dear Professor, I will not be able to submit tomorrow's assignment on time as some work is still pending. Could I please have a short extension?",
    "label": "More Polite",
    "reassurance_note": "Kept your respectful request without sounding stiff or robotic."
  },
  "alternatives": [
    { "text": "...", "label": "Natural" },
    { "text": "...", "label": "Short" }
  ],
  "provider": "gemini",
  "model": "gemini-2.5-flash",
  "latency_ms": 840
}
```

### 4.2 Provider-Independent Adapter Interface (`apps/api/app/providers/base.py`)
```python
class AIProviderAdapter(Protocol):
    name: str
    async def generate(self, system_prompt: str, user_prompt: str, *, json_schema: dict, timeout_s: float = 12.0) -> ProviderResult: ...
    async def health_check(self) -> bool: ...
```
- **Swappable via Config (`AI_PROVIDER=gemini|openai|anthropic|mock`):** Changing providers requires zero changes in routes, prompts, extension, or web dashboard.
- **Tiered Routing Support:** Fast tasks (`fix_grammar`, `shorten`, `say_it_better`) route to a fast/low-cost model tier; complex `intent_mode` or multi-variant nuance can route to a stronger tier if configured.
- **Fallback & Resilience:** Timeouts (`12s` default) or upstream 5xx errors return a structured `502`/`504` JSON error with plain-language `user_message` (*"Writing helper took too long — please try again"*) so the UI displays a clean retry banner.

### 4.3 Prompt Layer Architecture (`apps/api/app/prompts/`)
1. **System Core:** Sets zero-cliché rules (bans *"I hope this email finds you well"*, *"delve"*, *"kindly revert"* unless contextually asked), strict JSON output schema, and meaning/emotion preservation rules.
2. **Context Pragmatics Registry:** Declarative dictionary for all 10 contexts (`professor`, `college`, `friend`, `family`, `employer`, `recruiter`, `client`, `colleague`, `social_media`, `customer_support`) defining greeting norms, modal hedging, and Gen Z chat punctuation awareness (e.g., omitting stiff trailing periods on single-line casual `Friend` chats).
3. **Multilingual & Code-Mixing Rules:** Instructs the model to parse Romanized Indic tokens phonetically/semantically in context (resolving homographs like *main*, *par*, *kal*), preserve respectful intent without literal calques, and honor `preserve_mixed_language`.

---

## 5. Database, Auth & Privacy Architecture

### 5.1 PostgreSQL Schema (`apps/api/app/db/models.py`)
*(Designed for PostgreSQL in production; compatible with SQLAlchemy async + SQLite in-memory/file for zero-friction local tests.)*

- **`users`**: `id (UUID PK)`, `email (unique)`, `password_hash (Argon2)`, `display_name`, `created_at`, `is_active`.
- **`user_preferences`**: `user_id (FK PK)`, `thinking_language`, `default_output_language`, `additional_languages (JSONB)`, `regional_variety`, `preserve_mixed_language (bool)`, `theme ('light'|'dark'|'system')`, `style_opt_in (bool)`, `opt_in_style_notes (JSONB, nullable)`, `updated_at`.
- **`context_language_rules`**: `id (UUID PK)`, `user_id (FK)`, `context_name`, `output_language`, `tone_default`.
- **`site_permissions`**: `id (UUID PK)`, `user_id (FK)`, `domain`, `status ('allowed'|'blocked')`.
- **`usage_counters`**: `user_id_or_anon_hash`, `date`, `request_count` *(metadata only — **never** stores prompt or response text)*.

### 5.2 Authentication & Trial Flow
- **Password Security:** Argon2id hashing (`passlib`/`argon2-cffi`).
- **Session Tokens:** Short-lived JWT Access Token (`15m`) + rotating Refresh Token (`30d`) stored in `HttpOnly; Secure; SameSite=Lax` cookie for `/apps/web`, and `chrome.storage.local` (over HTTPS) for `/apps/extension`.
- **Frictionless First Run:** Unauthenticated users receive a signed **5-action Trial Token** before being prompted to sign up—eliminating the #1 onboarding complaint against QuillBot while still protecting backend API quotas via IP + token-bucket rate limiting.
- **Right to Erasure (`DELETE /v1/user/data`):** Deletes `user_preferences`, `context_language_rules`, `site_permissions`, `usage_counters`, and `users` record in one atomic transaction.

---

## 6. Deployment Topology & Reusability

| Component | Stack | Hosting Target | Reused By Future Clients? |
| :--- | :--- | :--- | :--- |
| **Web Settings & Privacy Dashboard** (`/apps/web`) | React, TypeScript, Tailwind CSS + `@vani/design-system` | **Vercel** | — |
| **Chrome Extension** (`/apps/extension`) | Manifest V3, Shadow DOM, TS + `@vani/design-system` + `@vani/editor-adapters` | Chrome Web Store | Reuses `@vani/shared-types`, `@vani/sdk-client`, `@vani/design-system` |
| **Core Backend API** (`/apps/api`) | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy Async | **Render / Railway / Fly.io** + Managed PostgreSQL (**Neon / Supabase**) | **Yes — 100% shared** by future Desktop, Mobile App, and Mobile Keyboard clients |
| **Shared Client Packages** (`/packages/*`) | TypeScript (`shared-types`, `sdk-client`, `design-system`, `editor-adapters`) | Monorepo workspace (`npm` workspaces) | **Yes** — Mobile PWA, React Native, & Desktop clients import directly |

### Future Client Reuse Path
- **Mobile PWA / React Native:** Imports `@vani/sdk-client` + `@vani/shared-types` + `@vani/design-system` tokens; hits `POST /v1/transform`.
- **iOS / Android Custom Keyboard:** Native Swift/Kotlin IME calls the exact same `/v1/transform` endpoint with `client_platform: "ios_keyboard" | "android_keyboard"`.
- **Desktop Companion (Electron / Tauri):** Embeds React UI using `@vani/design-system` + `@vani/sdk-client` over OS clipboard/accessibility APIs.
