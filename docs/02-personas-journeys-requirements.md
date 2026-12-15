# Phase 2: User Personas, Journeys, Prioritized Requirements & Success Metrics

**Project:** Multilingual AI Communication Companion  
**Tagline:** *"Think in your language. Express yourself in any language."*  
**Phase:** Phase 2 — Users and Requirements (No Application Code)  
**Date:** December 15, 2026  
**Implementation Status:** All features, targets, and workflows below are **Planned** (application build starts only after Phase 4 approval).

---

## 1. User Personas & Journey Analysis

### Persona 1: Ananya Sharma — Student Writing to Professors
- **Profile:** 20-year-old undergraduate Computer Science student at an English-medium university (e.g., studying in India or an international student abroad). Comfortable with WhatsApp/Instagram, anxious about formal academic email.
- **Thinking vs. Writing Language:** Thinks in English/Hinglish; writes academic emails in formal English.
- **Core Pain Points:**
  - Terrified of sounding disrespectful or careless when asking for extensions, recommendation letters, or grade clarifications.
  - Falls into pragmatic transfer traps (e.g., *"Respected Sir, I am having a doubt..."* or overly blunt *"Please give 2 days extension"*).
  - Spends 10–15 minutes agonizing over a 4-line Gmail draft, switching to ChatGPT, then worrying the output sounds obviously AI-generated (*"I hope this email finds you well..."*).
- **Primary Journey (Happy Path):**
  1. Opens Gmail compose box (`To: prof.mehta@...`) and types a rough thought: `need 2 more days for assignment, had viral fever, will submit thursday`.
  2. Auto-detected context badge shows **Professor** (Gmail + academic keywords/recipient cues, 1-click editable).
  3. Clicks **"Write from Idea" (Intent Mode)** or presses keyboard shortcut (`Alt+Shift+Space`).
  4. Sees **3 crisp variants** first (*Natural*, *Professional*, *Short*) + optional expand for *Friendly* / *Confident*, each showing a clean diff/preview without AI fluff.
  5. Clicks **Preview / Replace** on *Professional* → inserts directly into Gmail body (leaving Undo available for instant rollback).
- **Unnecessary Steps Eliminated:**
  - Opening a new tab to ChatGPT; explaining *"I am a college student writing to my professor..."*; copying output; deleting ChatGPT intro/outro chatter and fixing broken line breaks.
- **Likely Usability Problems:**
  - Over-apologetic or stiff robotic English making the professor suspect ChatGPT wrote it.
  - Accidentally triggering the floating toolbar while selecting text just to copy a link or delete a paragraph.
  - Confusion if Subject line vs. Email Body aren't clearly handled.
- **Highest-Value Features:**
  - **Professor Context Mode** (appropriate salutation, modal softeners like *"Would it be possible..."*, zero sycophancy).
  - **Intent Mode** (turning rough fragments into complete emails).
  - **"Say It Better" outcome pills:** *More Polite*, *Softer*, *Shorter*.
  - **Zero AI clichés** (strict prompt guardrails against *"delve," "hope this finds you well"*).

---

### Persona 2: Rohit Verma — Hindi-Thinking Student Writing in English
- **Profile:** 22-year-old engineering / commerce graduate from a Tier-2 Indian city (e.g., Indore or Lucknow) applying for internships and emailing placement coordinators, mentors, and startups.
- **Thinking vs. Writing Language:** Thinks fluently in **Hindi and Romanized Hinglish**; expected to write in **English** across Gmail, LinkedIn, and Google Forms.
- **Core Pain Points:**
  - Knows the exact technical and interpersonal message in his head, but freezes when translating Hindi sentence structures (*"Sir kal interview schedule nahi ho payega because college exam hai"*).
  - Grammarly underlines all his Romanized Hindi words in red or corrupts them; Google Translate mangles mixed Hinglish sentences.
  - Feels embarrassed asking friends to proofread his LinkedIn DMs or internship follow-ups.
