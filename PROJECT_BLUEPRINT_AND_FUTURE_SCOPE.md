# Vani AI Communication Companion — Combined Blueprint, Architecture & Future Scope

> **Product Thesis:** *"Know the right words, at the right moment — in your own thoughts, your own language, right inside your keyboard."*

---

## 1. Problem & Industry Insight

Multilingual speakers (across India and globally) suffer from a **dual communication tax**:
1. **Cognitive Translation Friction:** You think fluently in Hindi, Hinglish, Marathi, Gujarati, Tamil, etc., but freeze or sound unintentionally abrupt when writing under social/work pressure to a Professor, Client, Manager, or Recruiter.
2. **The App-Switching Tax:** Standalone chatbots (ChatGPT, Gemini web) force a 5-step detour (`leave WhatsApp/Gmail → open AI tab → explain who you are texting → copy → paste back`), breaking real-time conversational flow.

**Vani's Solution:** An **in-keyboard, relationship-aware AI communication system** powered by a two-tier engine:
- **Tier 1 (`< 2ms` Local NLP):** Zero-network script/code-mix detector (20+ languages), context recommender, shorthand cleanup, and **Pre-Send Tone & Friction Radar**.
- **Tier 2 (`SSE + Complexity Model Router`):** LRU/TTL cache + complexity-aware routing across Gemini / Groq / OpenAI / Anthropic / Offline SOV→SVO Linguistic Engine + **Semantic Preservation Guardrail** (verifying dates, times, numbers, and amounts are never dropped).

---

## 2. Synthesis of Both Reference Videos into Vani

| Reference Source | Key UX / Product Patterns Adopted | How Implemented in Vani (`apps/web` + `apps/api`) |
| :--- | :--- | :--- |
| **Video 1 (3D Companion Onboarding & Card-Deck Auth)** | Tactile 3D-feel character mascot, segmented top story progress bars, warm ceramic/cream canvas, and shared transition into a fanned persona-card Sign In screen | `VaniCompanionOrb.tsx` (animated ceramic/terracotta mascot with voice rings) + `OnboardingAuthExperience.tsx` (3-step segmented onboarding story + 5-card fanned persona deck wired to `/v1/auth/register` and `/v1/auth/login`) |
| **Video 2 (Whisper-Style Product Landing & Discreet Live Assistant)** | Cosmic dark hero with orbiting live suggestion toasts, split problem cards + anxiety marquee, 3-step discreet workflow + Dynamic Island, **Persona & Performance Perks + Intensity Slider**, **Voice/Thread Summarizer**, color-coded Situation Cards, Shipped vs Future Roadmap, FAQ Accordion | `ProductShowcaseView.tsx` + upgraded `LiveDemoPhoneApp.tsx` (Dynamic Island pill, clickable orbiting cards that launch real scenarios into the keyboard, interactive Perks + Intensity synced to `/v1/transform`, and `POST /v1/summarize` thread summarizer) |

---

## 3. Well-Organized Monorepo Map (Full Disclosure)

