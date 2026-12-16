# Chapter 2: Programming Languages, Libraries, Imports & Tools

## 2.1 Multi-Language Architecture Summary
| Language | Where Used | Why Chosen |
| :--- | :--- | :--- |
| **Python 3.14 (`>=3.11`)** | `apps/api`, `api/index.py`, `benchmarks/`, `tests/` | Async FastAPI orchestration, Pydantic schema validation, NLP heuristic pipeline, and multi-provider LLM adapters |
| **TypeScript 5.8 + TSX** | `apps/web`, `apps/extension`, `packages/*` | Type-safe shared contracts across React UI, Chrome Extension, SDK client, and editor adapters |
| **Kotlin (JVM 17 / Android API 35)** | `apps/android-keyboard` | Native Android `InputMethodService`, `AccessibilityService`, and `ACTION_PROCESS_TEXT` inline rewriting |
| **Swift (SwiftUI / UIKit)** | `apps/ios-keyboard` | iOS `UIInputViewController` custom keyboard extension + App Group settings scaffold |
| **Rust (Tauri v2)** | `apps/desktop/src-tauri` | Windows UI Automation (`UITextPattern`) desktop companion scaffold |
| **HTML5 / CSS3 / SQL** | `apps/web/index.html`, `packages/design-system/`, `postgres_schema.sql` | WCAG AA Direction B theme tokens, Shadow DOM UI isolation, and relational schema |

---

## 2.2 Complete Inventory of Tools, Packages & Key Imports

### Backend (`apps/api/requirements.txt` & `pyproject.toml`)
- **`fastapi` (`FastAPI`, `Depends`, `HTTPException`, `Request`, `CORSMiddleware`, `StreamingResponse`):** Asynchronous REST + SSE streaming endpoints (`/v1/suggest/local`, `/v1/transform`, `/v1/transform/stream`, `/v1/metrics`).
- **`pydantic` (`BaseModel`, `Field`):** Strict schema enforcement across 19 communication contexts, 10 outcomes, 5 generation modes, and error contracts.
- **`httpx` (`AsyncClient`):** Non-blocking HTTP transport for OpenAI, Groq, OpenRouter, HuggingFace Inference Router, Anthropic, and Ollama adapters.
- **`google-genai` (`google.genai`):** Native SDK integration for Google Gemini models (`gemini-2.5-flash`).
- **`argon2-cffi` (`PasswordHasher`) & Python `hmac`/`hashlib`/`sqlite3`:** Secure Argon2id credential hashing, HMAC-SHA256 JWT tokens, and SQLite/PostgreSQL persistence.
- **`pytest` + `TestClient`:** Automated integration and regression suite (`11/11` passing tests).

### Frontend Web App & Browser Extension (`apps/web`, `apps/extension`, `packages/*`)
- **`react` & `react-dom` (`19.x`):** Component UI with hooks (`useState`, `useEffect`, `useMemo`, `useRef`) + Shadow DOM isolation (`attachShadow({ mode: 'open' })`).
- **`vite` & `@vitejs/plugin-react`:** Fast SPA bundler (`apps/web/dist`) with PWA `manifest.webmanifest` and `sw.js`.
- **`tailwindcss` + `autoprefixer` + `@vani/design-system` tokens:** Responsive Direction B Warm Paper & Terracotta palette (`#FAF6EE`, `#B34222`, `#1F5B48`) with `.vani-elder` accessibility scaling.
- **`esbuild` (`apps/extension/build.mjs`):** Bundles Chrome Manifest V3 `background.js`, `content.js`, and `popup.js` cleanly.

### Native Android APK & CI Pipeline (`apps/android-keyboard`, `.github/workflows/`)
- **`android.inputmethodservice.InputMethodService`, `EditorInfo`, `InputConnection`:** Real custom keyboard and atomic text replacement (`beginBatchEdit` / `commitText`).
- **`android.accessibilityservice.AccessibilityService`, `AccessibilityNodeInfo`:** Scoped floating bar strictly inside WhatsApp/Instagram (`ACTION_SET_TEXT` on explicit chip click).
- **`android.util.LruCache`, `android.os.Handler`, `kotlinx.coroutines` (`CoroutineScope`, `Job`), `okhttp3.OkHttpClient`, `org.json.JSONObject`:** Non-blocking cached network dispatch and 280ms debounced typing analysis.
- **GitHub Actions + Gradle `8.10.2` + AGP `8.7.2` + Temurin JDK `17`:** Automated cloud `.apk` builds (`build-android-apk.yml`).
