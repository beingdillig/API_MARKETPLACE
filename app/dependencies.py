from typing import AsyncGenerator, Optional
from fastapi import Depends, HTTPException, status, Header, Security
from fastapi.security import OAuth2PasswordBearer, APIKeyHeader
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from jose import JWTError, jwt

from app.config import Settings
from app.database import get_db
from app.models.user import User
from app.models.organization import Organization
from app.models.api_key import ApiKey
from app.schemas.token import TokenData
from app.security import verify_access_token

# OAuth2 scheme for JWT authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# API Key scheme for external API access
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)

async def get_current_user(
    db: AsyncSession = Depends(get_db),
    token: str = Depends(oauth2_scheme)
) -> User:
    """
    Validates the JWT token and returns the current authenticated user.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    token_data = verify_access_token(token)
    if token_data is None or token_data.username is None:
        raise credentials_exception

    result = await db.execute(select(User).where(User.email == token_data.username))
    user = result.scalars().first()

    if user is None:
        raise credentials_exception
    return user

async def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Ensures the authenticated user is active.
    """
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user

async def get_current_organization(
    x_organization_id: Optional[str] = Header(None, alias="X-Organization-ID"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
) -> Organization:
    """
    Retrieves the organization context based on the X-Organization-ID header.
    Verifies that the current user is a member of the organization.
    """
    if not x_organization_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="X-Organization-ID header is required for this operation"
        )

    result = await db.execute(
        select(Organization).where(Organization.id == x_organization_id)
    )
    organization = result.scalars().first()

    if not organization:
        raise HTTPException(status_code=404, detail="Organization not found")

    # Check if user belongs to the organization
    # This assumes a relationship or a helper method exists on the User model
    # For this implementation, we check if the user is in the organization's users list
    # (Logic depends on the specific many-to-many implementation in models)
    is_member = await organization.has_member(current_user.id, db)
    if not is_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not a member of this organization"
        )

    return organization

async def get_current_active_organization(
    organization: Organization = Depends(get_current_organization)
) -> Organization:
    """
    Ensures the retrieved organization is active/verified.
    """
    if hasattr(organization, 'is_active') and not organization.is_active:
        raise HTTPException(status_code=400, detail="Inactive organization")
    return organization

async def get_current_active_api_key(
    api_key_value: str = Security(api_key_header),
    db: AsyncSession = Depends(get_db)
) -> ApiKey:
    """
    Validates an API key provided in the X-API-Key header.
    Used for external developers consuming APIs hosted on the marketplace.
    """
    if not api_key_value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="API Key missing"
        )

    result = await db.execute(
        select(ApiKey).where(ApiKey.key == api_key_value)
    )
    api_key = result.scalars().first()

    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid API Key"
        )

    if not api_key.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="API Key is inactive or revoked"
        )

    return api_key