- **Primary Journey (Happy Path):**
  1. Opens LinkedIn message box to message a hiring manager and types naturally in Hinglish: `hi mam maine apply kiya tha internship ke liye, mera resume review kar sakte ho kya?`
  2. Presses the inline companion trigger (or selects text → floating mini-bar appears).
  3. Companion **auto-detects Hinglish** (no language dropdown required) and infers **Recruiter** context (LinkedIn).
  4. Clicks **"Say It Better"** (or **Polish to English**) → receives meaning-based, respectful English (*"Hi [Name], I recently applied for the internship role and wanted to kindly ask if you might have a moment to review my resume."*), plus a *Short* alternative.
  5. Clicks **Replace**, reviews it once, and sends it himself.
- **Unnecessary Steps Eliminated:**
  - Typing Hindi in Google Translate → copying broken English → pasting into Grammarly/ChatGPT to fix tone → pasting into LinkedIn.
- **Likely Usability Problems:**
  - Extension overwriting culturally respectful intent into overly casual American slang or cold demanding English.
  - Hinglish words with English homographs (*"main"*, *"par"*, *"kal"*) misparsed if context window is too narrow.
  - User unsure whether their *own* English preference (Indian English vs. US/UK) is respected.
- **Highest-Value Features:**
  - **Automatic Code-Mixing & Hinglish Intelligence** (Romanized Hindi + English without forced language selection).
  - **Meaning-based, emotion-preserving translation** (any-to-any, e.g., Hinglish → Professional English).
  - **Context Modes:** *Recruiter*, *Professor*, *Employer*, *Client*.
  - **Language Profile:** Thinking language = Hindi/Hinglish; Per-context Output = English (Work/College) & Hinglish/Hindi (Friends/Family).

---

### Persona 3: Meera Nair — Professional Writing Daily Emails & Slack Messages
- **Profile:** 34-year-old Senior Project Manager / Customer Success Lead working with distributed international teams and clients across Gmail, Outlook Web, Slack, and Google Docs.
- **Thinking vs. Writing Language:** Fluent bilingual professional (English + Malayalam/Hindi); writes 40+ messages a day under time pressure.
- **Core Pain Points:**
  - Context switching breaks deep work—jumping to ChatGPT to soften a blunt client pushback or turn bullet notes into a status update costs minutes and mental flow every hour.
  - Grammarly's persistent sidebar and aggressive rewrite popups lag Chrome and try to strip her concise executive voice into wordy corporate filler.
  - Needs rapid **Reply Generation** for incoming long client emails without pasting confidential client threads into random free extensions that train on user data.
- **Primary Journey (Happy Path):**
  1. Receives an escalated client email in Gmail/Outlook asking for an unrealistic Friday launch.
  2. Selects the received message → clicks **Generate Reply** (or types 6-word intent: `cannot ship friday, monday safe, offer partial preview`) under **Client** context.
  3. Picks **Firmer** or **Softer** depending on relationship; reviews original-vs-improved comparison in <2 seconds.
  4. Clicks **Replace** (or **Copy** in restricted rich editors); uses **Ctrl+Z / Undo** if she wants to tweak a phrase.
- **Unnecessary Steps Eliminated:**
  - Switching tabs, masking client names before pasting into ChatGPT, editing generic "As an AI..." style fluff, formatting bullets manually.
- **Likely Usability Problems:**
  - Rich-text editor breakage (cursor jumping, lost formatting, or failing Undo stack in Gmail/Slack/Google Docs).
  - Latency >2 seconds breaking fast keyboard-driven flow.
  - Corporate privacy rejection if sensitive domains or client text are processed silently.
- **Highest-Value Features:**
  - **Keyboard-first workflow** (`Alt+Shift+Space` / customizable shortcut) + fast sub-1.5s polishing.
  - **"Say It Better" precision shifts:** *Firmer*, *Softer*, *Shorter*, *More Polite*.
  - **Reply Helper** (generate context-aware draft reply to selected incoming text).
  - **Per-website Privacy Controls** (auto-blocked on banking/internal portals by default; explicit action only; zero passive keylogging).

---

