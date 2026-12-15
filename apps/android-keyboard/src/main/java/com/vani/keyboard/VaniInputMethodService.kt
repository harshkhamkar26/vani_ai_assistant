package com.vani.keyboard

import android.inputmethodservice.InputMethodService
import android.text.InputType
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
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
 * Vani Android InputMethodService (IME)
 * - Remains a practical normal keyboard even when offline.
 * - Automatically disables/hides AI strip inside password/PIN fields.
 * - Never streams keystrokes silently; transforms only on explicit chip tap with preview & Undo.
 */
class VaniInputMethodService : InputMethodService() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val http = OkHttpClient.Builder()
        .callTimeout(12, TimeUnit.SECONDS)
        .build()

    private val apiBaseUrl = "https://vani-ai-companion.vercel.app"
    private var lastReplacedOriginal: String? = null
    private var lastInsertedLength: Int = 0
    private var isSecureField: Boolean = false

    private lateinit var toolbarStrip: LinearLayout
    private lateinit var previewText: TextView
    private lateinit var insertBtn: Button
    private lateinit var undoBtn: Button
    private var pendingSuggestion: String? = null

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        val variation = (info?.inputType ?: 0) and InputType.TYPE_MASK_VARIATION
        isSecureField = variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
            variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
            variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD ||
            variation == InputType.TYPE_NUMBER_VARIATION_PASSWORD

        if (::toolbarStrip.isInitialized) {
            toolbarStrip.visibility = if (isSecureField) View.GONE else View.VISIBLE
        }
    }

    override fun onCreateInputView(): View {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFFFAF6EE.toInt())
            setPadding(16, 12, 16, 12)
        }

        toolbarStrip = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val actions = listOf(
            "Say It Better" to ("say_it_better" to "more_polite"),
            "Professional" to ("intent_mode" to "more_polite"),
            "Casual" to ("say_it_better" to "warmer"),
            "Translate" to ("translate" to "more_polite")
        )
        actions.forEach { (label, cfg) ->
            val btn = Button(this).apply {
                text = label
                setOnClickListener { triggerTransform(cfg.first, cfg.second) }
            }
            toolbarStrip.addView(btn)
        }

        previewText = TextView(this).apply {
            text = "Type normally, then tap an action to polish without leaving WhatsApp or Gmail."
            setTextColor(0xFF1E1915.toInt())
            setPadding(4, 8, 4, 8)
        }

        val actionRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        insertBtn = Button(this).apply {
            text = "Insert"
            isEnabled = false
            setOnClickListener { applyPendingSuggestion() }
        }
        undoBtn = Button(this).apply {
            text = "Undo"
            isEnabled = false
            setOnClickListener { revertLastInsertion() }
        }
        actionRow.addView(insertBtn)
        actionRow.addView(undoBtn)

        // Minimal QWERTY row keys remain interactive even offline
        val qwertyRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("Hello", "Sir ", "Thanks ", "Space", "⌫").forEach { key ->
            val kBtn = Button(this).apply {
                text = key
                setOnClickListener {
                    val ic = currentInputConnection ?: return@setOnClickListener
                    when (key) {
                        "Space" -> ic.commitText(" ", 1)
                        "⌫" -> ic.deleteSurroundingText(1, 0)
                        else -> ic.commitText(key, 1)
                    }
                }
            }
            qwertyRow.addView(kBtn)
        }

        root.addView(toolbarStrip)
        root.addView(previewText)
        root.addView(actionRow)
        root.addView(qwertyRow)
        return root
    }

    private fun triggerTransform(action: String, outcome: String) {
        if (isSecureField) return
        val ic = currentInputConnection ?: return
        val draft = (ic.getTextBeforeCursor(1500, 0)?.toString() ?: "").trim()
        if (draft.isEmpty()) {
            previewText.text = "Type a few words first, then tap Say It Better."
            return
        }
        previewText.text = "Refining your thought…"
        scope.launch {
            val result = withContext(Dispatchers.IO) {
                callTransformApi(draft, action, outcome)
            }
            if (result != null) {
                pendingSuggestion = result
                lastReplacedOriginal = draft
                previewText.text = result
                insertBtn.isEnabled = true
            } else {
                previewText.text = "Offline—normal typing still works anytime."
            }
        }
    }

    private fun applyPendingSuggestion() {
        val suggestion = pendingSuggestion ?: return
        val ic = currentInputConnection ?: return
        val prevLen = lastReplacedOriginal?.length ?: 0
        ic.beginBatchEdit()
        if (prevLen > 0) ic.deleteSurroundingText(prevLen, 0)
        ic.commitText(suggestion, 1)
        ic.endBatchEdit()
        lastInsertedLength = suggestion.length
        insertBtn.isEnabled = false
        undoBtn.isEnabled = true
    }

    private fun revertLastInsertion() {
        val original = lastReplacedOriginal ?: return
        val ic = currentInputConnection ?: return
        ic.beginBatchEdit()
        if (lastInsertedLength > 0) ic.deleteSurroundingText(lastInsertedLength, 0)
        ic.commitText(original, 1)
        ic.endBatchEdit()
        undoBtn.isEnabled = false
    }

    private fun callTransformApi(draft: String, action: String, outcome: String): String? {
        return try {
            val payload = JSONObject().apply {
                put("text", draft)
                put("action", action)
                put("outcome", outcome)
                put("context", "professor")
                put("target_language", "en-IN")
                put("client_platform", "android_ime")
            }.toString()
            val req = Request.Builder()
                .url("$apiBaseUrl/v1/transform")
                .post(payload.toRequestBody("application/json".toMediaType()))
                .build()
            http.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return null
                val json = JSONObject(resp.body?.string() ?: return null)
                json.getJSONObject("primary").getString("text")
            }
        } catch (_: Exception) {
            null
        }
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }
}