```text
ai_assistant/
├── api/index.py                          # Vercel Serverless Python ASGI entry point
├── vercel.json                           # Vercel build & /v1/* rewrite rules
├── packages/
│   ├── shared-types/index.ts             # Canonical TypeScript contracts (19 contexts, 10 outcomes, 5 modes, LocalSuggest, Summarize)
│   ├── sdk-client/index.ts               # AbortController cancellation, LRU cache, SSE stream reader, summarize()
│   ├── design-system/                    # Direction B WCAG AA CSS tokens, components, Tailwind theme
│   └── editor-adapters/                  # Smart hint rules, privacy field/site guards, DOM caret adapters
├── apps/
│   ├── api/app/
│   │   ├── main.py                       # FastAPI endpoints: /v1/health, /v1/suggest/local, /v1/summarize, /v1/transform, /v1/transform/stream, /v1/bridge/*, /v1/auth/*, /v1/preferences, /v1/sites
│   │   ├── engine/local_nlp.py           # <2ms script detector, Tone & Friction Radar (clarity_score + friction_warning), thread summarizer
│   │   ├── engine/linguistic.py          # SOV->SVO Hinglish-to-English grammatical clause rewriter
│   │   ├── engine/guardrails.py          # Numeric/date/entity semantic preservation verifier
│   │   ├── engine/router.py & cache.py   # Complexity tier routing + normalized LRU/TTL cache
│   │   └── providers/                    # Gemini, OpenAI/Groq/OpenRouter/HF, Anthropic, Offline Mock adapters
│   ├── web/src/
│   │   ├── App.tsx                       # Unified SPA (Experience Overview, Live Demo, Studio, WhatsApp, Bridge, Languages, Privacy, Design, 3D Sign In)
│   │   └── components/
│   │       ├── ProductShowcaseView.tsx   # Video 1 + 2 combined hero, problem, 3-step flow, Perks, Summarizer, Situations, Roadmap, FAQ
│   │       ├── OnboardingAuthExperience.tsx # Video 1 segmented onboarding + fanned persona card auth
│   │       ├── VaniCompanionOrb.tsx      # Tactile 3D-feel Vani Companion mascot
│   │       ├── LiveDemoPhoneApp.tsx      # Interactive phone + Dynamic Island + Tone Radar + QWERTY AI keyboard
│   │       ├── MobileWhatsAppCompanion.tsx
│   │       ├── SocialBridgeView.tsx
│   │       └── DesignSystemReactView.tsx
│   ├── extension/                        # Chrome MV3 Shadow DOM extension (Alt+Shift+Space, 350ms debounced hints)
│   ├── android-keyboard/                 # Kotlin QWERTY IME (VaniInputMethodService.kt) + ACTION_PROCESS_TEXT + CI APK build
│   ├── desktop/                          # Runnable Windows clipboard bridge + Tauri v2 UIA scaffold
│   └── ios-keyboard/                     # SwiftUI companion & KeyboardViewController.swift scaffold
└── tests/ & benchmarks/                  # Pytest suite, 18-case multilingual eval, p50/p95/p99 latency harness
```

---

## 4. Honest State Disclosure (Verified vs Scaffolded)

- **Fully Implemented & Verified Locally (`npm run test:all`):**
  - FastAPI backend (`apps/api`) with `/v1/suggest/local`, `/v1/summarize`, `/v1/transform`, `/v1/transform/stream`, `/v1/bridge/webhook/{channel}`, `/v1/auth/*`, `/v1/preferences`, `/v1/sites`, `/v1/user/data`.
  - React + Tailwind + Lucide SPA (`apps/web`) combining Product Showcase, 3D Onboarding/Auth, Live Phone Keyboard Demo, Writing Studio, Phone/WhatsApp Tester, Two-Way Bridge, Language/Voice Profile, Privacy Controls, and Design Lab.
  - Chrome MV3 Extension (`apps/extension/dist`) compiled via `esbuild` + TypeScript.
  - Multilingual evaluation harness (`tests/multilingual/run_multilingual_eval.py`).
- **Platform / Environment Constraints Disclosed:**
  - Live Vercel API uses `mock` (`vani-linguistic-v2`) until a provider key (`GEMINI_API_KEY`, `GROQ_API_KEY`, etc.) is configured in Vercel Environment Variables.
  - Android APK (`.github/workflows/build-android-apk.yml`), Tauri desktop, and Swift iOS binaries require Android SDK / Rust / Xcode toolchains not installed on this local Windows machine; Android compilation runs in GitHub Actions.

---

## 5. Industry-Leading Future Scope (What We Can Build Next)

1. **On-Device WebGPU & NNAPI Small Language Models (True Zero-Network AI):**
   - Run quantized 1B–3B multilingual models (e.g., Gemma / Llama / Qwen edge variants) directly inside Chrome WebGPU and Android NNAPI for sub-80ms private rewriting even in airplane mode or zero-data environments.
2. **Contact Relationship Memory Graph (Zero-Prompt Auto-Context):**
   - Instead of manually tapping `Professor` vs `Client` vs `Best Friend`, maintain an opt-in encrypted local mapping of recipient handles/apps → preferred formality, script (`en-IN` vs `hi-Latn`), and sign-off style.
3. **Real-Time Voice Call & Meeting Whisper Overlay (Audio-to-Prompt):**
   - Extend the `Listening` + `Summarize` pipeline to live WebRTC / Google Meet / Zoom / phone call audio streams—surfacing discreet, 1-glance diplomatic talking points or phrasing corrections during interviews and client negotiations.
4. **Proactive Cross-Cultural Pragmatics Coach ("Why This Changed"):**
   - Micro-learning pills inside the undo/variant tray explaining *why* a phrase was softened (e.g., *"Replaced imperative 'jaldi bhej do' with modal request to match client register"*), helping users naturally level up their written fluency over time.
5. **Bidirectional Team & Enterprise Style Governance:**
   - Custom team glossaries, brand voice rules, PII redaction before cloud calls, and zero-retention VPC deployment for customer-support and sales teams.