### Persona 4: Ramesh Kulkarni — Older User Uncomfortable with English & Complex Tech
- **Profile:** 61-year-old retired bank officer / small business owner in Pune. Comfortable on WhatsApp Web and Gmail to message his children abroad, society committee members, and service providers, but hesitant with English grammar and intimidated by ChatGPT.
- **Thinking vs. Writing Language:** Thinks in **Marathi / Hindi**; often needs to write in **English** (society notices, bank/insurance queries, replies to younger relatives) or clean **Marathi/Hindi** (Devanagari or Romanized).
- **Core Pain Points:**
  - Never used ChatGPT; does not understand "prompts", "temperature", "model names", or grammar terms like *"imperative"* or *"active voice"*.
  - Small, low-contrast floating icons, hover-only menus, and sudden text replacements scare him ("Did I delete my message? Did it send automatically?").
  - Feels anxious making English mistakes when emailing his son's university or municipal office.
- **Primary Journey (Happy Path):**
  1. Opens Gmail or WhatsApp Web; types in simple Marathi-English or broken English: `water tank cleaning sunday morning 9am all flat members cooperat please`.
  2. Sees a clear, legible **"Improve message"** pill (high contrast, plain label—not an abstract sparkle icon) or clicks the browser toolbar button.
  3. Picks a plain-language button: **"Make Clear & Polite"** or **"Translate to English"** (or **"Write in Marathi"** for family).
  4. Sees a calm, large-text **Before vs. After** view with an explicit green **"Use this"** button and a clear **"Go back (Undo)"** button. Nothing happens until he confirms.
- **Unnecessary Steps Eliminated:**
  - Calling his son/daughter to "check this email before I send it"; opening ChatGPT and figuring out what to type; squinting at tiny nested menus.
- **Likely Usability Problems:**
  - Icon-only toolbars without text labels.
  - Rapid auto-disappearing popups or accidental clicks replacing his text with no obvious Undo.
  - Overwhelming option lists (10 contexts + 16 actions visible simultaneously).
  - Visual strain on small fonts (<14px) or low-contrast muted text.
- **Highest-Value Features:**
  - **Prompt-free, jargon-free plain labels** (*Make Polite*, *Fix Mistakes*, *Translate*, *Simpler*).
  - **High-contrast, large-target Before/After Preview** with explicit **Replace** + unmistakable **Undo** (and never auto-sending).
  - **Marathi / Hindi / Regional Indian language bidirectional support** (Devanagari + Romanized transliteration).
  - **Next Release Priority:** **Voice-to-polished-text** (speaking naturally in Marathi/Hindi and getting polished text).

---

### Persona 5: Kabir Joshi — Gen Z User Wanting Natural, Non-Cringe Conversational Language
- **Profile:** 19-year-old college sophomore and part-time freelance designer active on Discord, WhatsApp Web, X (Twitter), Slack, and LinkedIn.
- **Thinking vs. Writing Language:** Bilingual Hinglish/English digital native; switches rapidly between meme-fluent Gen Z peer chat and client/internship professionalism.
- **Core Pain Points:**
  - Existing AI tools (Grammarly, ChatGPT defaults) make him sound like a 45-year-old HR director (*"Kindly note," "Warm regards,"* ending casual texts with stiff periods that read passive-aggressive).
  - Wants quick help adjusting vibe without losing his voice: e.g., softening a boundary with a freelance client without sounding weak, or translating a funny Hinglish thought into natural English/Spanish for an online community.
  - Hates clunky sidebars, slow extensions, and paywalls after 10 clicks.
- **Primary Journey (Happy Path):**
  1. On WhatsApp Web / X / Discord, types a quick rough thought: `bhai client keeps asking free revisions idk how to say no nicely without losing the gig` or drafts `no worries we can do 1 more tweak but extra changes will be billed`.
  2. Triggers inline menu → selects **Client** context + **Firmer** or **Warmer** (or **Casual / Natural**).
  3. Gets natural, crisp, zero-cringe options that respect digital tone norms (no awkward *"Dear Sir"*, respects emoji/punctuation preferences).
  4. Presses `Enter` / clicks **Replace** and sends.
- **Unnecessary Steps Eliminated:**
  - Opening ChatGPT and prompting *"rewrite this so I don't sound like an AI or a boomer"*; manually stripping stiff greetings and periods.
