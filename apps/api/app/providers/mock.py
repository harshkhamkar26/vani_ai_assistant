import re
from ..schemas import TransformRequest
from .base import ProviderResult


def detect_language_tag(text: str) -> str:
    if re.search(r"[\u0900-\u097F]", text):
        return "hi-Deva+en" if re.search(r"[a-zA-Z]", text) else "hi-Deva"
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta"
    if re.search(r"[\u0600-\u06FF]", text):
        return "ar"
    if re.search(r"[\u3040-\u30FF\u4E00-\u9FFF]", text):
        return "ja/zh"
    hinglish_markers = r"\b(kal|nahi|kar|paunga|thoda|hai|maine|kiya|tha|mera|karna|chahiye|bhai|yaar|mujhe|aap|kya)\b"
    marathi_markers = r"\b(mala|ahe|udya|kasa|ahes|tumhi|shakanar|pahije|nahiye|aahe)\b"
    if re.search(marathi_markers, text, re.I):
        return "mr-Latn+en"
    if re.search(hinglish_markers, text, re.I):
        return "hi-Latn+en"
    return "en"


class MockAdapter:
    """Deterministic multilingual & context-aware mock adapter for offline dev & unit tests."""
    name = "mock"
    model = "vani-mock-v1"

    async def transform(
        self,
        req: TransformRequest,
        system_prompt: str,
        user_prompt: str,
        timeout_s: float = 12.0,
    ) -> ProviderResult:
        detected = detect_language_tag(req.text)
        target = req.regional_variety if req.target_language == "auto" else req.target_language
        text_low = req.text.lower()

        if req.action == "intent_mode":
            variants = self._intent_variants(req)
            return ProviderResult(
                provider=self.name,
                model=self.model,
                payload={
                    "detected_language": detected,
                    "target_language": target,
                    "primary": {
                        "label": "Natural",
                        "variant_key": "natural",
                        "text": variants["natural"],
                        "reassurance_note": f"Built a complete {req.context.replace('_', ' ')} message from your rough note.",
                    },
                    "alternatives": [
                        {"label": k.title(), "variant_key": k, "text": v}
                        for k, v in variants.items()
                        if k != "natural"
                    ][: max(0, req.variant_count - 1)],
                    "explanation": None,
                },
            )

        if req.action == "explain":
            return ProviderResult(
                provider=self.name,
                model=self.model,
                payload={
                    "detected_language": detected,
                    "target_language": target,
                    "primary": {
                        "label": "Plain Explanation",
                        "variant_key": "explain",
                        "text": self._polish_by_context(req, detected),
                        "reassurance_note": "Broken down into simple, everyday terms.",
                    },
                    "alternatives": [],
                    "explanation": (
                        "This message asks clearly for extra time or clarification while keeping a respectful tone "
                        f"appropriate for a {req.context.replace('_', ' ')}."
                    ),
                },
            )

        if req.action == "generate_reply":
            reply = self._generate_reply(req)
            return ProviderResult(
                provider=self.name,
                model=self.model,
                payload={
                    "detected_language": detected,
                    "target_language": target,
                    "primary": {
                        "label": "Suggested Reply",
                        "variant_key": "reply",
                        "text": reply,
                        "reassurance_note": f"Drafted a {req.context.replace('_', ' ')}-ready reply. Review before sending.",
                    },
                    "alternatives": [
                        {"label": "Shorter", "variant_key": "short", "text": "Thanks for reaching out—yes, that works for me. Let's connect shortly."}
                    ],
                    "explanation": None,
                },
            )

        # Preserve mixed-language Hinglish in casual Friend/Family contexts when requested
        if req.preserve_mixed_language and req.context in ("friend", "family") and "hi-Latn" in detected:
            polished_mix = (
                "Yaar, kal assignment submit nahi kar paunga kyunki thoda kaam pending hai aur fever bhi tha"
                if "assignment" in text_low
                else req.text.strip()
            )
            return ProviderResult(
                provider=self.name,
                model=self.model,
                payload={
                    "detected_language": detected,
                    "target_language": "hi-Latn",
                    "primary": {
                        "label": "Natural Hinglish",
                        "variant_key": "mixed",
                        "text": polished_mix,
                        "reassurance_note": "Kept your natural Hinglish voice intact.",
                    },
                    "alternatives": [
                        {"label": "Clean English", "variant_key": "english", "text": self._polish_by_context(req, detected)}
                    ],
                    "explanation": None,
                },
            )

        # Target Hindi Devanagari translation
        if target.startswith("hi") and not target.startswith("hi-Latn"):
            hi_out = (
                "आदरणीय सर, वायरल बुखार और कुछ बाकी काम के कारण मैं कल असाइनमेंट जमा नहीं कर पाऊँगा। क्या मुझे एक दिन का अतिरिक्त समय मिल सकता है?"
                if "assignment" in text_low or "project" in text_low
                else f"स्पष्ट हिंदी अनुवाद: {req.text.strip()}"
            )
            return ProviderResult(
                provider=self.name,
                model=self.model,
                payload={
                    "detected_language": detected,
                    "target_language": target,
                    "primary": {
                        "label": "Hindi",
                        "variant_key": "hi",
                        "text": hi_out,
                        "reassurance_note": "Translated by meaning and respectful tone, not word-for-word.",
                    },
                    "alternatives": [],
                    "explanation": None,
                },
            )

        primary_text = self._polish_by_context(req, detected)
        short_text = self._shorten_variant(primary_text)
        return ProviderResult(
            provider=self.name,
            model=self.model,
            payload={
                "detected_language": detected,
                "target_language": target,
                "primary": {
                    "label": (req.outcome or "polished").replace("_", " ").title(),
                    "variant_key": req.outcome or "polished",
                    "text": primary_text,
                    "reassurance_note": self._reassurance_for(req),
                },
                "alternatives": [
                    {"label": "Shorter", "variant_key": "shorter", "text": short_text},
                    {"label": "Simpler", "variant_key": "simpler", "text": self._simpler_variant(primary_text)},
                ],
                "explanation": None,
            },
        )

    def _polish_by_context(self, req: TransformRequest, detected: str) -> str:
        t = req.text.lower()
        if "assignment" in t and ("kal" in t or "fever" in t or "pending" in t):
            if req.context == "professor":
                if req.outcome == "shorter":
                    return "Dear Professor, I had a viral fever and still have some pending work. May I submit tomorrow's assignment a day late?"
                if req.outcome == "firmer":
                    return "Dear Professor, due to a viral fever I am unable to submit tomorrow's assignment and will turn it in on Thursday."
                return "Dear Professor, I won't be able to submit the assignment tomorrow because I had a viral fever and still have some pending work. Could I please have a short extension?"
            if req.context == "friend":
                return "hey won't be able to submit the assignment tomorrow, still got some work pending and had a fever"
        if "more time" in t or "two more days" in t:
            mapping = {
                "professor": "Dear Professor, I am working through the final details and would appreciate two extra days to submit quality work. Would Thursday be alright?",
                "friend": "hey need like two more days to wrap this up, cool with you?",
                "employer": "Hi [Manager], to make sure the deliverables are thoroughly tested, I need two additional days and will share the completed update on Thursday.",
                "client": "Hi [Client], we need two extra days to polish everything properly and can deliver the final version on Thursday.",
                "recruiter": "Hello [Name], thank you for your patience—could I please have two extra days to submit the assessment?",
            }
            return mapping.get(req.context, f"Hi, I need two more days to finish this properly and will share it by Thursday.")
        if "resume" in t and ("internship" in t or "review" in t):
            return "Hello [Name], I recently applied for the internship role and would be very grateful if you could take a brief look at my resume when you have a moment."
        if "water tank" in t:
            return "Dear Neighbors, please note that water tank cleaning is scheduled for Sunday at 9:00 AM. Kindly cooperate during this time."
        if "udya" in t or "shakanar" in t:
            return "Hello, I won't be able to make it tomorrow due to an urgent family commitment. Thank you for understanding."

        base = req.text.strip()
        if req.outcome == "softer":
            return f"Hi, just wanted to share gently: {base[0].lower() + base[1:] if len(base) > 1 else base}"
        if req.outcome == "firmer":
            return f"To clarify clearly: {base}"
        if req.outcome == "warmer":
            return f"Hope you're doing well! {base}"
        if req.outcome == "shorter":
            return base.split(",")[0].strip() + "."
        if req.outcome == "simpler":
            return f"Please note: {base}"
        if req.context == "professor":
            return f"Dear Professor, {base} Thank you for your time and guidance."
        if req.context == "friend":
            return base.rstrip(".")
        return f"Hello, {base}"

    def _intent_variants(self, req: TransformRequest) -> dict[str, str]:
        t = req.text.lower()
        if "professor" in t or "two more days" in t or req.context == "professor":
            return {
                "natural": "Hi Professor, I'm making steady progress on the project, though I could really use two extra days to finish it properly. Would submitting on Thursday work?",
                "professional": "Dear Professor, I am writing to request a two-day extension on the project deadline so I can complete the final review thoroughly. Thank you for considering this.",
                "short": "Dear Professor, could I please have two extra days to submit the project?",
                "friendly": "Hi Professor! Hope your week is going well—would it be alright if I took two extra days to polish the project before submitting?",
                "confident": "Dear Professor, to deliver thorough work on this project, I need two additional days and will submit the completed version on Thursday.",
            }
        clean = req.text.strip().rstrip(".")
        return {
            "natural": f"Hi, just wanted to let you know that {clean}. Let me know if that works!",
            "professional": f"Hello, I am writing to share an update regarding: {clean}. Please let me know if you have any questions.",
            "short": f"{clean}.",
            "friendly": f"Hey! Quick update—{clean}. Thanks!",
            "confident": f"Wanted to confirm directly: {clean}.",
        }

    def _generate_reply(self, req: TransformRequest) -> str:
        incoming = (req.incoming_message or req.text).lower()
        if "friday" in incoming or "release" in incoming:
            return "Hi, thanks for checking in. Friday will be too tight for a stable release, so Monday is our safe launch date—happy to share a partial preview on Friday."
        return f"Thank you for your message. Regarding your note, {req.text.strip()}—please let me know what works best for you."

    def _shorten_variant(self, text: str) -> str:
        words = text.split()
        return " ".join(words[:18]) + ("…" if len(words) > 18 else "")

    def _simpler_variant(self, text: str) -> str:
        return text.replace("would be very grateful if you could", "please").replace("I am writing to request", "Please allow")

    def _reassurance_for(self, req: TransformRequest) -> str:
        if req.context == "friend":
            return "Kept your casual, authentic tone without robotic punctuation."
        return f"Preserved your exact meaning in a clear {req.context.replace('_', ' ')} tone."

    async def health_check(self) -> bool:
        return True
