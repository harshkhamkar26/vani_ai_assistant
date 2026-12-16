# Vani — Ultra-Fast Multilingual, Context-Aware AI Communication Keyboard

> *"Your thoughts. Your language. Your voice."* — **AI that lives where you communicate.**

Vani is a cross-platform AI communication companion and keyboard system designed so people never have to leave WhatsApp, Gmail, LinkedIn, Instagram, or college/work apps just to explain their thought to a separate chatbot.

---

## Core Capabilities

- **Instant Two-Tier Intelligence:** Local `< 2ms` on-device language/context detection + LRU/TTL caching + SSE `/v1/transform/stream` + complexity-aware `ModelRouter`.
- **19 Relationship Contexts + 10 Tone/Emotion Controls:** Adapt any thought across *Professor, University, Manager, Employer, Interviewer, Recruiter, Client, Customer, Colleague, Best Friend, Friend, Family, Parent, Formal Application, Social Media, Support, General* with outcomes like *Polite, Softer, Warmer, Firmer, Confident, Assertive, Diplomatic, Empathetic, Shorter, Simpler*.
- **Generational & Accessibility Modes:** *Standard*, *Gen Z*, *Professional*, *Simple*, and *Elder Friendly* (larger touch targets & readable scale).
- **20+ Languages & Natural Code-Switching:** Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Bengali, Punjabi, Kannada, Malayalam, Urdu, English (IN/US/UK), French, Spanish, German, Portuguese, Arabic, Japanese, Korean, Chinese.
- **Voice Assistant:** Continuous multi-language Chrome/Edge mic dictation (`hi-IN`, `en-IN`, `mr-IN`, `gu-IN`) + **Voice Polish** + **Listen (TTS)**.
- **Multi-Surface Architecture:**
  - `apps/api`: FastAPI shared AI engine, model router, semantic guardrails, cache, SSE streaming, Auth & Postgres/SQLite storage.
  - `apps/web`: React + TypeScript + Tailwind Studio, Two-Way Bridge & PWA Phone/WhatsApp Floating Mode (`https://vani-ai-companion.vercel.app/?mode=whatsapp`).
  - `apps/extension`: Chrome/Edge MV3 Shadow DOM extension (`Alt+Shift+Space`, 350ms debounced typing hints).
  - `apps/android-keyboard`: Kotlin 4-row QWERTY IME (`VaniInputMethodService.kt`) + WhatsApp text-selection menu helper (`VaniProcessTextActivity.kt`) + CI APK build workflow.
  - `apps/desktop` & `apps/ios-keyboard`: Runnable Python Windows clipboard bridge (`windows_bridge.py`), Tauri v2 UIA scaffold, and Swift iOS Keyboard scaffold.

---

## Setup & Verification

### 1. Run Backend & Web Locally
```powershell
# Install web & extension workspaces once
npm install --prefix apps/web
npm install --prefix apps/extension

# Optional: configure a neural AI provider key in apps/api/.env
# (GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY, or HF_TOKEN)
npm run dev:api    # FastAPI on http://127.0.0.1:8000
npm run dev:web    # Vite React SPA on http://localhost:5173
```

### 2. Run Chrome / Edge Extension
```powershell
npm run build:extension
```
Load `apps/extension/dist` unpacked via `chrome://extensions` (Developer Mode enabled).

### 3. Build Android APK (via GitHub Actions or Android Studio)
Push changes under `apps/android-keyboard/**` to trigger `.github/workflows/build-android-apk.yml` and download `vani-android-companion-debug-apk` from **GitHub Actions → Artifacts**, or open `apps/android-keyboard` in Android Studio.

### 4. Run Full Tests & Latency Benchmarks
```powershell
npm run test:all
python benchmarks/run_benchmarks.py
```

---

## Key Documentation
- [PROJECT_AUDIT_AND_EVOLUTION_PLAN.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/PROJECT_AUDIT_AND_EVOLUTION_PLAN.md)
- [ARCHITECTURE.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/ARCHITECTURE.md)
- [PERFORMANCE_REPORT.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/PERFORMANCE_REPORT.md)
- [MULTILINGUAL_EVALUATION.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/MULTILINGUAL_EVALUATION.md)
- [IMPLEMENTATION_STATUS.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/IMPLEMENTATION_STATUS.md)
- [PRIVACY_AND_SECURITY.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/PRIVACY_AND_SECURITY.md)
