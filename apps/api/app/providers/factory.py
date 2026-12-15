from ..config import Settings
from .anthropic_adapter import AnthropicAdapter
from .base import AIProviderAdapter
from .gemini import GeminiAdapter
from .mock import MockAdapter
from .openai_adapter import OpenAIAdapter


def create_provider(settings: Settings) -> AIProviderAdapter:
    choice = settings.ai_provider.lower()
    if choice == "gemini" and settings.gemini_api_key:
        return GeminiAdapter(api_key=settings.gemini_api_key, model=settings.gemini_model)
    if choice == "openai" and settings.openai_api_key:
        return OpenAIAdapter(api_key=settings.openai_api_key, model=settings.openai_model)
    if choice == "anthropic" and settings.anthropic_api_key:
        return AnthropicAdapter(api_key=settings.anthropic_api_key, model=settings.anthropic_model)
    return MockAdapter()
