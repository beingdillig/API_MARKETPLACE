from typing import List, Optional
from uuid import UUID # Added import for UUID type

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.database import get_db
from app.models.user import User
from app.models.organization import Organization
from app.schemas.organization import OrganizationCreate, OrganizationUpdate, OrganizationPublic
from app.schemas.common import PaginatedResponse
from app.dependencies import get_current_user
from app.exceptions import ResourceNotFound, ResourceConflict, AuthorizationError
from app.utils.pagination import paginate


router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.post(
    "/",
    response_model=OrganizationPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new organization",
    description="Allows an authenticated user to create a new organization. The creating user becomes the owner."
)
async def create_organization(
    org_in: OrganizationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> OrganizationPublic:
    """
    Creates a new organization.

    - **name**: Unique name for the organization.
    - **description**: Optional description for the organization.
    - **is_public**: Whether the organization's profile is publicly visible (default: True).

    The authenticated user who makes the request will be set as the owner of the new organization.
    Raises `ResourceConflict` if an organization with the same name or slug already exists.
    """
    # Check if an organization with the same name already exists
    name_result = await db.execute(select(Organization).filter(Organization.name == org_in.name))
    existing_organization_by_name = name_result.scalar_one_or_none()
    if existing_organization_by_name:
        raise ResourceConflict(detail=f"Organization with name '{org_in.name}' already exists")

    # Check if an organization with the same slug already exists
    slug_result = await db.execute(select(Organization).filter(Organization.slug == org_in.slug))
    existing_organization_by_slug = slug_result.scalar_one_or_none()
    if existing_organization_by_slug:
        raise ResourceConflict(detail=f"Organization with slug '{org_in.slug}' already exists")

    db_organization = Organization(**org_in.model_dump(), owner_id=current_user.id) # Pydantic v2: .dict() -> .model_dump()
    db.add(db_organization)
    await db.commit()
    await db.refresh(db_organization)
    return OrganizationPublic.model_validate(db_organization) # Pydantic v2: .from_orm() -> .model_validate()


@router.get(
    "/",
    response_model=PaginatedResponse[OrganizationPublic],
    summary="Retrieve a list of organizations",
    description="Retrieves a paginated list of all organizations. Can be filtered or searched in future iterations."
)
async def get_organizations(
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Number of items per page"),
    db: AsyncSession = Depends(get_db)
) -> PaginatedResponse[OrganizationPublic]:
    """
    Retrieves a paginated list of organizations.

    - **page**: The page number to retrieve (default: 1).
    - **size**: The number of organizations per page (default: 10, max: 100).
    """
    query = select(Organization)
    return await paginate(query, db, page, size, OrganizationPublic)


@router.get(
    "/{organization_id}",
    response_model=OrganizationPublic,
    summary="Retrieve a specific organization by ID",
    description="Retrieves the public profile of a specific organization by its unique ID."
)
async def get_organization(
    organization_id: UUID, # Changed type from int to UUID
    db: AsyncSession = Depends(get_db)
) -> OrganizationPublic:
    """
    Retrieves a specific organization by its ID.

    - **organization_id**: The unique UUID ID of the organization.

    Raises `ResourceNotFound` if the organization does not exist.
    """
    result = await db.execute(select(Organization).filter(Organization.id == organization_id))
    db_organization = result.scalar_one_or_none()
    if db_organization is None:
        raise ResourceNotFound(detail=f"Organization with ID {organization_id} not found")
    return OrganizationPublic.model_validate(db_organization) # Pydantic v2: .from_orm() -> .model_validate()


@router.put(
    "/{organization_id}",
    response_model=OrganizationPublic,
    summary="Update an organization's profile",
    description="Allows an organization owner to update their organization's profile details."
)
async def update_organization(
    organization_id: UUID, # Changed type from int to UUID
    org_in: OrganizationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> OrganizationPublic:
    """
    Updates an existing organization's profile.

    - **organization_id**: The unique UUID ID of the organization to update.
    - **name**: (Optional) New unique name for the organization.
    - **description**: (Optional) New description for the organization.
    - **is_public**: (Optional) New public visibility status.

    Requires the authenticated user to be the owner of the organization.
    Raises `ResourceNotFound` if the organization does not exist.
    Raises `AuthorizationError` if the current user is not the owner.
    Raises `ResourceConflict` if the new name or slug conflicts with an existing organization.
    """
    result = await db.execute(select(Organization).filter(Organization.id == organization_id))
    db_organization = result.scalar_one_or_none()
    if db_organization is None:
        raise ResourceNotFound(detail=f"Organization with ID {organization_id} not found")

    if db_organization.owner_id != current_user.id:
        raise AuthorizationError(detail="Not authorized to update this organization")

    update_data = org_in.model_dump(exclude_unset=True) # Pydantic v2: .dict() -> .model_dump()

    if "name" in update_data and update_data["name"] != db_organization.name:
        # Check for name conflict if name is being changed
        existing_name_org_result = await db.execute(
            select(Organization).filter(Organization.name == update_data["name"])
        )
        existing_name_org = existing_name_org_result.scalar_one_or_none()
        if existing_name_org and existing_name_org.id != organization_id:
            raise ResourceConflict(detail=f"Organization with name '{update_data['name']}' already exists")

    if "slug" in update_data and update_data["slug"] != db_organization.slug:
        # Check for slug conflict if slug is being changed
        existing_slug_org_result = await db.execute(
            select(Organization).filter(Organization.slug == update_data["slug"])
        )
        existing_slug_org = existing_slug_org_result.scalar_one_or_none()
        if existing_slug_org and existing_slug_org.id != organization_id:
            raise ResourceConflict(detail=f"Organization with slug '{update_data['slug']}' already exists")

    for key, value in update_data.items():
        setattr(db_organization, key, value)

    db.add(db_organization)
    await db.commit()
    await db.refresh(db_organization)
    return OrganizationPublic.model_validate(db_organization) # Pydantic v2: .from_orm() -> .model_validate()


@router.delete(
    "/{organization_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an organization",
    description="Allows an organization owner to delete their organization. This action is irreversible."
)
async def delete_organization(
    organization_id: UUID, # Changed type from int to UUID
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> None:
    """
    Deletes an organization.

    - **organization_id**: The unique UUID ID of the organization to delete.

    Requires the authenticated user to be the owner of the organization.
    Raises `ResourceNotFound` if the organization does not exist.
    Raises `AuthorizationError` if the current user is not the owner.
    """
    result = await db.execute(select(Organization).filter(Organization.id == organization_id))
    db_organization = result.scalar_one_or_none()
    if db_organization is None:
        raise ResourceNotFound(detail=f"Organization with ID {organization_id} not found")

    if db_organization.owner_id != current_user.id:
        raise AuthorizationError(detail="Not authorized to delete this organization")

    await db.delete(db_organization)
    await db.commit()


@router.get(
    "/{organization_id}/me",
    response_model=OrganizationPublic,
    summary="Retrieve an organization profile owned by the current user",
    description="Retrieves the profile of a specific organization, ensuring the authenticated user is its owner."
)
async def get_current_organization_profile(
    organization_id: UUID, # Changed type from int to UUID
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> OrganizationPublic:
    """
    Retrieves the profile of an organization, specifically verifying that the current authenticated user is its owner.
    This endpoint provides an owner-centric view of an organization's profile.

    - **organization_id**: The unique UUID ID of the organization.

    Raises `ResourceNotFound` if the organization does not exist.
    Raises `AuthorizationError` if the current user is not the owner of the organization.
    """
    result = await db.execute(select(Organization).filter(Organization.id == organization_id))
    db_organization = result.scalar_one_or_none()
    if db_organization is None:
        raise ResourceNotFound(detail=f"Organization with ID {organization_id} not found")

    if db_organization.owner_id != current_user.id:
        raise AuthorizationError(detail="Not authorized to view this organization's profile as owner")

    return OrganizationPublic.model_validate(db_organization) # Pydantic v2: .from_orm() -> .model_validate()