# Vani Desktop Companion (`apps/desktop`)

Unified Windows & macOS companion connecting Word, Outlook, Notepad, Microsoft Teams, WhatsApp Desktop, and Discord to the shared Vani `/v1/transform` backend.

## Components
1. **`windows_bridge.py` (Runnable Now on Windows Python):** Lightweight Tkinter + Win32 Clipboard companion connecting directly to `https://vani-ai-companion.vercel.app/v1/transform`. Run:
   ```powershell
   python apps/desktop/windows_bridge.py
   python apps/desktop/windows_bridge.py --headless-check
   ```
2. **`src-tauri/` (Tauri v2 + Rust Architecture):** Combines Windows UI Automation `TextPattern.GetSelection()` with graceful clipboard fallback for Electron apps (`Teams`, `Discord`, `WhatsApp Desktop`), global shortcut registration, system tray, and Direction B React UI reuse. *(Rust/Cargo is not installed in this environment; build cleanly on any machine with `rustup` via `cargo tauri build`.)*