- **Likely Usability Problems:**
  - AI stripping intentional lowercase style, emojis, or slang when set to Casual/Friend/Social context.
  - Over-correcting Hinglish banter into formal textbook English when "Preserve mixed-language writing" is turned on.
  - Any UI lag (>1s) or visual clutter on fast chat apps like Discord/WhatsApp/X.
- **Highest-Value Features:**
  - **Gen Z–aware Natural & Casual tone fidelity** (preserves emojis, avoids AI clichés and stiff periods in chat contexts).
  - **"Preserve mixed-language writing"** preference toggle (polishes Hinglish *as clean Hinglish* when talking to friends, or converts to clean English for clients).
  - **Context-sensitive adaptation:** *Client*, *Friend*, *Social media*, *Colleague*.
  - **Dark mode + ultra-fast keyboard shortcuts** with zero persistent screen clutter.

---

## 2. Prioritized Feature Requirements (3 Tiers)

> **Design Guardrail (from Phase 1 Critique):**  
> Features below enforce **progressive disclosure**: the inline floating toolbar defaults to **3–4 primary actions** + **1 auto-inferred Context chip**, expanding additional actions/variants only on click so Persona 4 (Ramesh) isn't overwhelmed while Persona 3 (Meera) and Persona 5 (Kabir) move at full speed.

### Tier 1: Essential MVP (Must-Ship Core)
*All items marked **Planned**.*

1. **In-Page Trigger & Shadow DOM Floating UI**
   - Explicit activation only: text selection pill, keyboard shortcut (`Alt+Shift+Space` configurable), or browser toolbar popup. Zero idle DOM clutter.
   - Shadow DOM style isolation so host pages (Gmail, LinkedIn, etc.) never break our UI and our CSS never leaks into host pages.
   - Safe text operations: **Preview (Original vs. Suggested)**, **Replace**, **Copy**, **Undo / Redo**, **See Alternatives**, and **never auto-sending**.
