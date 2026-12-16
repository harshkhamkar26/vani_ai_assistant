package com.vani.keyboard

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Built-in Android Demo Chat screen so faculty/evaluators can test
 * Vani Multilingual Keyboard directly inside a realistic WhatsApp-like thread
 * on the Android Emulator or phone with zero Google/WhatsApp login needed.
 */
class VaniDemoChatActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            fitsSystemWindows = true
            setBackgroundColor(0xFFEFEAE2.toInt())
            setPadding(28, 36, 28, 28)
        }

        val header = TextView(this).apply {
            text = "Vani Live Android Demo Chat (9321197992)"
            textSize = 18f
            setTextColor(0xFF184B3B.toInt())
            setPadding(0, 0, 0, 14)
        }

        val incomingBubble = TextView(this).apply {
            text = "Rohan (+91 9321197992): Can you send today's project report quickly?"
            textSize = 14f
            setBackgroundColor(0xFFFFFFFF.toInt())
            setTextColor(0xFF1E1915.toInt())
            setPadding(24, 20, 24, 20)
        }

        val sentThread = TextView(this).apply {
            text = "Tap the message box below to open Vani AI Keyboard → type 'kal report bhej do bahut jaldi chahiye' → tap Polite → Replace."
            textSize = 13f
            setTextColor(0xFF554C43.toInt())
            setPadding(8, 18, 8, 18)
        }

        val composeBox = EditText(this).apply {
            hint = "Type Hinglish or rough English here..."
            setText("kal report bhej do bahut jaldi chahiye")
            setBackgroundColor(0xFFFFFFFF.toInt())
            setTextColor(0xFF1E1915.toInt())
            setPadding(24, 20, 24, 20)
        }

        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 14, 0, 0)
        }

        val sendDemoBtn = Button(this).apply {
            text = "Send in Demo"
            setOnClickListener {
                val msg = composeBox.text.toString().trim()
                if (msg.isNotEmpty()) {
                    sentThread.text = "You (Refined via Vani): $msg"
                    composeBox.setText("")
                }
            }
        }

        val openWaBtn = Button(this).apply {
            text = "Open WhatsApp ↗"
            setOnClickListener {
                val msg = composeBox.text.toString().trim()
                val uri = Uri.parse("https://wa.me/919321197992?text=${Uri.encode(msg)}")
                startActivity(Intent(Intent.ACTION_VIEW, uri))
            }
        }

        btnRow.addView(sendDemoBtn)
        btnRow.addView(openWaBtn)

        listOf(header, incomingBubble, sentThread, composeBox, btnRow).forEach { root.addView(it) }
        setContentView(ScrollView(this).apply {
            fitsSystemWindows = true
            addView(root)
        })
    }
}
