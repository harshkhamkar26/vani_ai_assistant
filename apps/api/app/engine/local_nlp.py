import re
import time
from ..schemas import (
    CommunicationContext,
    LocalSuggestChip,
    LocalSuggestRequest,
    LocalSuggestResponse,
    SummarizeRequest,
    SummarizeResponse,
)
from .linguistic import rewrite_clause_to_english

SCRIPT_RANGES: tuple[tuple[str, str], ...] = (
    (r"[\u0C80-\u0CFF]", "kn"),
    (r"[\u0D00-\u0D7F]", "ml"),
    (r"[\u0A80-\u0AFF]", "gu"),
    (r"[\u0B80-\u0BFF]", "ta"),
    (r"[\u0C00-\u0C7F]", "te"),
    (r"[\u0980-\u09FF]", "bn"),
    (r"[\u0A00-\u0A7F]", "pa"),
    (r"[\u0600-\u06FF]", "ur"),
    (r"[\u3040-\u30FF\u4E00-\u9FFF]", "ja/zh"),
    (r"[\uAC00-\uD7AF]", "ko"),
)

QUICK_SHORTHANDS: tuple[tuple[str, str], ...] = (
    (r"\bi\b", "I"),
    (r"\bim\b", "I'm"),
    (r"\bdont\b", "don't"),
    (r"\bcant\b", "can't"),
    (r"\bwont\b", "won't"),
    (r"\bpls\b|\bplz\b", "please"),
    (r"\bthx\b|\btysm\b", "thank you"),
    (r"\bu\b", "you"),
    (r"\bur\b", "your"),
    (r"\btmrw\b|\btommorow\b", "tomorrow"),
    (r"\bbcz\b|\bcz\b", "because"),
)


def detect_language_tag(text: str) -> str:
    """Fast sub-millisecond script and code-mix detector supporting 20+ languages."""
    if re.search(r"[\u0900-\u097F]", text):
        return "hi-Deva+en" if re.search(r"[a-zA-Z]", text) else "hi-Deva"
    for pattern, code in SCRIPT_RANGES:
        if re.search(pattern, text):
            # Distinguish Arabic vs Urdu when Arabic script appears without common Urdu letters
            if code == "ur" and not re.search(r"[ٹڈڑںےہھچپگ]", text):
                return "ar"
            return code
    hinglish_markers = (
        r"\b(kal|nahi|nhi|kar|paunga|paungi|thoda|hai|hain|maine|kiya|tha|mera|meri|"
        r"karna|chahiye|bhai|yaar|mujhe|aap|aapko|kya|kaam|kyunki|bhej|bhejo|dekh|"
        r"batao|abhi|aaj|parso|jaldi|dikkat|maaf|kripya|sir|samajh|tabiyat|kharab)\b"
    )
    marathi_markers = r"\b(mala|ahe|udya|kasa|ahes|tumhi|shakanar|pahije|nahiye|aahe|aahet|gharche)\b"
    urdu_latn_markers = r"\b(shukriya|meherbani|janab|arz|waqt|masla)\b"
    if re.search(marathi_markers, text, re.I):
        return "mr-Latn+en"
    if re.search(hinglish_markers, text, re.I):
        return "hi-Latn+en"
    if re.search(urdu_latn_markers, text, re.I):
        return "ur-Latn+en"
    if re.search(r"\b(bonjour|merci|demain|besoin)\b", text, re.I):
        return "fr"
    if re.search(r"\b(hola|gracias|mañana|necesito)\b", text, re.I):
        return "es"
    if re.search(r"\b(danke|morgen|bitte|projekt)\b", text, re.I):
        return "de"
    if re.search(r"\b(obrigado|amanhã|preciso)\b", text, re.I):
        return "pt"
    return "en"


def recommend_contexts(text: str) -> list[CommunicationContext]:
    """Infer top 3 candidate communication contexts purely locally (<1ms)."""
    low = text.lower()
    if any(k in low for k in ("professor", "sir", "assignment", "lecture", "exam", "project", "college", "university")):
        return ["professor", "university", "manager"]
    if any(k in low for k in ("internship", "resume", "cv", "interview", "applying", "position", "role")):
        return ["recruiter", "interviewer", "formal_application"]
    if any(k in low for k in ("leave", "tomorrow", "manager", "office", "meeting", "deadline", "release", "client", "report")):
        return ["manager", "colleague", "client"]
    if any(k in low for k in ("mom", "dad", "papa", "mummy", "ghar", "family")):
        return ["parent", "family", "general"]
    if any(k in low for k in ("yaar", "bhai", "bro", "dude", "chill", "hangout")):
        return ["best_friend", "friend", "general"]
    if any(k in low for k in ("refund", "order", "ticket", "support", "complaint")):
        return ["customer_support", "customer", "client"]
    return ["general", "colleague", "friend"]


def quick_local_grammar_fix(text: str) -> str:
    """Zero-network fast punctuation, capitalization & shorthand fixer (<2ms)."""
    out = text.strip()
    if not out:
        return ""
    for pat, rep in QUICK_SHORTHANDS:
        out = re.sub(pat, rep, out, flags=re.I)
    out = re.sub(r"\s+([,.?!])", r"\1", out)
    out = re.sub(r"\s{2,}", " ", out).strip()
    if out:
        out = out[0].upper() + out[1:]
    if len(out.split()) >= 4 and out[-1] not in ".?!":
        out += "."
    return out