2. **Editor Adapter Engine (Tested Surface Tier)**
   - Clean support for standard `<input>`, `<textarea>`, and `contenteditable` fields.
   - Dedicated tested adapters for **Gmail**, **LinkedIn**, **WhatsApp Web**, **Outlook Web**, **Slack**, **X**, **Google Docs** (clipboard/fallback UX clearly surfaced where direct DOM mutation is blocked by Docs' canvas renderer), and plain HTML forms.
3. **"Say It Better" Outcome Controls (Zero Grammar Jargon)**
   - Primary outcomes: **Softer**, **Firmer**, **Warmer**, **Shorter**, **More Polite**, **Simpler**.
4. **Intent Mode (Rough Fragment → Complete Message)**
   - Takes fragmented notes/code-mixed thoughts (e.g., *"tell professor need two more days project"*) and generates structured messages.
   - Displays **3 default variants** (*Natural*, *Professional*, *Short*) with 1-click expand for *Friendly* and *Confident* (all 5 variants supported on the backend).
5. **Communication Contexts (Auto-Inferred + 1-Click Switch)**
   - Core contexts: *College, Professor, Friend, Family, Employer, Recruiter, Client, Colleague, Social media, Customer support*.
   - Smart site-based default inference (e.g., LinkedIn → *Recruiter/Colleague*, WhatsApp → *Friend/Family*, Gmail → *Professor/Colleague*), always visible and 1-click overridable.
6. **Core Writing Actions (Progressive Disclosure)**
   - Primary bar: *Say It Better*, *Write from Idea (Intent)*, *Fix Grammar (Keep Voice)*, *Translate*.
   - Overflow ("More"): *Shorten*, *Expand*, *Simplify*, *Generate Reply* (from selected received text), *Explain* (plain-language breakdown of changes/incoming text).
7. **Multilingual & Code-Mixing Core**
   - Automatic input language detection (no forced dropdown).
   - Meaning-based, emotion-preserving **any-to-any** transformation across **English, Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Bengali, Punjabi, French, Spanish, German, Portuguese, Arabic, Japanese, Korean, Chinese** (+ model-supported languages).
   - Code-mixing & Romanized transliteration handling (e.g., Hinglish → English, English → Hindi, Hinglish → clean Hinglish).
8. **Settings Dashboard & Multilingual Preferences**
   - Thinking language, **per-context default output language**, additional languages, regional variety (e.g., Indian English / US / UK; Latin-American vs. Spain Spanish), and **"Preserve mixed-language writing"** toggle.
   - Light and Dark themes + accessibility controls (font scale / reduced motion).
9. **Privacy, Security & Architecture Foundations**
   - Backend-only AI provider keys (FastAPI + provider-independent adapter for Gemini, OpenAI, Claude).
   - Auth + PostgreSQL user preferences; zero silent keystroke collection; encrypted HTTPS transit; minimal retention; user-controlled data deletion; plain-language Privacy panel.
   - **Per-website permission toggle** + **Sensitive sites blocked by default** (banking, financial portals, password/auth inputs).

### Tier 2: Next Release (Fast Follow After MVP Validation)
*All items marked **Planned**.*

1. **Voice-to-Polished-Text**
   - Speak naturally in Hindi, Marathi, Hinglish, or any supported language (critical for Persona 4 older users & mobile/commute workflows) → instant intent-polished text in the target language & context.
2. **Custom Instructions & Personal Phrasebook**
   - Lightweight, opt-in custom rules (e.g., *"Always sign off with Cheers, Kabir"* or *"Never use exclamation marks in Client emails"*) + saved domain terms/names.
3. **Opt-In Style Memory**
   - Explicitly opt-in style learning (e.g., preferred formality level, emoji comfort, punctuation preference) stored only with affirmative consent and clear reset/delete controls.
4. **Rich-Editor Deepening & Mobile Companion Web App**
   - Deeper Notion/Google Docs integration + responsive mobile PWA / share-sheet companion using the exact same backend API and shared TypeScript/design packages.
5. **Quick Bilingual Explanations ("Why did this change?")**
   - Optional 1-line explanation in the user's thinking language (e.g., Hindi note explaining why *"Respected Sir"* was changed to *"Dear Professor"*).

### Tier 3: Future Vision (Scale & Ecosystem)
*All items marked **Planned**.*

1. **Custom Mobile Keyboard (iOS / Android)**
   - System-wide multilingual keyboard reusing the shared backend & prompt layer inside native WhatsApp, Instagram, Gmail, and SMS apps.
2. **Desktop System-Wide Companion (macOS / Windows)**
   - Works inside native Outlook, Apple Mail, Slack Desktop, MS Word, and PDF/desktop apps via OS accessibility/clipboard APIs.
3. **Organization & Campus Packs**
   - University cohorts (career services / international student offices) and team style-guide presets with privacy-first zero-retention SLAs.
4. **Offline / On-Device Lightweight Correction Fallback**
   - Local WebGPU / small on-device model fallback for basic spelling/fix when offline or in ultra-low-connectivity regions.

---

## 3. Success Metrics & Measurement Framework

### Core KPI Targets (Planned Benchmarks for Beta & Post-Launch Validation)

| Metric | Operational Definition | Target Benchmark | How Measured |
| :--- | :--- | :--- | :--- |
| **Time Saved per Rewrite** | `(Baseline Copy-Paste-Prompt Workflow Time) − (In-Field Trigger-to-Insert Time)` | **≥ 35–60 sec saved/message** (End-to-end in-field interaction **≤ 12s**, with backend API p95 **< 1.5s**) | Telemetry timestamps (`trigger_opened` → `action_applied`) compared against timed user-study baselines for ChatGPT tab-switching. |
| **Text-Insertion Success Rate** | `% of "Replace" clicks that accurately update the target editor DOM without cursor loss, duplication, or fallback failure` | **≥ 98%** on `<input>`/`<textarea>`/`contenteditable`; **≥ 95%** across Tier-1 tested sites (Gmail, LinkedIn, WhatsApp Web, Outlook, Slack, X) | Automated Playwright compatibility test suite + anonymized client-side DOM mutation verification check (no text content logged, only boolean DOM length/hash match). |
| **Net Rewrite Acceptance Rate** | `(Replace + Copy + Variant Accept clicks) / Explicit AI Requests` **paired with** `10-second Undo Rate` guardrail | **≥ 70% Net Acceptance** AND **≤ 8% Immediate Undo Rate** | Event counts in extension telemetry (distinguishing explicit `Replace`, `Copy`, `See Alternatives`, and `Undo` within 10s). |
| **Translation & Transformation Quality** | Composite score on our `/tests/multilingual` benchmark & periodic blind audits across 4 dimensions (defined below) | **≥ 4.3 / 5.0** composite quality; **≥ 95% pass rate** on Meaning & Emotion Polarity checks | Automated LLM-as-a-Judge pipeline + bi-weekly blind evaluation by bilingual native reviewers (Hindi/Hinglish, Marathi, Tamil, Spanish, etc.). |
| **User Retention** | `% of activated users (≥1 successful rewrite) returning in Week 1, Week 4, and Week 12` | **D7 ≥ 45%**, **W4 ≥ 30%**, **W12 ≥ 20%** | Cohort retention of anonymized user IDs completing at least 1 explicit action in the period. |
| **Repeat Usage (Habit Depth)** | Median active writing sessions per weekly active user (WAU) and % of WAUs using ≥ 3 days/week | **≥ 5 rewrites/week** per WAU; **≥ 40%** multi-day weekly usage | Session & explicit-trigger counts per active user per week. |
| **User Satisfaction** | In-product 1-tap micro-CSAT ("Did this sound like you?" 👍/👎) + Net Promoter Score (NPS) & Chrome Web Store rating | **≥ 85% 👍**, **NPS ≥ +40**, **CWS Rating ≥ 4.6 / 5.0** | Non-intrusive optional thumbs feedback after 5th use + quarterly user survey + public store rating tracking. |

### Defining "Translation & Transformation Quality" (Measurement Protocol)
Traditional n-gram translation metrics (BLEU, METEOR) fail on **code-mixed Hinglish** and **intent-to-tone transformations** because there are many valid idiomatic phrasings and deliberate register shifts. Therefore, quality is evaluated on **four explicit dimensions**:

1. **Meaning & Intent Preservation (1–5 scale):** Does the output communicate 100% of the user's factual request, deadline, reason, or emotion without hallucinating extra promises or dropping key details?
2. **Pragmatic & Context Accuracy (1–5 scale):** Does the vocabulary, greeting, indirectness, and punctuation match the selected relationship (*Professor* vs. *Client* vs. *Gen Z Friend*)?
3. **Naturalness & Voice Authenticity (1–5 scale):** Does it read like a fluent human speaker rather than stiff textbook translation or cliché AI prose (*"delve," "kindly note," "hope this finds you well"*)?
4. **Emotion & Politeness Polarity Check (Binary Pass/Fail Guardrail):** Crucial invariant—a respectful request must never turn passive-aggressive or demanding, and a firm boundary must never turn rude or overly submissive. Any polarity flip is an automatic test failure.

---

## 4. Assumption Challenges & Phase 2 Decisions

| Decision | Justification & Trade-off |
| :--- | :--- |
| **Pair Acceptance Rate with 10-Second Undo Rate** | High "Replace" clicks alone can hide bad UX if users click Replace and immediately hit Undo. Tracking `Undo <= 10s` exposes silent quality failures without collecting user text. |
| **Ship 3 Intent Mode variants initially + 2 behind 1-click expand** | Displaying 5 full paragraph cards inside a floating popover over WhatsApp or LinkedIn causes viewport overflow and choice paralysis for Persona 4 (Ramesh). Keeping *Natural / Professional / Short* visible first and *Friendly / Confident* 1 click away preserves all 5 variants while keeping mobile & inline layouts clean. |
| **Prioritize Voice-to-Polished-Text in Tier 2 (Next Release), not MVP** | Brief lists voice-to-polished-text as "next release." Confirmed by Persona 4 analysis: browser mic permissions + streaming ASR across 15+ Indian/global languages add heavy scope to MVP; shipping rock-solid text insertion & Hinglish intelligence first maximizes reliability, then voice unlocks massive adoption among low-literacy & older users in Tier 2. |
