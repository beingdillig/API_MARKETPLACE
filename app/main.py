import contextlib
from typing import AsyncIterator

from fastapi import FastAPI, Request, Response, status
from fastapi.exceptions import HTTPException as StarletteHTTPException
from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings
from app.database import engine # Assuming 'engine' is exported from app.database for metadata operations
from app.models.base import Base # Assuming 'Base' is the declarative base for SQLAlchemy models
from app.exceptions import BaseAppException # Custom base exception

# Import routers
from app.routes import health as health_router
from app.routes import auth as auth_router
from app.routes import users as users_router
from app.routes import organizations as organizations_router
from app.routes import api_repositories as api_repositories_router
from app.routes import api_discovery as api_discovery_router
from app.routes import subscriptions as subscriptions_router
from app.routes import api_keys as api_keys_router
from app.routes import usage_logs as usage_logs_router

# Load application settings
settings = Settings()

# Extract project name and description from the manifest for FastAPI app
# The manifest's "project_name" field is actually the full description.
# We'll use a concise title and the full text as description.
APP_TITLE = "API Marketplace"
APP_DESCRIPTION = """
Build an open-source API marketplace similar to GitHub, but for APIs.

Developers and organizations should be able to publish APIs as repositories with documentation, versioning, and metadata. Users should discover APIs, subscribe to them, generate API keys, and track usage.

Core requirements:
- Auth with users and organizations
- API repositories with versions (OpenAPI specs, README-style docs)
- Public API discovery (search, tags)
- API subscriptions (free tier + paid-ready design)
- API key management and basic usage analytics
- Open-source collaboration (issues, contributions, versioned releases)

Tech expectations:
- FastAPI backend (async, modular, PostgreSQL, JWT)
- React + TypeScript frontend
- Production-ready, extensible, open-source friendly architecture

This is a complete end-to-end system.
"""
APP_VERSION = "1.0.0" # Using a default version as "latest_stable" is not a semantic version.

@contextlib.asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """
    Context manager for managing the lifespan of the FastAPI application.
    Handles startup and shutdown events, including database table creation.
    """
    print("Application startup...")

    # Database initialization (create tables if in development/testing)
    # This assumes 'engine' is an AsyncEngine and 'Base' is the declarative base.
    # In a production environment, migrations (e.g., Alembic) would be used instead.
    if settings.APP_ENV in ["development", "testing"]:
        print("Creating database tables (development/testing environment)...")
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        print("Database tables created.")

    yield  # Application is running

    print("Application shutdown...")
    # Close database connections gracefully
    await engine.dispose()

# Initialize FastAPI application
app = FastAPI(
    title=APP_TITLE,
    description=APP_DESCRIPTION,
    version=APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# --- Exception Handlers ---
@app.exception_handler(BaseAppException)
async def base_app_exception_handler(request: Request, exc: BaseAppException):
    """
    Handles custom application exceptions (e.g., AuthenticationError, ResourceNotFound).
    Returns a JSON response with the exception detail and appropriate status code.
    """
    return Response(
        content=exc.detail,
        status_code=exc.status_code,
        media_type="application/json"
    )

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """
    Handles FastAPI's built-in HTTPException (e.g., validation errors, 404 for non-existent routes).
    Returns a JSON response with the exception detail and status code.
    """
    return Response(
        content=exc.detail,
        status_code=exc.status_code,
        media_type="application/json"
    )

@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    """
    Handles SQLAlchemy errors, providing a generic 500 Internal Server Error response.
    Logs the full exception for debugging purposes.
    """
    print(f"SQLAlchemy Error: {exc}") # Log the full exception for debugging
    return Response(
        content="Internal Server Error: A database operation failed.",
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        media_type="application/json"
    )

# --- Include Routers ---
# Each router groups related endpoints under a specific prefix and tag.
app.include_router(health_router.router)
app.include_router(auth_router.router)
app.include_router(users_router.router)
app.include_router(organizations_router.router)
app.include_router(api_repositories_router.router)
app.include_router(api_discovery_router.router)
app.include_router(subscriptions_router.router)
app.include_router(api_keys_router.router)
app.include_router(usage_logs_router.router)
