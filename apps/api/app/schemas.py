from typing import Literal, Optional
from pydantic import BaseModel, Field

WritingAction = Literal[
    "say_it_better",
    "intent_mode",
    "fix_grammar",
    "translate",
    "change_tone",
    "simplify",
    "shorten",
    "expand",
    "explain",
    "generate_reply",
    "voice_polish",
    "custom",
]

SayItBetterOutcome = Literal[
    "softer",
    "firmer",
    "warmer",
    "shorter",
    "more_polite",
    "simpler",
    "more_confident",
    "more_assertive",
    "more_diplomatic",
    "more_empathetic",
]

StylePreference = Literal[
    "balanced",
    "concise",
    "conversational",
    "professional",
    "simple",
]

GenerationMode = Literal[
    "standard",
    "gen_z",
    "professional",
    "simple",
    "elder_friendly",
]

CommunicationContext = Literal[
    "friend",
    "best_friend",
    "family",
    "parent",
    "professor",
    "university",
    "college",
    "recruiter",
    "employer",
    "interviewer",
    "client",
    "customer",
    "colleague",
    "manager",
    "professional",
    "social_media",
    "customer_support",
    "formal_application",
    "general",
]


class TransformRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=8000)
    action: WritingAction = "say_it_better"
    outcome: Optional[SayItBetterOutcome] = "more_polite"
    context: CommunicationContext = "colleague"
    target_language: str = "auto"
    thinking_language: str = "hi-Latn"
    regional_variety: str = "en-IN"
    preserve_mixed_language: bool = False
    custom_instruction: Optional[str] = Field(default=None, max_length=500)
    incoming_message: Optional[str] = Field(default=None, max_length=4000)
    style_preference: StylePreference = "balanced"
    generation_mode: GenerationMode = "standard"
    variant_count: int = Field(default=5, ge=1, le=5)
    client_platform: str = "chrome_extension"


class TransformOption(BaseModel):
    label: str
    variant_key: Optional[str] = None
    text: str
    reassurance_note: Optional[str] = None


class TransformResponse(BaseModel):
    request_id: str
    detected_language: str
    target_language: str
    context: CommunicationContext
    primary: TransformOption
    alternatives: list[TransformOption] = Field(default_factory=list)
    explanation: Optional[str] = None
    provider: str
    model: str
    latency_ms: int
    cache_hit: bool = False
    route_tier: str = "fast"
    semantic_preserved: bool = True
    recommended_contexts: list[CommunicationContext] = Field(default_factory=list)


class LocalSuggestRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    context: Optional[CommunicationContext] = None
    target_language: str = "auto"
    generation_mode: GenerationMode = "standard"


class LocalSuggestChip(BaseModel):
    label: str
    action: WritingAction
    outcome: SayItBetterOutcome
    target_language: Optional[str] = None


class LocalSuggestResponse(BaseModel):
    detected_language: str
    code_mixed: bool
    recommended_contexts: list[CommunicationContext]
    quick_fix: str
    chips: list[LocalSuggestChip]
    complexity_tier: Literal["local", "fast", "strong_multilingual"]
    latency_ms: float
    clarity_score: int = 84
    tone_signals: list[str] = Field(default_factory=list)
    friction_warning: Optional[str] = None


class SummarizeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=8000)
    context: CommunicationContext = "colleague"
    target_language: str = "en-IN"


class SummarizeResponse(BaseModel):
    summary: str
    action_items: list[str] = Field(default_factory=list)
    detected_language: str
    suggested_reply: str
    latency_ms: float


class ContextLanguageRule(BaseModel):
    context: CommunicationContext
    output_language: str


class UserPreferences(BaseModel):
    thinking_language: str = "hi-Latn"
    default_output_language: str = "en-IN"
    additional_languages: list[str] = Field(default_factory=lambda: ["hi", "mr", "es"])
    regional_variety: str = "en-IN"
    preserve_mixed_language: bool = True
    theme: Literal["light", "dark", "system"] = "light"
    tone_preference: StylePreference = "balanced"
    generation_mode: GenerationMode = "standard"
    preferred_shortcut: str = "Alt+Shift+Space"
    style_opt_in: bool = False
    style_notes: str = ""
    context_rules: list[ContextLanguageRule] = Field(
        default_factory=lambda: [
            ContextLanguageRule(context="professor", output_language="en-IN"),
            ContextLanguageRule(context="recruiter", output_language="en-IN"),
            ContextLanguageRule(context="family", output_language="hi"),
            ContextLanguageRule(context="friend", output_language="hi-Latn"),
        ]
    )


class SitePermissionRequest(BaseModel):
    domain: str = Field(..., min_length=3, max_length=255)
    status: Literal["allowed", "blocked"]


class SitePermission(BaseModel):
    domain: str
    status: Literal["allowed", "blocked"]
    is_default_sensitive: bool = False


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    display_name: str = Field(..., min_length=1, max_length=80)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class AuthUser(BaseModel):
    id: str
    email: str
    display_name: str


class AuthSession(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: AuthUser


BridgeChannel = Literal[
    "whatsapp_business",
    "telegram",
    "slack",
    "gmail",
    "linkedin",
    "x",
]


class BridgeWebhookRequest(BaseModel):
    channel: Optional[BridgeChannel] = None
    sender_name: Optional[str] = Field(default=None, max_length=120)
    incoming_message: str = Field(..., min_length=1, max_length=4000)
    draft_intent: str = Field(default="", max_length=4000)
    context: Optional[CommunicationContext] = None
    target_language: str = "auto"
    preserve_mixed_language: bool = False


class BridgeReturnPath(BaseModel):
    mode: Literal["extension_inject", "webhook_reply", "deep_link"]
    deep_link_url: Optional[str] = None
    summary: str


class BridgeWebhookResponse(BaseModel):
    channel: BridgeChannel
    sender_name: Optional[str] = None
    requires_user_confirmation: bool = True
    transform: TransformResponse
    return_path: BridgeReturnPath
