from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime
from uuid import UUID

# Naming Contract: UserBase, UserCreate, UserUpdate, UserPublic

class UserBase(BaseModel):
    """
    Base schema for User data, containing shared attributes used across 
    creation, update, and display schemas.
    """
    email: Optional[str] = Field(None, pattern=r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$', description="The user's email address", example="dev@example.com")
    username: Optional[str] = Field(None, description="Unique username for the platform", example="api_wizard")
    full_name: Optional[str] = Field(None, description="The user's full display name", example="Jane Doe")
    is_active: Optional[bool] = Field(True, description="Whether the user account is active")
    is_superuser: bool = Field(False, description="Whether the user has administrative privileges")

class UserCreate(UserBase):
    """
    Schema for creating a new user. Requires essential credentials.
    """
    email: str = Field(..., pattern=r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$', description="The user's email address")
    username: str = Field(..., min_length=3, max_length=50, description="Unique username")
    password: str = Field(..., min_length=8, description="User password (minimum 8 characters)")

class UserUpdate(UserBase):
    """
    Schema for updating an existing user. All fields are optional to allow partial updates.
    """
    password: Optional[str] = Field(None, min_length=8, description="New password if changing")

class UserPublic(UserBase):
    """
    Schema for public-facing user data. Includes system-generated fields like ID and timestamps.
    Used as the response model for API endpoints.
    """
    id: UUID = Field(..., description="Unique identifier for the user")
    created_at: datetime = Field(..., description="Timestamp when the user was created")
    updated_at: Optional[datetime] = Field(None, description="Timestamp of the last update")

    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": "123e4567-e89b-12d3-a456-426614174000",
                "email": "dev@example.com",
                "username": "api_wizard",
                "full_name": "Jane Doe",
                "is_active": True,
                "is_superuser": False,
                "created_at": "2023-10-27T10:00:00Z",
                "updated_at": "2023-10-27T12:00:00Z"
            }
        }
    )