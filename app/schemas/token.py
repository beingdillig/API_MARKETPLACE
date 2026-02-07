from pydantic import BaseModel
from typing import Optional


class Token(BaseModel):
    """
    Schema representing the authentication token response returned to the client.
    Follows the OAuth2 standard for token responses.
    """
    access_token: str
    token_type: str
    expires_in: Optional[int] = None
    refresh_token: Optional[str] = None

    model_config = {
        "json_schema_extra": {
            "example": {
                "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                "token_type": "bearer",
                "expires_in": 3600
            }
        }
    }


class TokenData(BaseModel):
    """
    Schema representing the internal data structure of the decoded JWT payload.
    Used for dependency injection and authorization checks.
    """
    user_id: Optional[str] = None
    username: Optional[str] = None
    scopes: list[str] = []

    model_config = {
        "json_schema_extra": {
            "example": {
                "user_id": "550e8400-e29b-41d4-a716-446655440000",
                "username": "johndoe",
                "scopes": ["read:api", "write:api"]
            }
        }
    }
