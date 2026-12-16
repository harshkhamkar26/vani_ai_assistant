package com.vani.keyboard

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Main launcher setup companion for Vani Android APK.
 * Guides users to open the built-in Live Demo Chat or enable Vani Keyboard & WhatsApp toolbar.
 */
class VaniMainActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            fitsSystemWindows = true
            setBackgroundColor(0xFFFAF6EE.toInt())
            setPadding(36, 48, 36, 36)
        }

        val heading = TextView(this).apply {
            text = "Vani — WhatsApp & AI Keyboard"
            textSize = 22f
            setTextColor(0xFF1E1915.toInt())
        }
        val subtitle = TextView(this).apply {
            text = "Use AI directly inside WhatsApp & chat apps. Nothing is read or sent unless you tap a Vani chip."
            textSize = 14f
            setTextColor(0xFF554C43.toInt())
            setPadding(0, 10, 0, 22)
        }

        val demoBtn = Button(this).apply {
            text = "Open Live Demo Chat (Test Vani Keyboard)"
            setOnClickListener {
                startActivity(Intent(this@VaniMainActivity, VaniDemoChatActivity::class.java))
            }
        }
        val btn1 = Button(this).apply {
            text = "1. Enable Vani AI Keyboard"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS))
            }
        }
        val btn2 = Button(this).apply {
            text = "2. Switch Keyboard to Vani"
            setOnClickListener {
                val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
                imm.showInputMethodPicker()
            }
        }
        val btn3 = Button(this).apply {
            text = "3. Allow Floating Toolbar Permission"
            setOnClickListener {
                val uri = Uri.parse("package:$packageName")
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, uri))
            }
        }
        val btn4 = Button(this).apply {
            text = "4. Enable In-WhatsApp Toolbar (Accessibility)"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
        }
        val btn5 = Button(this).apply {
            text = "Test Live inside WhatsApp (9321197992)"
            setOnClickListener {
                val url = "https://wa.me/919321197992"
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            }
        }
        val privacyNote = TextView(this).apply {
            text = "Privacy guarantee: Password fields are ignored automatically. Vani never auto-sends WhatsApp messages."
            textSize = 12f
            setTextColor(0xFF184B3B.toInt())
            setPadding(0, 20, 0, 0)
        }

        listOf(heading, subtitle, demoBtn, btn1, btn2, btn3, btn4, btn5, privacyNote).forEach {
            root.addView(it)
        }

        val scroll = ScrollView(this).apply {
            fitsSystemWindows = true
            addView(root)
        }
        setContentView(scroll)
    }
}
