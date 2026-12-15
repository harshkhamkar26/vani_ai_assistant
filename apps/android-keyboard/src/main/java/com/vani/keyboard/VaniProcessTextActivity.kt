package com.vani.keyboard

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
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
 * VaniProcessTextActivity
 * Appears inside the native Android text-selection menu inside WhatsApp, Instagram, and Gmail.
 * Selecting text in WhatsApp -> "Vani Rewrite" lets the user refine without closing WhatsApp,
 * and replaces the text in-place when the host editor permits writing.
 */
class VaniProcessTextActivity : Activity() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val http = OkHttpClient.Builder().callTimeout(12, TimeUnit.SECONDS).build()
    private val apiBaseUrl = "https://vani-ai-companion.vercel.app"

    private var sourceText: String = ""
    private var readOnly: Boolean = false
    private var latestOutput: String = ""

    private lateinit var outputView: TextView
    private lateinit var applyBtn: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sourceText = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()?.trim().orEmpty()
        readOnly = intent.getBooleanExtra(Intent.EXTRA_PROCESS_TEXT_READONLY, false)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(0xFFFAF6EE.toInt())
            setPadding(28, 24, 28, 24)
        }

        val title = TextView(this).apply {
            text = "Vani — WhatsApp Inline Helper"
            textSize = 16f
            setTextColor(0xFFB34222.toInt())
        }
        val originalView = TextView(this).apply {
            text = "Original: $sourceText"
            setTextColor(0xFF554C43.toInt())
            setPadding(0, 8, 0, 12)
        }

        val chips = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf(
            "Polite" to ("more_polite" to "en-IN"),
            "Softer" to ("softer" to "en-IN"),
            "Hinglish Soft" to ("softer" to "hi-Latn"),
            "Hinglish Polite" to ("more_polite" to "hi-Latn")
        ).forEach { (label, pair) ->
            chips.addView(Button(this).apply {
                text = label
                setOnClickListener { runRewrite(pair.first, pair.second) }
            })
        }

        outputView = TextView(this).apply {
            text = "Tap a style above to refine directly inside WhatsApp."
            setTextColor(0xFF184B3B.toInt())
            setPadding(0, 16, 0, 16)
        }

        val footer = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        applyBtn = Button(this).apply {
            text = if (readOnly) "Copy & Return" else "Replace in WhatsApp"
            isEnabled = false
            setOnClickListener { finishWithReplacement() }
        }
        val cancelBtn = Button(this).apply {
            text = "Cancel"
            setOnClickListener { finish() }
        }
        footer.addView(applyBtn)
        footer.addView(cancelBtn)

        root.addView(title)
        root.addView(originalView)
        root.addView(chips)
        root.addView(outputView)
        root.addView(footer)
        setContentView(root)

        if (sourceText.isNotEmpty()) {
            runRewrite("more_polite", "en-IN")
        }
    }

    private fun runRewrite(outcome: String, targetLang: String) {
        outputView.text = "Refining…"
        applyBtn.isEnabled = false

        scope.launch {
            val rewritten = withContext(Dispatchers.IO) {
                runCatching {
                    val bodyJson = JSONObject().apply {
                        put("text", sourceText)
                        put("action", "say_it_better")
                        put("outcome", outcome)
                        put("context", "colleague")
                        put("target_language", targetLang)
                        put("client_platform", "android_ime")
                    }.toString()
                    val req = Request.Builder()
                        .url("$apiBaseUrl/v1/transform")
                        .post(bodyJson.toRequestBody("application/json".toMediaType()))
                        .build()
                    http.newCall(req).execute().use { resp ->
                        if (!resp.isSuccessful) error("HTTP ${resp.code}")
                        val parsed = JSONObject(resp.body?.string().orEmpty())
                        parsed.getJSONObject("primary").getString("text")
                    }
                }.getOrNull()
            }
            if (rewritten != null) {
                latestOutput = rewritten
                outputView.text = rewritten
                applyBtn.isEnabled = true
            } else {
                outputView.text = "Offline or server unavailable—your text is untouched."
            }
        }
    }

    private fun finishWithReplacement() {
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        clipboard.setPrimaryClip(ClipData.newPlainText("Vani Rewrite", latestOutput))
        if (!readOnly) {
            val out = Intent().apply {
                putExtra(Intent.EXTRA_PROCESS_TEXT, latestOutput)
            }
            setResult(RESULT_OK, out)
        }
        finish()
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }
}
