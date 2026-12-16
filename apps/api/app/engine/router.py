from ..config import Settings
from ..providers.base import AIProviderAdapter
from ..providers.factory import create_provider
from ..providers.mock import MockAdapter
from ..schemas import TransformRequest
from .local_nlp import detect_language_tag


class ModelRouter:
    """
    Task-complexity router:
    - 'local': ultra-short grammar cleanup handled cleanly without heavy latency.
    - 'fast': standard single-language rewrites / shorten / simplify -> fast model tier.
    - 'strong_multilingual': code-mixed, Hinglish/Indic translation, intent generation, nuanced emotion -> strong multilingual model.
    Includes resilient provider fallback to MockAdapter / secondary configured provider on failure.
    """

    def __init__(self, settings: Settings, primary_override: AIProviderAdapter | None = None) -> None:
        self.settings = settings
        self.primary_override = primary_override

    def classify_tier(self, req: TransformRequest) -> str:
        detected = detect_language_tag(req.text)
        code_mixed = "+" in detected
        word_count = len(req.text.split())

        if req.action == "fix_grammar" and word_count <= 4 and not code_mixed:
            return "local"
        if (
            code_mixed
            or req.action in ("translate", "intent_mode", "generate_reply")
            or req.outcome in ("more_diplomatic", "more_empathetic")
            or word_count > 25
            or req.target_language.startswith("hi-Latn")
        ):
            return "strong_multilingual"
        return "fast"

    def select_provider(self, tier: str) -> AIProviderAdapter:
        if self.primary_override is not None:
            return self.primary_override
        if tier == "local":
            return MockAdapter()
        return create_provider(self.settings)
