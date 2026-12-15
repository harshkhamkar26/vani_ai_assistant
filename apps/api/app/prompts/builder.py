import re
from ..schemas import TransformRequest

CONTEXT_PRAGMATICS: dict[str, str] = {
    "professor": (
        "Audience: University professor or academic advisor. Use respectful opening ('Dear Professor,' or 'Hi Professor,'), "
        "polite indirect modal requests ('Could I please...', 'Would it be possible...'), clear course/work context, and zero robotic clichés. "
        "Avoid archaic 'Respected Sir' unless user explicitly requests Indian traditional salutations."
    ),
    "college": (
        "Audience: College administration, placement cell, or campus peers. Clear, courteous, concise, no slang."
    ),
    "friend": (
        "Audience: Close friend. Natural, warm, conversational. Avoid stiff corporate openings or passive-aggressive trailing periods "
        "on short single-line chat replies. Preserve emojis and casual warmth."
    ),
    "family": (
        "Audience: Family member or elder relative. Warm, affectionate, culturally respectful, easy to read."
    ),
    "employer": (
        "Audience: Direct manager or employer. Accountable, concise, solution-oriented, respectful without sounding submissive."
    ),
    "recruiter": (
        "Audience: Recruiter or hiring manager. Polite, confident, respectful of their time, clear call to action, no desperation."
    ),
    "client": (
        "Audience: External client. Professional, reassuring, clear about boundaries/timelines, collaborative."
    ),
    "colleague": (
        "Audience: Teammate or coworker. Friendly, crisp, collaborative, low-ceremony."
    ),
    "social_media": (
        "Audience: Public social post or reply (X, LinkedIn, Threads). Punchy, authentic human voice, zero AI buzzwords."
    ),
    "customer_support": (
        "Audience: Customer or support team. Clear, calm, empathetic, focused on resolution."
    ),
}

OUTCOME_RULES: dict[str, str] = {
    "softer": "Soften blunt phrasing with gentle modal framing while keeping the core point intact.",
    "firmer": "Set a clear, confident boundary politely without sounding hostile or rude.",
    "warmer": "Add genuine human warmth and empathy without excessive flattery.",
    "shorter": "Trim filler words so the message is crisp and brief without losing key facts.",
    "more_polite": "Elevate courtesy, respect, and modal politeness while remaining natural.",
    "simpler": "Use plain, everyday words and short clear sentences easy for anyone to read.",
}

CLICHE_PATTERNS = [
    r"(?i)^certainly[!.,:\s]+",
    r"(?i)^here is (?:a|the)[^:\n]*:\s*",
    r"(?i)\bi hope this (?:email|message) finds you well\.?\s*",
    r"(?i)\bdelve into\b",
]


def strip_ai_cliches(text: str) -> str:
    cleaned = text.strip().strip('"')
    for pat in CLICHE_PATTERNS:
        cleaned = re.sub(pat, "", cleaned).strip()
    return cleaned


def build_prompts(req: TransformRequest) -> tuple[str, str]:
    ctx_guide = CONTEXT_PRAGMATICS.get(req.context, CONTEXT_PRAGMATICS["colleague"])
    outcome_guide = OUTCOME_RULES.get(req.outcome or "more_polite", OUTCOME_RULES["more_polite"])

    system_prompt = (
        "You are Vani, a multilingual AI communication companion. "
        "Your job is to express what the user already thinks—never lecture about grammar and never write robotic AI clichés "
        "(strictly avoid 'I hope this email finds you well', 'delve', 'kindly revert', or chat preamble like 'Here is your rewrite').\n\n"
        "MULTILINGUAL & CODE-MIXING RULES:\n"
        "- Automatically detect the input language(s), including Romanized Indian languages (Hinglish, Marathi, Gujarati, Tamil, etc.) and code-mixed sentences.\n"
        "- Translate by MEANING and INTENT, never word-for-word.\n"
        "- Preserve the speaker's emotion and politeness polarity (respectful stays respectful; firm stays firm without turning rude).\n"
        f"- User thinking language: {req.thinking_language}; regional variety: {req.regional_variety}.\n"
        f"- Preserve mixed-language style when appropriate: {req.preserve_mixed_language}.\n\n"
        f"COMMUNICATION CONTEXT:\n{ctx_guide}\n\n"
        "Respond strictly as JSON matching the schema: "
        '{"detected_language": str, "target_language": str, "primary": {"label": str, "variant_key": str, "text": str, "reassurance_note": str}, '
        '"alternatives": [{"label": str, "variant_key": str, "text": str}], "explanation": str | null}.'
    )

    lines = [
        f"Action: {req.action}",
        f"Outcome goal: {outcome_guide}" if req.action in ("say_it_better", "change_tone") else "",
        f"Target output language: {req.target_language}",
        f"Requested variants: {req.variant_count} (for intent_mode include: natural, professional, short, friendly, confident)",
        f"Custom instruction: {req.custom_instruction}" if req.custom_instruction else "",
        f"Incoming message to reply to: {req.incoming_message}" if req.incoming_message else "",
        f"User text:\n{req.text}",
    ]
    user_prompt = "\n".join(line for line in lines if line)
    return system_prompt, user_prompt
