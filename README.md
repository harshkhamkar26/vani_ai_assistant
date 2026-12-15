# Vani — Multilingual AI Communication Companion

> *"Think in your language. Express yourself in any language."*

In-place multilingual writing companion that works inside the text fields where people already write—supporting Hindi, Hinglish (code-mixed), Marathi, regional Indian languages, and global languages with relationship-aware contexts (*Professor, Client, Recruiter, Friend, Employer,* and more) and zero prompt engineering.

## Repository Structure

- `apps/api` — Python + FastAPI backend with provider-independent `AIProviderAdapter` (`Gemini`, `OpenAI`, `Anthropic`, `Mock`), Argon2 + JWT auth, rate limiting, and PostgreSQL schema (`apps/api/app/db/postgres_schema.sql`).
- `apps/web` — React + TypeScript + Tailwind Studio & Privacy Dashboard (deployable to Vercel alongside `api/index.py`).
- `apps/extension` — Chrome Manifest V3 extension with Shadow DOM isolation, keyboard shortcut (`Alt+Shift+Space`), context menus, and per-site privacy controls.
- `packages/design-system` — Direction B ("Premium Creative Companion") WCAG-AA tokens & Shadow DOM compatible CSS/TS components.
- `packages/shared-types`, `packages/sdk-client`, `packages/editor-adapters` — Reusable client packages for web, extension, and future mobile/desktop clients.
- `prototypes/` — Phase 3 clickable HTML exploration prototypes (`A`, `B`, `C`).
- `docs/` — Phase 1–5 research, personas, moodboard, design system, architecture, and compatibility matrix.
- `tests/multilingual/` — Multilingual & code-mixing benchmark suite (`10/10` structural cases).

## Quick Start (Local)

1. **Backend (FastAPI):**
   ```powershell
   Copy-Item apps/api/.env.example apps/api/.env
   # Optional: set AI_PROVIDER=gemini and GEMINI_API_KEY=... (defaults to mock for offline dev)
   npm run dev:api
   ```
2. **Web Studio Dashboard (React + Vite):**
   ```powershell
   npm install --prefix apps/web
   npm run dev:web
   ```
   Open `http://localhost:5173` (`/v1/*` proxies automatically to `http://127.0.0.1:8000`).
3. **Chrome MV3 Extension:**
   ```powershell
   npm install --prefix apps/extension
   npm run build:extension
   ```
   Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** → select `apps/extension/dist`.

## Run All Checks

```powershell
npm run test:all
```