def analyze_tone_radar(
    text: str, context: CommunicationContext | None, detected: str, code_mixed: bool
) -> tuple[int, list[str], str | None]:
    """Compute sub-millisecond Clarity Score, Tone Signals, and Pre-Send Friction Warning."""
    low = text.lower()
    score = 88
    signals: list[str] = []
    warning: str | None = None

    formal_ctx = context in {
        "professor",
        "university",
        "college",
        "manager",
        "employer",
        "recruiter",
        "interviewer",
        "client",
        "formal_application",
    }

    if code_mixed:
        signals.append("Code-mixed")
        if formal_ctx:
            score -= 18
            warning = f"Mixed-script / informal phrasing may feel casual for a {context.replace('_', ' ')}."
    if re.search(r"\b(jaldi|fast|asap|turant|abhi ke abhi|send me|bhej do|kar do)\b", low):
        signals.append("Direct / Urgent")
        if formal_ctx:
            score -= 16
            warning = warning or "Imperative urgency detected — tap Polite or Softer before sending."
    if text.isupper() and len(text.strip()) >= 8:
        signals.append("All-Caps")
        score -= 22
        warning = "All-caps reads like shouting; Vani can soften the tone in 1 tap."
    if re.search(r"\b(nahi|nhi|cant|can't|won't|impossible)\b", low):
        signals.append("Negative framing")
        if formal_ctx:
            score -= 8
    if re.search(r"\b(please|kindly|thank|appreciate|sorry|apolog|regards|sir|ma'?am)\b", low):
        signals.append("Polite cue")
        score += 6
    if len(text.split()) >= 12 and not any(p in text for p in (".", ",", "?", "!")):
        signals.append("Run-on draft")
        score -= 7

    if not signals:
        signals.append("Clear" if score >= 85 else "Conversational")

    return max(35, min(99, score)), signals[:3], warning


def _clean_summary_line(line: str, context: str, detected: str) -> str:
    if "+" in detected or detected.startswith("hi"):
        rewritten = rewrite_clause_to_english(line, "more_polite", context, "")
        if rewritten:
            return rewritten
    return quick_local_grammar_fix(line)


def summarize_conversation(req: SummarizeRequest) -> SummarizeResponse:
    """Fast local conversation & voice-transcript summarizer with action-item extraction."""
    t0 = time.perf_counter()
    detected = detect_language_tag(req.text)
    raw_lines = [ln.strip() for ln in re.split(r"[\n.?!]+", req.text) if ln.strip()]
    action_items: list[str] = []

    for ln in raw_lines:
        low = ln.lower()
        if any(
            k in low
            for k in (
                "by ",
                "tomorrow",
                "kal",
                "monday",
                "friday",
                "pm",
                "am",
                "submit",
                "send",
                "bhej",
                "meeting",
                "call",
                "review",
                "deadline",
                "need",
                "chahiye",
            )
        ):
            clean_item = _clean_summary_line(ln, req.context, detected)
            if clean_item and clean_item not in action_items:
                action_items.append(clean_item)

    if not action_items and raw_lines:
        action_items.append(_clean_summary_line(raw_lines[0], req.context, detected))

    top_points = [_clean_summary_line(ln, req.context, detected) for ln in raw_lines[:2]]
    summary = " ".join([p for p in top_points if p]).strip() or quick_local_grammar_fix(req.text)

    ctx_salutation = {
        "professor": "Dear Professor, ",
        "client": "Hi, ",
        "manager": "Hi, ",
        "recruiter": "Hello, ",
        "friend": "Hey! ",
    }.get(req.context, "Hi, ")
    suggested_reply = (
        f"{ctx_salutation}thank you for the update. I've noted the key points and will follow up promptly."
    )
    latency_ms = round((time.perf_counter() - t0) * 1000, 3)
    return SummarizeResponse(
        summary=summary,
        action_items=action_items[:4],
        detected_language=detected,
        suggested_reply=suggested_reply,
        latency_ms=latency_ms,
    )


def build_local_suggestions(req: LocalSuggestRequest) -> LocalSuggestResponse:
    t0 = time.perf_counter()
    detected = detect_language_tag(req.text)
    code_mixed = "+" in detected
    contexts = recommend_contexts(req.text)
    quick_fix = quick_local_grammar_fix(req.text)
    clarity_score, tone_signals, friction_warning = analyze_tone_radar(
        req.text, req.context or (contexts[0] if contexts else "general"), detected, code_mixed
    )

    chips = [
        LocalSuggestChip(label="Polite", action="say_it_better", outcome="more_polite"),
        LocalSuggestChip(label="Softer", action="say_it_better", outcome="softer"),
        LocalSuggestChip(label="Confident", action="say_it_better", outcome="more_confident"),
        LocalSuggestChip(label="Shorter", action="shorten", outcome="shorter"),
    ]
    if code_mixed or detected.startswith(("hi", "mr", "gu", "ta", "te", "bn", "pa", "kn", "ml", "ur")):
        chips.insert(2, LocalSuggestChip(label="Hinglish", action="say_it_better", outcome="softer", target_language="hi-Latn"))
        chips.insert(0, LocalSuggestChip(label="Professional", action="intent_mode", outcome="more_polite", target_language="en-IN"))

    words = len(req.text.split())
    tier = "local" if (words <= 5 and not code_mixed) else ("strong_multilingual" if code_mixed or words > 18 else "fast")
    latency_ms = round((time.perf_counter() - t0) * 1000, 3)

    return LocalSuggestResponse(
        detected_language=detected,
        code_mixed=code_mixed,
        recommended_contexts=contexts,
        quick_fix=quick_fix,
        chips=chips[:5],
        complexity_tier=tier,
        latency_ms=latency_ms,
        clarity_score=clarity_score,
        tone_signals=tone_signals,
        friction_warning=friction_warning,
    )
