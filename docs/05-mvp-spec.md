# Phase 5: MVP Specification & Build Roadmap

**Project:** Multilingual AI Communication Companion (*Vani Studio*)  
**Phase:** Phase 5 — MVP Specification (No Application Code Yet)  
**Date:** December 15, 2026  
**Implementation Status:** All features and behaviors specified below are **Planned** (build begins in Phase 7 after Phase 5 approval).

---

## 1. MVP Product Scope & Core Principles

- **Core Vision:** Help people express what they already think—directly inside the text fields where they already write—without switching to ChatGPT, writing prompts, or learning grammar jargon.
- **Non-Negotiable Trust Rules:**
  1. **Never auto-sends:** The extension never clicks Send or submits any form on the user's behalf.
  2. **Explicit trigger only:** Text is never read, transmitted, or logged passively while typing; processing begins only when the user clicks an action, presses a shortcut, or uses the right-click context menu.
  3. **Zero AI keys in client:** All AI provider credentials reside exclusively on the FastAPI backend.

---

## 2. Core In-Page Interaction Specification

### 2.1 Trigger Mechanisms
1. **Text Selection Pill:** Selecting text inside a supported editable field displays a compact Direction B floating pill (`Say It Better`, `From Idea`, `Fix`, `Translate`) anchored safely above/below the selection without obscuring the active line.
2. **Keyboard Shortcut:** `Alt+Shift+Space` (customizable in Chrome shortcuts) summons the companion for the focused field or current selection.
3. **Browser Context Menu:** Right-clicking selected text in an editable field offers *"Vani: Say It Better"*, *"Vani: Turn Idea into Message"*, and *"Vani: Translate"*.
4. **Idle Footprint:** When no field is focused/selected and no shortcut is pressed, **zero** floating buttons or persistent sidebars appear on host pages.

### 2.2 Suggestion Card & Safe Text Operations
Once triggered, the Suggestion Card (styled in `@vani/design-system` Direction B) renders inside an isolated Shadow DOM host:
- **Preview:** Clearly stacks **What you wrote** (muted italic) above **Suggested phrasing** (high-contrast `Fraunces` editorial text) plus a 1-line **Reassurance Note** (e.g., *"Kept your polite request without sounding stiff"*).
- **Replace (`Enter`):** Atomically inserts the chosen suggestion into the target editor using the site's native editor adapter and pushes the previous text onto the local Undo stack.
- **Copy (`C`):** Copies the suggested text to the clipboard with `"Copied!"` confirmation (primary fallback for canvas-rendered editors like Google Docs).
- **Undo / Redo:** Local multi-step history stack inside the active field (`Go Back (Undo)` / `Redo`) so users can safely experiment without fear of losing their original words.
- **See Another Way (`Alt`): ** Requests or cycles alternative phrasings without overwriting the user's draft.
- **Dismiss (`Esc`):** Closes the card cleanly with zero side effects.

### 2.3 Progressive Disclosure Rules
To avoid overwhelming low-literacy users (Persona 4) while keeping speed high for daily professionals (Persona 3):
- **Primary Toolbar:** Shows **4 actions** (*Say It Better*, *From Idea*, *Fix*, *Translate*) + **1 Context Badge** (*Writing to: Professor ▾*).
- **Overflow Menu (`More`):** Reveals secondary actions (*Shorten*, *Expand*, *Simplify*, *Explain*, *Generate Reply*, *Custom Instruction*).
- **Intent Mode Variants:** Initially renders **3 variants** (*Natural*, *Professional*, *Short*) with a 1-click `+ Show Friendly & Confident` expand toggle exposing all 5 variants.

---

## 3. Core Modes, Contexts & Actions

### 3.1 "Say It Better" Outcome Controls
Jargon-free outcome chips mapped to prompt pragmatics:
- **Softer** — reduces bluntness, adds gentle framing.
- **Firmer** — sets clear boundaries politely without hostility.
- **Warmer** — adds human warmth and empathy.
- **Shorter** — trims filler while preserving every key fact.
- **More Polite** — adds respectful openers, modal softeners (*could/would*), and clean closings.
- **Simpler** — lowers reading complexity into plain, direct language.

### 3.2 Intent Mode (Rough Fragment → Complete Message)
- **Input:** Unstructured notes or code-mixed fragments (e.g., `"tell professor need two more days project"` or `"client asking free changes say no nicely"`).
- **Output:** Complete, ready-to-review message across **5 variants**:
  1. `Natural` (authentic human baseline)
  2. `Professional` (polished workplace/academic)
  3. `Short` (concise 1–2 sentences)
  4. `Friendly` (warm, approachable)
  5. `Confident` (assertive, clear)

