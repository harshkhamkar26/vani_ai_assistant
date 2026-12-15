# Master Evolution Audit, Architecture & Cross-Platform Roadmap

**Product:** Vani — Universal AI Communication Companion  
**Philosophy:** *"Think naturally. Express freely. Communicate confidently."*  
**Architecture Principle:** **One AI Engine. Every Device. Every Language.** All LLM prompting, language detection rules, emotion calibration, safety filters, quota checks, and user preferences live in `apps/api` and `@vani/shared-types`. Clients remain thin, privacy-safe, and platform-native.

---

## 1. Existing Codebase Audit (Steps 1 & 2)

| Layer | What Already Exists & Works | Identified Weaknesses / Evolution Targets |
| :--- | :--- | :--- |
| **Backend (`apps/api`)** | FastAPI app with `AIProviderAdapter` (Gemini, OpenAI, Anthropic, Mock), Argon2+JWT auth, sliding-window rate limiting, `/v1/transform`, `/v1/preferences`, `/v1/sites`, `/v1/user/data`, `/v1/bridge/webhook/{channel}`. | Emotion spectrum lacked `more_confident`, `more_assertive`, `more_diplomatic`, and `more_empathetic`; `UserPreferences` lacked explicit `tone_preference` style profile + custom shortcut sync; Voice-to-Text polish mode & wider Indian/European deterministic test coverage needed. |
| **Shared Packages (`packages/*`)** | Direction B design tokens (`#FAF6EE`, `#B34222`, `#1F5B48`, `Fraunces` + `Plus Jakarta Sans`), canonical TS contracts, `VaniClient`, `UndoRedoManager`, `StandardInputAdapter`, `RichSiteAdapter`, sensitive host/field guard. | Lacked Discord & Instagram Web adapters and Slate/Lexical `beforeinput`/paste fallback strategies; lacked pure client-side smart suggestion heuristics (`suggestActionForText`). |
| **Web Dashboard (`apps/web`)** | React 19 + Tailwind SPA deployed on Vercel with React Bits UI (`SplitText`, `SpotlightCard`, `Dock`, `ClickSpark`, `ShinyText`), Writing Studio, Two-Way Bridge, Languages, Privacy, Design Lab, Account. | Needed Emotion Control chips (`Diplomatic`, `Confident`, `Assertive`, `Empathetic`), Voice-to-Text Web Speech capture (`Mic → Polished Text`), Personal Style selector, and Smart Context Suggestion banner. |
| **Browser Extension (`apps/extension`)** | Chrome/Edge MV3 React extension in Shadow DOM `<vani-companion-host>`, shortcut `Alt+Shift+Space`, context menus, selection trigger, Replace/Copy/Undo/Redo, Web↔Extension sync. | Needed compact unobtrusive floating action pill on focused fields, progressive `More` menu (`Shorten`, `Expand`, `Simplify`, `Explain`, `Custom`), Voice dictation button, and Discord / Instagram Web support. |
| **Desktop (`apps/desktop`)** | Not yet implemented (`docs/06-architecture.md` planned only). | Needed Tauri v2 + Rust scaffold (UI Automation + safe clipboard fallback + global shortcut + system tray) plus a runnable Python Windows Clipboard/Hotkey companion bridge (`windows_bridge.py`). *(Note: `rustc`/`cargo` are absent on this build machine, so Rust binary compilation is Pending).* |
| **Android IME (`apps/android-keyboard`)** | Not yet implemented. | Needed Kotlin `InputMethodService` scaffold reusing `/v1/transform` with normal QWERTY fallback when offline. *(Note: Gradle/Android SDK absent here—source scaffold implemented, APK build Pending).* |
| **iOS Keyboard (`apps/ios-keyboard`)** | Not yet implemented. | Needed Swift `UIInputViewController` + SwiftUI companion scaffold enforcing `hasFullAccess` & `isSecureTextEntry` privacy rules. *(Note: macOS/Xcode absent here—source scaffold implemented, IPA build Pending).* |

---

## 2. Website & Native App Compatibility Investigation

### Web Rich Editors (Section 4)
1. **WhatsApp Web & Instagram Web (`contenteditable` Lexical / Draft):** Often ignores direct `.textContent = ...` writes; `RichSiteAdapter` preserves selection ranges and dispatches `execCommand('insertText')` followed by synthetic `ClipboardEvent('paste')` / `InputEvent` so React lexical editors update state cleanly without losing Undo.
2. **Discord Web (`discord.com` Slate.js):** Slate relies on `beforeinput` (`insertText`) or clipboard paste events; if `execCommand` is ignored by a browser build, fallback dispatches `ClipboardEvent('paste')` with clean `DataTransfer` or copies to clipboard with non-destructive toast guidance.
3. **Google Docs (`docs.google.com`):** Canvas-rendered `.kix-appview-editor` intentionally isolates DOM text; `GoogleDocsFallbackAdapter` reads selected text safely and returns `mode: "copy_fallback"` rather than corrupting the document.

### Windows Desktop Integration (Section 5)
- **Native / Win32 Apps (Notepad, Word, Outlook):** Expose selection cleanly via Windows **UI Automation (UIA)** `TextPattern.GetSelection()`.
- **Electron / Chromium Desktop Apps (Teams, Discord Desktop, WhatsApp Desktop):** Frequently suppress or partially expose UIA `TextPattern` when accessibility flags are off.
- **Graceful Fallback Strategy:** Attempt UIA read first → if empty/unsupported, temporarily save current user clipboard, trigger `Ctrl+C`, read selection cleanly, show floating preview card, and ONLY on explicit user click (**Replace**) paste `Ctrl+V` and restore original clipboard—never reading password windows or sending automatically.

### Mobile OS Constraints (Sections 6 & 7)
- **Android IME:** Requires `BIND_INPUT_METHOD`, internet permission only on explicit AI chip tap, full offline QWERTY typing when disconnected, and no keystroke buffering into network requests.
- **iOS Custom Keyboard:** Strict Apple sandbox: network access requires explicit `hasFullAccess` (`UIInputViewController.hasFullAccess`); password/numeric secure fields (`UITextInputTraits.isSecureTextEntry`) must hide/disable all AI chips automatically; shared App Group `UserDefaults` syncs language & tone settings from the SwiftUI companion app.

---

## 3. Unified Cross-Platform Contract

All 6 surfaces (`chrome_extension`, `edge_extension`, `web_dashboard`, `windows_desktop`, `macos_desktop`, `android_ime`, `ios_keyboard`) call the exact same FastAPI endpoint:

`POST /v1/transform` → returns normalized `{ request_id, detected_language, target_language, context, primary, alternatives[], explanation, provider, model, latency_ms }`

User preferences synced via `/v1/preferences`:
- `thinking_language`, `default_output_language`, `additional_languages`, `regional_variety`, `preserve_mixed_language`
- `tone_preference` (`balanced` | `concise` | `conversational` | `professional` | `simple`)
- `preferred_shortcut` (e.g. `Alt+Shift+Space`), `theme`, `style_opt_in`, `style_notes`, `context_rules`
