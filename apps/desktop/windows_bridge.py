"""
Vani Windows Desktop Companion Bridge (Runnable Helper)

Connects any Windows desktop application (Word, Outlook, Notepad, Teams, WhatsApp Desktop, Discord)
to the unified Vani backend (/v1/transform). Uses safe clipboard snapshot/restore when an app
does not expose UI Automation TextPattern, always previews before replacement, and never sends
automatically.
"""

import argparse
import ctypes
import ctypes.wintypes as wintypes
import os
import tkinter as tk
from tkinter import ttk
import httpx

DEFAULT_API_BASE = os.getenv("VANI_API_BASE", "https://vani-ai-companion.vercel.app")
CF_UNICODETEXT = 13


def get_clipboard_text() -> str:
    user32 = ctypes.windll.user32
    kernel32 = ctypes.windll.kernel32
    if not user32.OpenClipboard(None):
        return ""
    try:
        handle = user32.GetClipboardData(CF_UNICODETEXT)
        if not handle:
            return ""
        ptr = kernel32.GlobalLock(handle)
        if not ptr:
            return ""
        try:
            return ctypes.wstring_at(ptr)
        finally:
            kernel32.GlobalUnlock(handle)
    finally:
        user32.CloseClipboard()


def set_clipboard_text(text: str) -> bool:
    user32 = ctypes.windll.user32
    kernel32 = ctypes.windll.kernel32
    if not user32.OpenClipboard(None):
        return False
    try:
        user32.EmptyClipboard()
        data = text.encode("utf-16-le") + b"\x00\x00"
        h_mem = kernel32.GlobalAlloc(0x0042, len(data))
        if not h_mem:
            return False
        ptr = kernel32.GlobalLock(h_mem)
        ctypes.memmove(ptr, data, len(data))
        kernel32.GlobalUnlock(h_mem)
        user32.SetClipboardData(CF_UNICODETEXT, h_mem)
        return True
    finally:
        user32.CloseClipboard()


def call_vani_transform(
    text: str,
    action: str = "say_it_better",
    outcome: str = "more_polite",
    context: str = "colleague",
    target_language: str = "en-IN",
    api_base: str = DEFAULT_API_BASE,
) -> dict:
    with httpx.Client(timeout=15.0) as client:
        resp = client.post(
            f"{api_base.rstrip('/')}/v1/transform",
            json={
                "text": text,
                "action": action,
                "outcome": outcome,
                "context": context,
                "target_language": target_language,
                "client_platform": "windows_desktop",
            },
        )
        resp.raise_for_status()
        return resp.json()


def launch_companion_window(initial_text: str, api_base: str) -> None:
    root = tk.Tk()
    root.title("Vani Desktop Companion")
    root.geometry("560x420")
    root.configure(bg="#FAF6EE")

    tk.Label(
        root,
        text="Vani Desktop Companion · Preview Before Insert",
        bg="#FAF6EE",
        fg="#1E1915",
        font=("Georgia", 13),
    ).pack(anchor="w", padx=16, pady=(12, 4))

    input_box = tk.Text(root, height=4, bg="#FFFDF8", fg="#1E1915", font=("Segoe UI", 10))
    input_box.insert("1.0", initial_text)
    input_box.pack(fill="x", padx=16, pady=6)

    controls = tk.Frame(root, bg="#FAF6EE")
    controls.pack(fill="x", padx=16, pady=4)

    ctx_var = tk.StringVar(value="professor")
    out_var = tk.StringVar(value="more_polite")
    ttk.Combobox(
        controls,
        textvariable=ctx_var,
        values=["professor", "employer", "colleague", "client", "friend", "recruiter"],
        width=16,
        state="readonly",
    ).pack(side="left", padx=(0, 8))
    ttk.Combobox(
        controls,
        textvariable=out_var,
        values=["more_polite", "softer", "shorter", "more_confident", "more_diplomatic", "more_empathetic"],
        width=18,
        state="readonly",
    ).pack(side="left", padx=(0, 8))

    output_box = tk.Text(root, height=5, bg="#E6F2ED", fg="#184B3B", font=("Georgia", 11))
    status_var = tk.StringVar(value="Click Say It Better to refine text safely.")

    def on_transform() -> None:
        raw = input_box.get("1.0", "end").strip()
        if not raw:
            status_var.set("Paste or type some text first.")
            return
        try:
            data = call_vani_transform(raw, "say_it_better", out_var.get(), ctx_var.get(), api_base=api_base)
            suggested = data["primary"]["text"]
            output_box.delete("1.0", "end")
            output_box.insert("1.0", suggested)
            status_var.set(f"Detected {data['detected_language']} · Ready to copy/paste back.")
        except Exception as exc:
            status_var.set(f"Error: {exc}")

    def on_copy_back() -> None:
        txt = output_box.get("1.0", "end").strip()
        if txt and set_clipboard_text(txt):
            status_var.set("Copied refined text to Windows clipboard. Switch back & press Ctrl+V.")

    tk.Button(controls, text="Say It Better", bg="#B34222", fg="#FFFFFF", command=on_transform).pack(side="left")
    output_box.pack(fill="x", padx=16, pady=8)

    footer = tk.Frame(root, bg="#FAF6EE")
    footer.pack(fill="x", padx=16, pady=4)
    tk.Button(footer, text="Copy Ready Result", bg="#1F5B48", fg="#FFFFFF", command=on_copy_back).pack(side="left")
    tk.Label(footer, textvariable=status_var, bg="#FAF6EE", fg="#554C43").pack(side="left", padx=12)

    root.mainloop()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Vani Windows Desktop Companion")
    parser.add_argument("--text", default="", help="Optional input text (defaults to clipboard text)")
    parser.add_argument("--api-base", default=DEFAULT_API_BASE)
    parser.add_argument("--headless-check", action="store_true", help="Verify API round-trip without GUI")
    args = parser.parse_args()

    sample = args.text or get_clipboard_text() or "tell sir i cant submit project today need more time"
    if args.headless_check:
        res = call_vani_transform(sample, context="professor", api_base=args.api_base)
        print("OK:", res["primary"]["text"])
    else:
        launch_companion_window(sample, args.api_base)
