from ..config import Settings
from .anthropic_adapter import AnthropicAdapter
from .base import AIProviderAdapter
from .gemini import GeminiAdapter
from .mock import MockAdapter
from .openai_adapter import OpenAIAdapter


def create_provider(settings: Settings) -> AIProviderAdapter:
    choice = settings.ai_provider.lower()
    if choice == "mock":
        return MockAdapter()
    if (choice in ("auto", "gemini")) and settings.gemini_api_key:
        return GeminiAdapter(api_key=settings.gemini_api_key, model=settings.gemini_model)
    if (choice in ("auto", "groq")) and settings.groq_api_key:
        return OpenAIAdapter(
            api_key=settings.groq_api_key,
            model=settings.groq_model,
            endpoint_url="https://api.groq.com/openai/v1/chat/completions",
            provider_name="groq",
        )
    if (choice in ("auto", "openrouter")) and settings.openrouter_api_key:
        return OpenAIAdapter(
            api_key=settings.openrouter_api_key,
            model=settings.openrouter_model,
            endpoint_url="https://openrouter.ai/api/v1/chat/completions",
            provider_name="openrouter",
        )
    if (choice in ("auto", "openai")) and settings.openai_api_key:
        return OpenAIAdapter(api_key=settings.openai_api_key, model=settings.openai_model)
    if (choice in ("auto", "anthropic")) and settings.anthropic_api_key:
        return AnthropicAdapter(api_key=settings.anthropic_api_key, model=settings.anthropic_model)
    if (choice in ("auto", "huggingface")) and settings.hf_token:
        return OpenAIAdapter(
            api_key=settings.hf_token,
            model=settings.hf_model,
            endpoint_url="https://router.huggingface.co/v1/chat/completions",
            provider_name="huggingface",
        )
    if (choice in ("auto", "ollama")) and settings.ollama_base_url:
        base = settings.ollama_base_url.rstrip("/")
        return OpenAIAdapter(
            api_key="ollama",
            model=settings.ollama_model,
            endpoint_url=f"{base}/v1/chat/completions",
            provider_name="ollama",
        )
    return MockAdapter()
