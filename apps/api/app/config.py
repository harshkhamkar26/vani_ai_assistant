import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


def _default_db_url() -> str:
    env_url = os.getenv("DATABASE_URL")
    if env_url:
        return env_url
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/vani_dev.db"
    return "sqlite:///./vani_dev.db"


@dataclass(frozen=True)
class Settings:
    ai_provider: str = os.getenv("AI_PROVIDER", "mock").lower()
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "")
    openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    anthropic_api_key: str = os.getenv("ANTHROPIC_API_KEY", "")
    anthropic_model: str = os.getenv("ANTHROPIC_MODEL", "claude-3-5-haiku-latest")
    database_url: str = _default_db_url()
    jwt_secret: str = os.getenv("JWT_SECRET", "vani-local-dev-secret-change-in-prod")
    rate_limit_per_minute: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "30"))
    daily_free_limit: int = int(os.getenv("DAILY_FREE_LIMIT", "50"))
    allowed_origins: tuple[str, ...] = tuple(
        o.strip()
        for o in os.getenv(
            "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if o.strip()
    )


def get_settings() -> Settings:
    return Settings()
