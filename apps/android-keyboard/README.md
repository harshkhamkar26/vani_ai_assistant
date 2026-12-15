# Vani Android AI Companion & Keyboard (`apps/android-keyboard`)

Kotlin Android Input Method Editor (`VaniInputMethodService`) + inline selection helper (`VaniProcessTextActivity`) connecting directly to Vani's unified `/v1/transform` backend (`client_platform: "android_ime"`).

- **Use Inside WhatsApp Without Leaving (`ACTION_PROCESS_TEXT`):** Select text in WhatsApp, Gmail, or Instagram → tap **Vani Rewrite** directly in the Android selection menu → pick `Polite` / `Softer` / `Hinglish` → tap **Replace in WhatsApp**.
- **Offline Safe Keyboard:** Normal typing continues smoothly when offline.
- **Privacy Safe:** Automatically hides the AI toolbar on `TYPE_TEXT_VARIATION_PASSWORD` fields and transmits only explicit user-triggered text.
- **Automated Cloud APK Build:** `.github/workflows/build-android-apk.yml` compiles a debug `.apk` artifact on GitHub Actions whenever `apps/android-keyboard/**` is pushed. *(Android SDK/Gradle is not installed on the current Windows host.)*
