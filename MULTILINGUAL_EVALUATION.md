# Vani Multilingual Evaluation Report

> Detailed per-case outputs are generated automatically into [tests/multilingual/results.md](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/tests/multilingual/results.md).

---

## 1. Test Coverage Summary

- **Dataset:** [tests/multilingual/cases.json](file:///C:/Users/Harsh/OneDrive%20-%20Universal%20Ai%20University/Desktop/ai_assistant/tests/multilingual/cases.json) (**18 test cases**)
- **Runner:** `python tests/multilingual/run_multilingual_eval.py`
- **Provider Evaluated Here:** `mock` (`vani-linguistic-v2` deterministic fallback — zero cloud LLM API keys active in `.env` during automated CI run)
- **Result:** **18 / 18 passed** structural, language detection, script, and anti-cliché invariants (`avg 1.2ms`, `max 3ms`).

---

## 2. Language & Capability Matrix

| Category | Languages Covered | Detection & Routing Status | Honest Quality Assessment |
| :--- | :--- | :--- | :--- |
| **Core Indian Code-Mixed** | **Hinglish (`hi-Latn+en`), Marathi-English (`mr-Latn+en`)** | Script + lexical markers (`< 1ms`), `strong_multilingual` route | **Strong on common student/workplace/casual patterns** in offline engine; full arbitrary sentence fluency requires a live neural LLM key (`Gemini`/`Groq`/`OpenAI`). |
| **Native Indic Scripts** | **Hindi (`hi-Deva`), Gujarati (`gu`), Tamil (`ta`), Telugu (`te`), Bengali (`bn`), Punjabi (`pa`), Kannada (`kn`), Malayalam (`ml`), Urdu (`ur`)** | Unicode range detection + Urdu-vs-Arabic character distinction (`ٹڈڑںےہھچپگ`) verified in `test_api.py` & `cases.json` | Script identification is deterministic & verified. Open-ended semantic translation between Tamil/Telugu/Kannada/Malayalam/Urdu and English requires a live LLM provider; offline engine falls back gracefully with context framing rather than corrupting text. |
| **Global Languages** | **English (`en-IN`/`en-US`/`en-GB`), French (`fr`), Spanish (`es`), German (`de`), Portuguese (`pt-BR`), Arabic (`ar`), Japanese (`ja`), Korean (`ko`), Chinese (`zh`)** | Language metadata + prompt pragmatic rules in `builder.py` | English rewriting & shortcut cleanup works offline; non-English semantic generation depends on active cloud LLM provider. |
| **Semantic Fact Preservation** | Numbers, dates, times, amounts | Automated `verify_semantic_preservation` guardrail (`apps/api/app/engine/guardrails.py`) | Caught and fixed dropped `"by 4 PM"` edge case during pytest verification. |

---

## 4. Honest Gaps & Fallback Policy

1. **Word-by-Word Fallback Limitation:** When no live neural LLM key (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, etc.) is configured on Vercel, arbitrary unseen Hinglish-to-English translations may leave unrecognized Hindi nouns untranslated (`vani-linguistic-v2`). Connecting a free/paid LLM API key immediately resolves arbitrary open-domain rewrites via `build_prompts`.
2. **Low-Confidence Behavior:** When offline confidence is low or connectivity drops on mobile keyboards, normal QWERTY typing + local punctuation cleanup remain intact and original user text is never overwritten silently.
