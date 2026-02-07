from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserPublic


class OrganizationBase(BaseModel):
    """
    Base schema for Organization data shared across different states.
    """
    name: str = Field(..., min_length=1, max_length=100, description="The display name of the organization")
    slug: str = Field(
        ..., 
        min_length=1, 
        max_length=100, 
        pattern=r"^[a-z0-9-]+$",
        description="Unique URL-friendly identifier (e.g., 'acme-corp')"
    )
    description: Optional[str] = Field(None, max_length=500, description="A brief description of the organization")
    website_url: Optional[str] = Field(None, description="The official website URL of the organization")
    avatar_url: Optional[str] = Field(None, description="URL to the organization's profile image")


class OrganizationCreate(OrganizationBase):
    """
    Schema for creating a new organization.
    """
    pass


class OrganizationUpdate(BaseModel):
    """
    Schema for updating an existing organization. All fields are optional.
    """
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    slug: Optional[str] = Field(None, min_length=1, max_length=100, pattern=r"^[a-z0-9-]+$")
    description: Optional[str] = Field(None, max_length=500)
    website_url: Optional[str] = None
    avatar_url: Optional[str] = None


class OrganizationPublic(OrganizationBase):
    """
    Schema for public-facing organization data, including metadata and ownership.
    """
    id: UUID
    owner_id: UUID
    is_verified: bool # Added missing field from Organization model
    created_at: datetime
    updated_at: datetime
    
    # Optional nested owner details if joined in the query
    owner: Optional[UserPublic] = None

    model_config = ConfigDict(from_attributes=True)
