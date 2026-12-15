# Vani Android AI Keyboard (`apps/android-keyboard`)

Kotlin Android Input Method Editor (`InputMethodService`) connecting directly to Vani's unified `/v1/transform` backend (`client_platform: "android_ime"`).

- **Offline Safe:** Normal typing continues smoothly when offline.
- **Privacy Safe:** Automatically hides the AI toolbar on `TYPE_TEXT_VARIATION_PASSWORD` fields and transmits only explicit chip-triggered drafts.
- **Status:** Kotlin & Manifest source scaffold implemented. APK compilation requires Android SDK / Gradle (not installed on the current host).
