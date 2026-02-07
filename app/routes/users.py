from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate, UserPublic
from app.schemas.common import PaginatedResponse
from app.security import get_password_hash
from app.dependencies import get_current_user
from app.exceptions import ResourceNotFound, ResourceConflict, AuthorizationError
from app.utils.pagination import paginate


router = APIRouter(prefix="/users", tags=["Users"])


@router.post(
    "/",
    response_model=UserPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new user",
    description="Registers a new user with a unique email address and returns their public profile."
)
async def create_user(
    user_in: UserCreate,
    db: AsyncSession = Depends(get_db)
) -> UserPublic:
    """Create a new user account."""
    # Check if user with this email already exists
    existing_user = await db.execute(select(User).filter(User.email == user_in.email))
    if existing_user.scalar_one_or_none():
        raise ResourceConflict(detail=f"User with email '{user_in.email}' already exists")

    hashed_password = get_password_hash(user_in.password)
    
    # Use dict(exclude_unset=True) to get only provided fields, then add hashed_password
    user_data = user_in.dict(exclude_unset=True)
    user_data["hashed_password"] = hashed_password
    user_data.pop("password") # Remove the plain password from the dict before passing to model

    db_user = User(**user_data) # Instantiate User model with provided data
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return UserPublic.from_orm(db_user)


@router.get(
    "/",
    response_model=PaginatedResponse[UserPublic],
    summary="Retrieve a list of users",
    description="Fetches a paginated list of all registered users. Requires authentication."
)
async def get_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Number of items per page")
) -> PaginatedResponse[UserPublic]:
    """Retrieve a list of all users with pagination."""
    # For simplicity, any authenticated user can view the list. 
    # In a real app, this might be restricted to admins.
    query = select(User).order_by(User.created_at.desc())
    return await paginate(db, query, page, page_size, UserPublic)


@router.get(
    "/me",
    response_model=UserPublic,
    summary="Get current user's profile",
    description="Retrieves the profile of the currently authenticated user."
)
async def get_current_user_profile(
    current_user: User = Depends(get_current_user)
) -> UserPublic:
    """Get the profile of the currently authenticated user."""
    return UserPublic.from_orm(current_user)


@router.get(
    "/{user_id}",
    response_model=UserPublic,
    summary="Retrieve a user by ID",
    description="Fetches a specific user's public profile by their unique ID. Requires authentication."
)
async def get_user(
    user_id: UUID, # Changed from int to UUID to match User model's primary key type
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> UserPublic:
    """Retrieve a single user by their ID."""
    result = await db.execute(select(User).filter(User.id == user_id))
    db_user = result.scalar_one_or_none()
    if not db_user:
        raise ResourceNotFound(detail=f"User with ID {user_id} not found")
    return UserPublic.from_orm(db_user)


@router.put(
    "/{user_id}",
    response_model=UserPublic,
    summary="Update a user's profile",
    description="Updates an existing user's profile information. Users can only update their own profile. Requires authentication."
)
async def update_user(
    user_id: UUID, # Changed from int to UUID to match User model's primary key type
    user_in: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> UserPublic:
    """Update an existing user's profile."""
    # current_user.id is UUID, user_id is now UUID, comparison is correct
    if current_user.id != user_id:
        raise AuthorizationError(detail="Not authorized to update this user's profile")

    result = await db.execute(select(User).filter(User.id == user_id))
    db_user = result.scalar_one_or_none()
    if not db_user:
        raise ResourceNotFound(detail=f"User with ID {user_id} not found")

    update_data = user_in.dict(exclude_unset=True)
    if "password" in update_data and update_data["password"]:
        update_data["hashed_password"] = get_password_hash(update_data.pop("password"))
    
    # Prevent changing email if it already exists and is different from current
    if "email" in update_data and update_data["email"] != db_user.email:
        existing_user_with_new_email = await db.execute(select(User).filter(User.email == update_data["email"])) 
        if existing_user_with_new_email.scalar_one_or_none():
            raise ResourceConflict(detail=f"Email '{update_data['email']}' is already taken")

    for key, value in update_data.items():
        setattr(db_user, key, value)

    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return UserPublic.from_orm(db_user)


@router.delete(
    "/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a user",
    description="Deletes a user account. Users can only delete their own profile. Requires authentication."
)
async def delete_user(
    user_id: UUID, # Changed from int to UUID to match User model's primary key type
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> None:
    """Delete a user account."""
    # current_user.id is UUID, user_id is now UUID, comparison is correct
    if current_user.id != user_id:
        raise AuthorizationError(detail="Not authorized to delete this user's profile")

    result = await db.execute(select(User).filter(User.id == user_id))
    db_user = result.scalar_one_or_none()
    if not db_user:
        raise ResourceNotFound(detail=f"User with ID {user_id} not found")

    await db.delete(db_user)
    await db.commit()