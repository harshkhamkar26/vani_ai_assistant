# Vani iOS Custom Keyboard & Companion App (`apps/ios-keyboard`)

Swift `UIInputViewController` extension + SwiftUI companion preferences app synced via App Group `group.com.vani.companion` and calling Vani's unified `/v1/transform` backend (`client_platform: "ios_keyboard"`).

- **Privacy Rules:** Respects `hasFullAccess` and hides AI actions automatically when `isSecureTextEntry == true`.
- **Status:** Swift source scaffold implemented cleanly. Xcode / `.ipa` compilation requires macOS with Xcode (not present on this Windows environment).
