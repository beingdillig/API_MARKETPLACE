from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from datetime import timedelta

from app.database import get_db
from app.models.user import User
from app.models.organization import Organization
from app.schemas.user import UserCreate, UserPublic
from app.schemas.organization import OrganizationCreate, OrganizationPublic
from app.schemas.token import Token
from app.security import get_password_hash, verify_password, create_access_token
from app.exceptions import AuthenticationError, ResourceConflict
from app.config import Settings

# NAMING CONTRACT: router
router = APIRouter(prefix="/auth", tags=["Authentication"])

# Load settings for token expiration
settings = Settings()

# NAMING CONTRACT: register_user
@router.post(
    "/register/user",
    response_model=UserPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
    description="Creates a new user account with a unique email and hashed password."
)
async def register_user(
    user_in: UserCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Registers a new user in the system.

    Args:
        user_in (UserCreate): The user data for registration.
        db (AsyncSession): The database session.

    Returns:
        UserPublic: The newly created user's public information.

    Raises:
        ResourceConflict: If a user with the provided email or username already exists.
    """
    # NOTE: The provided UserCreate schema (class UserCreate(UserBase):) is empty and inherits UserBase.
    # UserBase does not include a 'password' field, which is essential for user registration.
    # It also makes 'username' and 'email' optional. For this endpoint to function correctly
    # without runtime errors, UserCreate must be extended to include 'password: str'
    # and 'username: str', 'email: EmailStr' should be explicitly required for creation.
    # The fix below assumes these fields will be present in the UserCreate object at runtime.

    # Check if user with this email already exists
    result = await db.execute(select(User).filter(User.email == user_in.email))
    existing_user_by_email = result.scalar_one_or_none()
    if existing_user_by_email:
        raise ResourceConflict(detail="User with this email already exists")

    # Check if user with this username already exists (username is unique in User model)
    result = await db.execute(select(User).filter(User.username == user_in.username))
    existing_user_by_username = result.scalar_one_or_none()
    if existing_user_by_username:
        raise ResourceConflict(detail="User with this username already exists")

    # Assuming user_in.password exists due to an intended UserCreate schema extension
    hashed_password = get_password_hash(user_in.password)
    db_user = User(
        email=user_in.email,
        username=user_in.username, # User model requires username (nullable=False)
        hashed_password=hashed_password,
        full_name=user_in.full_name # User model has full_name, not first_name/last_name
    )
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return UserPublic.from_orm(db_user)

# NAMING CONTRACT: register_organization
@router.post(
    "/register/organization",
    response_model=OrganizationPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new organization",
    description="Creates a new organization account with a unique name and slug."
)
async def register_organization(
    org_in: OrganizationCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    Registers a new organization in the system.

    Args:
        org_in (OrganizationCreate): The organization data for registration.
        db (AsyncSession): The database session.

    Returns:
        OrganizationPublic: The newly created organization's public information.

    Raises:
        ResourceConflict: If an organization with the provided name or slug already exists.
    """
    # Check if organization with this name already exists
    result = await db.execute(select(Organization).filter(Organization.name == org_in.name))
    existing_org_by_name = result.scalar_one_or_none()
    if existing_org_by_name:
        raise ResourceConflict(detail="Organization with this name already exists")

    # Check if organization with this slug already exists (slug is unique in Organization model)
    result = await db.execute(select(Organization).filter(Organization.slug == org_in.slug))
    existing_org_by_slug = result.scalar_one_or_none()
    if existing_org_by_slug:
        raise ResourceConflict(detail="Organization with this slug already exists")

    db_org = Organization(
        name=org_in.name,
        slug=org_in.slug, # Organization model requires slug (nullable=False)
        description=org_in.description,
        website_url=org_in.website_url, # Add website_url from schema
        avatar_url=org_in.avatar_url # Add avatar_url from schema
    )
    db.add(db_org)
    await db.commit()
    await db.refresh(db_org)
    return OrganizationPublic.from_orm(db_org)

# NAMING CONTRACT: login_for_access_token
@router.post(
    "/token",
    response_model=Token,
    summary="Authenticate user and get access token",
    description="Authenticates a user with email and password, returning a JWT access token."
)
async def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    """
    Authenticates a user and issues a JWT access token.

    Args:
        form_data (OAuth2PasswordRequestForm): OAuth2 form data containing username (email) and password.
        db (AsyncSession): The database session.

    Returns:
        Token: An object containing the access token and token type.

    Raises:
        AuthenticationError: If the email or password is incorrect.
    """
    result = await db.execute(select(User).filter(User.email == form_data.username))
    user = result.scalar_one_or_none()

    if not user or not verify_password(form_data.password, user.hashed_password):
        raise AuthenticationError(detail="Incorrect email or password")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": str(user.id), # Use user ID as subject, convert UUID to string for JWT payload
            "username": user.username, # Include username for TokenData schema to be populated
            "scopes": [] # Add scopes, e.g., based on user roles or permissions, for TokenData schema
        }, 
        expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}
