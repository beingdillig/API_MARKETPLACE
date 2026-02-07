from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


class SubscriptionBase(BaseModel):
    """
    Base schema for API subscriptions containing shared attributes.
    """
    plan_name: str = Field(..., description="The name of the subscription plan (e.g., 'free', 'pro', 'enterprise')")


class SubscriptionCreate(SubscriptionBase):
    """
    Schema for creating a new API subscription.
    """
    api_repository_id: UUID = Field(..., description="The unique identifier of the API repository being subscribed to")
    organization_id: Optional[UUID] = Field(None, description="The unique identifier of the organization subscribing, if applicable")


class SubscriptionUpdate(BaseModel):
    """
    Schema for updating an existing subscription, such as changing plans or status.
    """
    plan_name: Optional[str] = Field(None, description="Update the subscription plan name")
    status: Optional[str] = Field(None, description="Update the subscription status (e.g., 'active', 'cancelled', 'past_due')")


class SubscriptionPublic(SubscriptionBase):
    """
    Schema for representing a subscription in public API responses.
    Includes system-generated metadata.
    """
    id: UUID = Field(..., description="The unique identifier of the subscription")
    user_id: UUID = Field(..., description="The unique identifier of the user who owns the subscription")
    organization_id: Optional[UUID] = Field(None, description="The unique identifier of the organization, if applicable")
    api_repository_id: UUID = Field(..., description="The unique identifier of the subscribed API repository")
    status: str = Field(..., description="The current status of the subscription")
    created_at: datetime = Field(..., description="The timestamp when the subscription was created")
    updated_at: datetime = Field(..., description="The timestamp when the subscription was last updated")

    model_config = ConfigDict(from_attributes=True)
