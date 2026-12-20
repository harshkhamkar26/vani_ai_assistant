# Vani — Context-Aware, Multilingual AI Communication Assistant

Vani is a cross-platform AI communication companion designed to help people rewrite and adapt messages in the context where they are writing. The project combines a shared AI backend with web, browser-extension, Android-keyboard, Windows-companion, and iOS-keyboard workspaces.

**Web companion:** https://vani-ai-companion.vercel.app/  
**Repository:** https://github.com/harshkhamkar26/vani_ai_assistant

## Product direction

The core product idea is to make contextual writing assistance available close to the user's typing surface, rather than requiring a separate chatbot workflow.

## Implemented and documented capabilities

- **Shared FastAPI backend:** local suggestion endpoint, transformation routes, model routing, caching, semantic-preservation guardrails, and server-sent-event streaming.
- **Communication context and tone controls:** the project defines 19 contexts and 10 tone/outcome controls, including professor, university, manager, recruiter, client, colleague, family, social media, polite, confident, empathetic, diplomatic, shorter, and simpler.
- **Multilingual processing:** the repository documents 20-language metadata and script/code-mix detection. Full semantic generation quality depends on the configured language-model provider; offline fallback behaviour is documented in the evaluation report.
- **Web Studio and phone companion:** React-based web experience, voice input/text-to-speech workflows, accessibility modes, and an installable PWA.
- **Browser extension:** Chrome/Edge Manifest V3 extension with Shadow DOM isolation, debounced typing hints, and site adapters.
- **Android keyboard:** Kotlin input-method implementation and text-selection integration, with an Android build workflow.
- **Desktop and iOS workspaces:** Windows clipboard bridge and Tauri/iOS keyboard scaffolds, with platform-specific build requirements documented.

## Architecture

```text
Web / Browser Extension / Android Keyboard / Desktop & iOS Workspaces
                              |
                       Shared Contracts
                              |
                         FastAPI API
                              |
         Local Suggestions — Cache — Model Router — Guardrails
                              |
                 Configured LLM Provider / Offline Fallback
                              |
                    Streaming Transformation API
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the detailed system design.

## Important deployment limitation

The implementation-status document records that the public Vercel deployment was using the mock provider fallback when the status was last checked because no live LLM provider key was configured. Full cloud-model generation therefore requires configuring an approved provider key in the deployment environment. Never commit API keys to the repository.

## Setup

Requirements depend on the workspace. For the web and browser-extension workspaces:

```powershell
npm install --prefix apps/web
npm install --prefix apps/extension
```

Configure the backend environment in apps/api/.env using an approved provider key if live model generation is required.

Start the API and web application using the repository scripts:

```powershell
npm run dev:api
npm run dev:web
```

Build the browser extension:

```powershell
npm run build:extension
```

For Android, open apps/android-keyboard in Android Studio or use the repository's GitHub Actions workflow to build the debug APK. Manual installation and device testing are still required to validate the keyboard experience on target devices.

## Verification and research notes

The repository contains separate reports for implementation status, performance, multilingual evaluation, and architecture:

- [Implementation status](IMPLEMENTATION_STATUS.md) — component-by-component status and pending platform work.
- [Performance report](PERFORMANCE_REPORT.md) — local benchmark methodology and measured in-process latency. These numbers are not internet round-trip or live cloud-LLM latency.
- [Multilingual evaluation](MULTILINGUAL_EVALUATION.md) — test coverage, offline fallback behaviour, and language-quality limitations.
- [Architecture](ARCHITECTURE.md) — backend, clients, security boundaries, and platform constraints.

The latest status document records 10/10 backend tests and 18/18 multilingual structural/evaluation cases for its documented verification run. Re-run the tests after code changes before treating those results as current.

## Current limitations

- Language/script detection is not the same as fluent semantic translation. Open-ended multilingual generation depends on the active model provider.
- Live provider latency varies with network, region, provider, model, and configuration.
- Browser speech recognition has browser-specific support requirements.
- Android keyboard behaviour requires device/emulator QA.
- iOS keyboard compilation and signing require macOS and Xcode.
- Desktop Tauri packaging depends on the Rust toolchain and platform testing.

## Privacy and security principles

- Keep API keys and database credentials out of source control.
- Preserve the user's original text unless the user explicitly applies a transformation.
- Respect secure-field and platform keyboard restrictions.
- Avoid logging raw user message content in telemetry.
- Treat generated text as a suggestion for user review, not an automatically authoritative result.

## Maintainer

**Harsh Khamkar**  
[GitHub profile](https://github.com/harshkhamkar26) · [Portfolio](https://portfolio-tau-ebon-86.vercel.app/#depot)
