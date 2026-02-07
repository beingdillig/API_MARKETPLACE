from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

class ApiKeyBase(BaseModel):
    """
    Base schema for API Key properties shared across creation and display.
    """
    name: str = Field(
        ..., 
        description="A descriptive name for the API key (e.g., 'Production Frontend')",
        min_length=1, 
        max_length=100
    )
    # Removed 'description' field as it does not exist in the ApiKey model.

class ApiKeyCreate(ApiKeyBase):
    """
    Schema for requesting a new API Key generation.
    Requires a valid subscription ID to associate the key with a specific API plan.
    """
    subscription_id: int = Field( # Changed type from UUID to int to match Subscription.id
        ..., 
        description="The unique identifier of the subscription this key will be bound to"
    )
    expires_at: Optional[datetime] = Field( # Added expires_at field to match ApiKey model
        None, 
        description="Optional timestamp when the API key will expire"
    )

class ApiKeyPublic(ApiKeyBase):
    """
    Schema for representing an API Key in public responses.
    Note: The full 'key' string is typically only returned once during the creation response.
    """
    id: UUID
    key_prefix: str = Field(
        ..., 
        description="The non-sensitive prefix of the key used for identification (e.g., 'ak_live_abc')"
    )
    # Removed 'key' field as it is not stored in the database model and should not be exposed in a public representation of an existing key.
    is_active: bool = Field(
        True, 
        description="Indicates if the key is currently valid for making requests"
    )
    created_at: datetime
    expires_at: Optional[datetime] = Field( # Added expires_at field to match ApiKey model
        None, 
        description="Timestamp when the API key will expire"
    )
    last_used_at: Optional[datetime] = Field(
        None, 
        description="Timestamp of the last successful request made using this key"
    )
    user_id: UUID = Field( # Added user_id field to match ApiKey model
        ...,
        description="The unique identifier of the user who owns this API key"
    )
    subscription_id: Optional[int] = Field( # Changed type from UUID to Optional[int] to match ApiKey model's nullable Integer FK
        None, 
        description="The unique identifier of the subscription this key is bound to"
    )

    model_config = ConfigDict(from_attributes=True)
