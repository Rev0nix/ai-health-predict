"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import List
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv()


class Settings(BaseSettings):
    """Centralized settings for AI Health Predict."""

    app_name: str = "AI Health Predict"
    app_env: str = "development"
    debug: bool = False
    secret_key: str = "dev-insecure-change-in-production-ai-health-predict-key"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    database_url: str = "sqlite:///./ai_health_predict.db"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,https://rev0nix.github.io"
    )

    # AI Provider Configuration (Gemini preferred, OpenAI-compatible supported)
    ai_provider: str = "auto"  # auto | gemini | openai
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_base_url: str = "https://api.openai.com/v1"
    ai_timeout_seconds: float = 25.0

    # Google OAuth 2.0 Sign-In (public Client ID only; verified server-side)
    google_client_id: str = ""

    admin_email: str = "admin@aihealthpredict.local"
    admin_password: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> List[str]:
        """Return parsed list of allowed CORS origins."""
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