### 3.3 Communication Contexts (10 Built-In)
Each context dynamically adjusts salutation, vocabulary, directness, modal hedging, and punctuation norms (including Gen Z chat punctuation awareness where periods on short casual chat replies are avoided in `Friend`/`Social media`):
1. `College` | 2. `Professor` | 3. `Friend` | 4. `Family` | 5. `Employer` | 6. `Recruiter` | 7. `Client` | 8. `Colleague` | 9. `Social media` | 10. `Customer support`

**Smart Site Inference (Overridable in 1 Click):**
- `mail.google.com` / `outlook.live.com` → defaults to `Professor` or `Colleague` (heuristic cues on recipient/subject, never persisted without opt-in).
- `linkedin.com` → defaults to `Recruiter`.
- `web.whatsapp.com` → defaults to `Friend` / `Family`.
- `app.slack.com` → defaults to `Colleague`.
- `x.com` → defaults to `Social media`.

### 3.4 Complete Action Set
| Action | Tier | Description |
| :--- | :--- | :--- |
| **Say It Better** | Tier 1 (MVP) | Outcome-driven rewrite (*Softer, Firmer, Warmer, Shorter, More Polite, Simpler*). |
| **Intent Mode (From Idea)** | Tier 1 (MVP) | Expands rough fragments into 5 context-tuned message variants. |
| **Fix Grammar (Keep Voice)** | Tier 1 (MVP) | Fixes spelling, articles, tenses, and punctuation without scrubbing personality or forcing corporate tone. |
| **Translate** | Tier 1 (MVP) | Meaning-based, emotion-preserving any-to-any translation (incl. Hinglish & code-mixed inputs). |
| **Change Tone / Simplify / Shorten / Expand** | Tier 1 (MVP) | Accessible in the Suggestion Card & `More` overflow menu. |
| **Explain** | Tier 1 (MVP) | Plain-language explanation (in the user's thinking language) of what a received message means or why phrasing changed. |
| **Generate Reply** | Tier 1 (MVP) | User selects an incoming message + enters an optional brief intent (or leaves blank) → generates context-appropriate reply drafts. |
| **Custom Instructions** | Tier 1 (MVP) | Optional short user instruction (e.g., *"mention I'm available after 4 PM"*) inside overflow drawer—never forced on basic users. |
| **Voice-to-Polished-Text** | Tier 2 (Next Release) | Speak in native/mixed language → intent-polished text in target language/context. |

---

## 4. Multilingual Intelligence Specification

- **Supported Language Coverage (MVP):**
  - **South Asian Core:** English (Indian, US, UK), Hindi (Devanagari & Romanized), Hinglish (code-mixed), Marathi, Gujarati, Tamil, Telugu, Bengali, Punjabi.
  - **Global Core:** French, Spanish, German, Portuguese (PT/BR), Arabic, Japanese, Korean, Chinese (Simplified/Traditional), plus additional languages supported by the active LLM adapter.
- **Behavioral Invariants:**
  1. **Zero forced language dropdown on input:** Automatic detection handles pure native scripts, Romanized transliteration (`"kal"`, `"nahi"`, `"kasa ahes"`), and mid-sentence code-mixing seamlessly.
  2. **Meaning-based, never word-for-word:** Idioms, honorifics (*"Sir/Ma'am"*, *"Aap"*), and Hinglish syntax (*"assignment submit nahi kar paunga"*) translate into idiomatic target prose.
  3. **Any-to-any direction:** Supports `Hinglish → English`, `Marathi → English`, `English → Hindi`, `English → Spanish`, `Hindi → Clean Hinglish`, etc.
  4. **Emotion & Politeness Polarity Guardrail:** A respectful draft never turns blunt/rude; a firm boundary never turns aggressive or overly submissive.
  5. **Anti-Cliché Filter:** Prompt layer explicitly forbids robotic AI tells (*"I hope this email finds you well," "delve," "kindly do the needful"* unless appropriate).
- **User Language Preferences (Never Assuming English Default):**
  - `thinking_language`: User's natural mental drafting language (e.g., `hi-Latn`, `mr`, `en-IN`).
  - `default_output_language`: Explicitly chosen by user during onboarding (plus **per-context output defaults**, e.g., `Professor → en-US`, `Family → hi-Deva`).
  - `additional_languages`: Quick-switch target chips.
  - `regional_variety`: e.g., `en-IN`, `en-US`, `en-GB`, `es-419`, `es-ES`, `pt-BR`, `pt-PT`.
  - `preserve_mixed_language`: Boolean toggle—when ON in casual contexts (`Friend`, `Family`), polishes Hinglish *as clean natural Hinglish* instead of forcing English.

---

## 5. Privacy, Safety & Trust Requirements

1. **Zero Silent Collection:** No keystroke listeners, no background DOM scraping, no passive telemetry of text contents.
2. **Minimal Retention:** Backend processes transformation requests ephemerally in memory; raw user input/output text is **not** stored in PostgreSQL logs. Only anonymized aggregate usage counts (and opt-in style rules if explicitly enabled) are persisted.
3. **Encrypted Transmission:** HTTPS/TLS 1.2+ for all extension/web ↔ backend traffic; encrypted secrets at rest on server.
4. **Per-Website Permission Controls & Default Blocklist:**
   - Extension popup lets users pause/disable Vani on any domain in 1 click.
   - **Sensitive-site blocklist active by default:** Banking, fintech, UPI/payment checkouts, tax portals, healthcare portals, and `<input type="password">` / `autocomplete="cc-*"` fields are strictly blocked from injection and triggers.
5. **Opt-In Style Preferences & User-Controlled Deletion:** Style preferences are saved only with explicit consent; one-click **"Delete my saved data"** wipes account preferences and revokes tokens immediately.
6. **Plain-Language Privacy Explanation:** Readable 4-bullet summary directly inside the Extension Popup and Dashboard (*"We only read text you highlight and click to improve. We never log passwords, bank pages, or background typing."*).

---

## 6. Non-Functional Targets & Resilience

- **Latency:** Backend transform API p95 **< 1.5s** for standard rewrites; streaming or skeleton loading state shown immediately at `0ms`.
- **Error & Offline Handling:** Clear, friendly Direction B error banner (*"You appear offline"* / *"Writing helper timed out — your original text is untouched"*) with **Try Again** button; zero silent failures.
- **Rate Limiting:** Tiered token-bucket rate limiter protecting backend quotas (friendly message with reset timer when hit).
- **Accessibility:** Full keyboard navigation (`Tab`, `Enter`, `Esc`, `ArrowLeft/Right`), WCAG AA contrast (`≥ 4.5:1`), `aria-live="polite"`, and `prefers-reduced-motion` support.

---

## 7. Incremental Build Roadmap (Phase 7 Execution Plan)

| Increment | Scope | Exit Verification Gate |
| :--- | :--- | :--- |
| **Step 1** | Shared packages (`@vani/design-system` polish, `@vani/shared-types`, `@vani/sdk-client`) | TypeScript build & unit tests pass |
| **Step 2** | FastAPI Backend (`/apps/api`), Provider Adapter (`Gemini`, `OpenAI`, `Claude`, `Mock`), Prompt Layer, Auth & DB | `pytest` suite passes (auth, rate limit, provider normalization, mock + live smoke test) |
| **Step 3** | Settings & Privacy Dashboard (`/apps/web` — React, TS, Tailwind) | Production build passes; light/dark + preferences CRUD verified against API |
| **Step 4** | Chrome MV3 Extension Core (`input`, `textarea`, `contenteditable`, Shadow DOM, shortcuts, context menu) | Plain HTML form insertion, undo/redo, style isolation & keyboard nav verified |
| **Step 5** | Rich-Text Site Adapters (Gmail, LinkedIn, WhatsApp Web, Outlook Web, Slack, X, Google Docs fallback) | Compatibility matrix (`/docs/compatibility.md`) executed and recorded honestly |
| **Step 6** | Context Modes (10), Intent Mode (5 variants), "Say It Better" (6 outcomes), Reply & Explain | End-to-end API + UI state tests pass |
| **Step 7** | Multilingual & Hinglish Tuning + `/tests/multilingual` Benchmark Suite | All multilingual categories tested and recorded with pass/fail notes |
| **Step 8** | Privacy Controls (domain toggle, banking blocklist, password-field guard, data deletion) | Automated tests confirm zero injection on blocked domains & password inputs |
| **Step 9** | Hardening (API failure/timeout, offline UX, rate limit, performance latency audit) | Full regression pass + readiness report |

---

## 8. Irreversible / Ambiguous Decisions Flagged for User Confirmation

Per Operating Rules, please confirm or adjust these 3 choices before Phase 7 backend & deployment setup:
1. **Default Primary AI Provider (behind our provider-agnostic adapter):**  
   *Recommended:* **Google Gemini (`gemini-2.5-flash` for low-latency rewrites/translations + `gemini-2.5-pro` fallback for complex Intent Mode)** due to strong Indic/Hinglish performance and sub-1.2s speed, with `OpenAI` and `Anthropic` adapters ready via `.env` config. *(User to supply API key in `.env` during Phase 7 or rely on `MockProvider` for local testing).*
2. **Backend & Database Hosting:**  
   *Recommended:* **Vercel** for `/apps/web` (React dashboard) + **Render or Railway / Fly.io** for `/apps/api` (FastAPI) + **Neon or Supabase Managed PostgreSQL** (with local SQLite/Docker Postgres fallback for dev).
3. **Pricing / Free-Tier Quota Model:**  
   *Recommended:* Generous free tier (**50 explicit actions/day**, zero forced login for first **5 trial actions**), plus optional Pro tier or campus pack—avoiding Grammarly/Wordtune's restrictive 10/day wall.
