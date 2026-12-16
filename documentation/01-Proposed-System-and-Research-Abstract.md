# Chapter 1: Proposed System & Research Abstract

## 1.1 Research Abstract
Hundreds of millions of multilingual speakers think naturally in regional or code-mixed languages (such as Hinglish, Marathi-English, Tamil-English, or Gujarati-English) while needing to compose clear academic, professional, or social messages in English or formal regional scripts. Current workflows force users into high-friction context switching: leaving an active chat application (WhatsApp, Gmail, LinkedIn), opening a standalone AI chatbot, writing an explanatory prompt, copying the response, switching back, and pasting.

**Vani** proposes a **Unified Cross-Platform AI Communication Keyboard Layer** anchored around three engineering principles:
1. **In-Place Keyboard & Editor Intelligence:** Suggestions, tone calibration (*Polite, Softer, Confident, Diplomatic*), and relationship context switching (*Professor, Manager, Client, Friend, Family*) operate directly inside the active text field or Android Input Method Editor (IME) without requiring prompt writing.
2. **Two-Tier Ultra-Low Latency Pipeline:** An on-device local NLP stage (`< 2 ms`) handles script detection, context recommendation, and punctuation cleanup with zero blocking network calls, paired with SHA-256 LRU caching, task-complexity model routing, and Server-Sent Event (SSE) streaming.
3. **Semantic Preservation & Privacy by Design:** Numeric facts, dates, and clock times are verified after rewriting, password/banking fields suppress AI triggers automatically, and Vani never transmits background keystrokes or auto-sends user messages.

---

## 1.2 Problem Statement vs. Existing Alternatives
| Existing Tool | Strength | Core Limitation Addressed by Vani |
| :--- | :--- | :--- |
| **ChatGPT / Gemini Web** | Strong general text generation | Requires leaving chat app, explaining context via prompts, copying and pasting back |
| **Grammarly / LanguageTool** | Surface English grammar fixes | Weak support for code-mixed Hinglish (*kal report bhej do*) and relationship-pragmatic tone shifts |
| **Meta AI inside WhatsApp** | Built into WhatsApp | Locked to a single Meta platform; lacks unified cross-app sync across Gmail, LinkedIn, Android IME, and Web |

---

## 1.3 Live Interactive Demo Application
Opening **https://vani-ai-companion.vercel.app/** launches directly into **Live Demo App (`LiveDemoPhoneApp`)** alongside an emulated Android phone chat window and 4-row QWERTY keyboard, enabling instant testing of live typing suggestions and 1-tap *Polite / Softer / Hinglish* replacements without installing native mobile binaries first.
