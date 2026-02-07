from typing import Optional
from pydantic_settings import BaseSettings
from pydantic import ConfigDict

class Settings(BaseSettings):
    """
    Application settings and configuration management using Pydantic.
    Loads environment variables from a .env file or the system environment.
    """

    # Project Metadata
    PROJECT_NAME: str = "API Marketplace"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"

    # Server Configuration
    APP_ENV: str = "development"
    APP_PORT: int = 8000

    # Database Configuration
    DATABASE_URL: str = "sqlite:///./api_marketplace.db"

    # Security & Authentication
    SECRET_KEY: str = "your-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Cloud Storage (Optional - for OpenAPI specs or README assets)
    CLOUD_STORAGE_BUCKET: Optional[str] = None
    CLOUD_STORAGE_REGION: Optional[str] = None

    # Email Service (Optional - for user verification/notifications)
    EMAIL_SERVICE_API_KEY: Optional[str] = None
    EMAIL_FROM_ADDRESS: Optional[str] = "noreply@apimarketplace.com"

    # Payment Gateway (Stripe Integration)
    STRIPE_SECRET_KEY: Optional[str] = None
    STRIPE_WEBHOOK_SECRET: Optional[str] = None

    # Pydantic Configuration
    model_config = ConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore"
    )

def get_settings() -> Settings:
    return Settings()

# Instantiate settings to be used across the application
settings = get_settings()