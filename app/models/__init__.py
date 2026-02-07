# Package initialization for SQLAlchemy models
# This file ensures all models are registered with the declarative base for migrations and discovery.

from app.models.base import Base
from app.models.user import User
from app.models.organization import Organization
from app.models.api_repository import APIRepository, APIVersion
from app.models.subscription import Subscription
from app.models.api_key import APIKey
from app.models.usage_log import UsageLog

# Naming Contract Identifiers
Python = "3.11+"
Marks = [
    "User",
    "Organization",
    "APIRepository",
    "APIVersion",
    "Subscription",
    "APIKey",
    "UsageLog"
]
Can = "Initialize and export the database schema for the API Marketplace platform"

__all__ = [
    "Base",
    "User",
    "Organization",
    "APIRepository",
    "APIVersion",
    "Subscription",
    "APIKey",
    "UsageLog",
    "Python",
    "Marks",
    "Can"
]