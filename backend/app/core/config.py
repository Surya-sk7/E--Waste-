"""Application configuration loaded from environment variables (.env)."""

from functools import lru_cache
from typing import List, Optional, Union
from urllib.parse import quote_plus

from pydantic import Field, computed_field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized application settings backed by environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Application Metadata
    PROJECT_NAME: str = "EcoExchange AI API"
    PROJECT_DESCRIPTION: str = (
        "Backend API for EcoExchange AI — Circular E-Waste Marketplace, "
        "Recycler Verification, Logistics, and Impact Platform."
    )
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    # API Routing
    API_PREFIX: str = "/api"
    API_V1_PREFIX: str = "/api/v1"

    # CORS Origins (allows React/Vite frontend by default in development)
    BACKEND_CORS_ORIGINS: List[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Union[str, List[str]]) -> List[str]:
        """Support either comma-separated env strings or JSON arrays."""
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                import json

                parsed = json.loads(stripped)
                return [str(origin).strip() for origin in parsed if str(origin).strip()]
            return [origin.strip() for origin in stripped.split(",") if origin.strip()]
        return value

    # PostgreSQL Configuration (values come from .env; never hardcode credentials)
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = ""
    POSTGRES_DB: str = "ecoexchange_ai"
    DATABASE_URL: Optional[str] = None

    # SQLAlchemy Engine Options
    DB_ECHO: bool = False
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10

    # Security & JWT Authentication (values come from .env; never hardcode production secrets)
    SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    EMAIL_VERIFICATION_EXPIRE_HOURS: int = 24
    PASSWORD_RESET_EXPIRE_MINUTES: int = 30

    # Login Rate Limiting & Local Development Helpers
    LOGIN_RATE_LIMIT_ATTEMPTS: int = 5
    LOGIN_RATE_LIMIT_WINDOW_SECONDS: int = 300
    EXPOSE_AUTH_DEBUG_TOKENS: bool = False

    # Configurable Object / File Storage (local disk by default; swap adapter for S3/GCS)
    STORAGE_BACKEND: str = "local"
    LOCAL_UPLOAD_DIR: str = "uploads"
    PRIVATE_DOCUMENT_DIR: str = "private_documents"
    UPLOAD_URL_PREFIX: str = "/uploads"
    MAX_IMAGE_UPLOAD_BYTES: int = 5 * 1024 * 1024
    MAX_DOCUMENT_UPLOAD_BYTES: int = 10 * 1024 * 1024
    ALLOWED_IMAGE_CONTENT_TYPES: List[str] = Field(
        default_factory=lambda: ["image/jpeg", "image/png", "image/webp"]
    )
    ALLOWED_DOCUMENT_CONTENT_TYPES: List[str] = Field(
        default_factory=lambda: [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp",
        ]
    )

    # Google Gemini AI Configuration (stored strictly on backend via .env)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    GEMINI_API_BASE_URL: str = "https://generativelanguage.googleapis.com/v1beta"
    GEMINI_TIMEOUT_SECONDS: float = 12.0
    AI_RATE_LIMIT_ATTEMPTS: int = 20
    AI_RATE_LIMIT_WINDOW_SECONDS: int = 60

    # Configurable Environmental Impact Calculation Defaults
    IMPACT_DEFAULT_DIVERSION_RATE: float = 0.85
    IMPACT_CATEGORY_FACTOR_OVERRIDES: Optional[str] = None

    # SendGrid Email Notifications (keep secret in backend/.env)
    SENDGRID_API_KEY: str = ""
    SENDGRID_FROM_EMAIL: str = "no-reply@ecoexchange.ai"
    SENDGRID_FROM_NAME: str = "EcoExchange AI"
    SENDGRID_ENABLED: bool = False
    SENDGRID_TIMEOUT_SECONDS: float = 8.0

    @computed_field  # type: ignore[prop-decorator]
    @property
    def sqlalchemy_database_uri(self) -> str:
        """
        Return the active SQLAlchemy database URI.
        Uses DATABASE_URL when explicitly provided, otherwise builds a PostgreSQL URI.
        """
        if self.DATABASE_URL:
            return self.DATABASE_URL

        encoded_user = quote_plus(self.POSTGRES_USER)
        encoded_password = quote_plus(self.POSTGRES_PASSWORD)
        auth = f"{encoded_user}:{encoded_password}" if encoded_password else encoded_user
        return (
            f"postgresql+psycopg2://{auth}@{self.POSTGRES_SERVER}:"
            f"{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance so .env is parsed once per process."""
    return Settings()


settings = get_settings()
