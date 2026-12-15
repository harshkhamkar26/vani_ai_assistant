#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use tauri::Manager;

#[derive(Debug, Deserialize, Serialize)]
pub struct DesktopTransformRequest {
    pub text: String,
    pub action: String,
    pub outcome: String,
    pub context: String,
    pub target_language: String,
    pub api_base: String,
    pub auth_token: Option<String>,
}

/// Reads active selection cleanly via Windows UI Automation where supported,
/// falling back gracefully to clipboard snapshot/restore for Electron apps
/// (Microsoft Teams, Discord Desktop, WhatsApp Desktop).
#[tauri::command]
async fn read_active_selection(clipboard_fallback: String) -> Result<String, String> {
    #[cfg(target_os = "windows")]
    {
        if let Ok(auto) = uiautomation::UIAutomation::new() {
            if let Ok(focused) = auto.get_focused_element() {
                if let Ok(pattern) = focused.get_pattern::<uiautomation::patterns::UITextPattern>() {
                    if let Ok(ranges) = pattern.get_selection() {
                        if let Some(first) = ranges.first() {
                            if let Ok(selected) = first.get_text(-1) {
                                if !selected.trim().is_empty() {
                                    return Ok(selected);
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    Ok(clipboard_fallback)
}

/// Calls the shared Vani FastAPI backend (/v1/transform). No AI keys live in desktop binary.
#[tauri::command]
async fn run_vani_transform(req: DesktopTransformRequest) -> Result<serde_json::Value, String> {
    let url = format!("{}/v1/transform", req.api_base.trim_end_matches('/'));
    let client = reqwest::Client::new();
    let mut builder = client.post(url).json(&serde_json::json!({
        "text": req.text,
        "action": req.action,
        "outcome": req.outcome,
        "context": req.context,
        "target_language": req.target_language,
        "client_platform": if cfg!(target_os = "macos") { "macos_desktop" } else { "windows_desktop" }
    }));
    if let Some(token) = req.auth_token {
        builder = builder.bearer_auth(token);
    }
    let resp = builder.send().await.map_err(|e| e.to_string())?;
    let val: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    Ok(val)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .invoke_handler(tauri::generate_handler![read_active_selection, run_vani_transform])
        .setup(|app| {
            let _ = app.get_webview_window("main");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Vani desktop companion");
}
