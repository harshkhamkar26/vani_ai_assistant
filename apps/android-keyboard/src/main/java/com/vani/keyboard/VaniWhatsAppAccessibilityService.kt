package com.vani.keyboard

import android.accessibilityservice.AccessibilityService
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.graphics.PixelFormat
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Shows a compact Vani floating bar ONLY when WhatsApp or Instagram is active in the foreground.
 * Never logs or streams keystrokes in background; reads the active compose box ONLY when user
 * taps an explicit tone button, previews the rewrite, and replaces via ACTION_SET_TEXT on confirmation.
 */
class VaniWhatsAppAccessibilityService : AccessibilityService() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val http = OkHttpClient.Builder().callTimeout(10, TimeUnit.SECONDS).build()
    private val apiBaseUrl = "https://vani-ai-companion.vercel.app"

    private var windowManager: WindowManager? = null
    private var overlayRoot: LinearLayout? = null
    private var previewView: TextView? = null
    private var replaceBtn: Button? = null
    private var activeJob: Job? = null
    private var latestSuggestion: String? = null
    private var currentPkg: String = ""

    private val supportedPkgs = setOf("com.whatsapp", "com.whatsapp.w4b", "com.instagram.android")

    override fun onServiceConnected() {
        super.onServiceConnected()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val pkg = event?.packageName?.toString() ?: return
        if (pkg == packageName) return // Keep overlay visible while interacting with itself
        currentPkg = pkg
        if (pkg in supportedPkgs) {
            ensureOverlayShown()
        } else {
            hideOverlay()
        }
    }

    override fun onInterrupt() {
        hideOverlay()
    }

    private fun ensureOverlayShown() {
        if (overlayRoot != null) return
        if (!Settings.canDrawOverlays(this)) return

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xF5FAF6EE.toInt())
            setPadding(18, 12, 18, 12)
        }

        val bar = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf(
            "Polite" to ("more_polite" to "en-IN"),
            "Softer" to ("softer" to "en-IN"),
            "Hinglish" to ("more_polite" to "hi-Latn"),
            "Confident" to ("more_confident" to "en-IN")
        ).forEach { (label, cfg) ->
            bar.addView(Button(this).apply {
                text = label
                textSize = 11f
                setOnClickListener { triggerFromFocusedWhatsAppBox(cfg.first, cfg.second) }
            })
        }

        val hideBtn = Button(this).apply {
            text = "✕"
            textSize = 11f
            setOnClickListener { hideOverlay() }
        }
        bar.addView(hideBtn)

        previewView = TextView(this).apply {
            text = "Vani ready inside WhatsApp—type in chat, then tap a tone."
            textSize = 12f
            setTextColor(0xFF184B3B.toInt())
            setPadding(4, 6, 4, 6)
        }

        replaceBtn = Button(this).apply {
            text = "Replace in Chat"
            isEnabled = false
            setOnClickListener { replaceInWhatsAppComposeBox() }
        }

        container.addView(bar)
        container.addView(previewView)
        container.addView(replaceBtn)

        val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            y = 140
        }

        overlayRoot = container
        runCatching { windowManager?.addView(container, params) }
    }

    private fun hideOverlay() {
        overlayRoot?.let { view ->
            runCatching { windowManager?.removeView(view) }
        }
        overlayRoot = null
    }

    private fun findComposeNode(): AccessibilityNodeInfo? {
        val root = rootInActiveWindow ?: return null
        val focused = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
        if (focused != null && focused.isEditable && !focused.isPassword) {
            return focused
        }
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        while (queue.isNotEmpty()) {
            val node = queue.removeFirst()
            if (node.isEditable && !node.isPassword) return node
            for (i in 0 until node.childCount) {
                node.getChild(i)?.let { queue.add(it) }
            }
        }
        return null
    }

    private fun triggerFromFocusedWhatsAppBox(outcome: String, targetLang: String) {
        val composeNode = findComposeNode()
        val raw = composeNode?.text?.toString()?.trim().orEmpty()
        if (raw.isEmpty() || raw == "Message") {
            previewView?.text = "Type a few words in WhatsApp first, then tap Polite / Softer."
            return
        }

        activeJob?.cancel()
        replaceBtn?.isEnabled = false
        previewView?.text = "Refining…"

        activeJob = scope.launch {
            val rewritten = withContext(Dispatchers.IO) {
                runCatching {
                    val payload = JSONObject().apply {
                        put("text", raw)
                        put("action", "say_it_better")
                        put("outcome", outcome)
                        put("context", "friend")
                        put("target_language", targetLang)
                        put("client_platform", "android_ime")
                    }.toString()
                    val req = Request.Builder()
                        .url("$apiBaseUrl/v1/transform")
                        .post(payload.toRequestBody("application/json".toMediaType()))
                        .build()
                    http.newCall(req).execute().use { resp ->
                        if (!resp.isSuccessful) error("HTTP ${resp.code}")
                        val parsed = JSONObject(resp.body?.string().orEmpty())
                        parsed.getJSONObject("primary").getString("text")
                    }
                }.getOrNull()
            }
            if (rewritten != null) {
                latestSuggestion = rewritten
                previewView?.text = rewritten
                replaceBtn?.isEnabled = true
            } else {
                previewView?.text = "Offline or timeout—your WhatsApp draft is untouched."
            }
        }
    }

    private fun replaceInWhatsAppComposeBox() {
        val text = latestSuggestion ?: return
        val composeNode = findComposeNode()
        if (composeNode != null) {
            val args = Bundle().apply {
                putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
            }
            val ok = composeNode.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
            if (ok) {
                previewView?.text = "Replaced in WhatsApp chat! Tap Send when ready."
                replaceBtn?.isEnabled = false
                return
            }
        }
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("Vani WhatsApp Rewrite", text))
        previewView?.text = "Copied! Long-press the WhatsApp box and tap Paste."
    }

    override fun onDestroy() {
        activeJob?.cancel()
        scope.cancel()
        hideOverlay()
        super.onDestroy()
    }
}
