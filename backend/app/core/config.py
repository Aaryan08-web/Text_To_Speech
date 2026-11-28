from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent  # .../backend
ENV_PATH = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    app_name: str = "Cadence API"
    environment: str = "development"
    frontend_origin: str = "http://localhost:3000"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/ai_audiobook"

    session_secret_key: str = "change-this-in-production"
    access_token_expire_minutes: int = 60 * 24 * 7
    cookie_name: str = "cadence_session"
    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-4-hydrogen"

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/v1/auth/google/callback"

    storage_root: str = "./storage"
    max_upload_size_mb: int = 50

    tts_provider: str = "unconfigured"

    model_config = SettingsConfigDict(
        env_file=[str(ENV_PATH), ".env"],
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
