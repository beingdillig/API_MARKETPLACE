from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_, func

from app.database import get_db
from app.models.api_repository import ApiRepository
from app.models.organization import Organization
from app.models.user import User
from app.schemas.api_repository import ApiRepositoryPublic
from app.schemas.common import PaginatedResponse
from app.utils.pagination import paginate
from app.exceptions import ResourceNotFound

# NAMING CONTRACT IDENTIFIERS
router = APIRouter(prefix="/apis", tags=["API Discovery"])

@router.get(
    "/discover",
    response_model=PaginatedResponse[ApiRepositoryPublic],
    summary="Discover public API repositories",
    description="Retrieve a paginated list of public API repositories, with optional filters by organization, owner, or tags."
)
async def discover_apis(
    db: AsyncSession = Depends(get_db),
    organization_id: Optional[UUID] = Query(None, description="Filter by organization ID"),
    owner_id: Optional[UUID] = Query(None, description="Filter by owner (user) ID"),
    tags: Optional[List[str]] = Query(None, description="Filter by tags (e.g., 'payment,utility'). Multiple tags can be provided."),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Number of items per page"),
) -> PaginatedResponse[ApiRepositoryPublic]:
    """
    Allows users to discover public API repositories.

    This endpoint provides a paginated list of API repositories that are marked as public.
    Results can be filtered by:
    - `organization_id`: To find APIs belonging to a specific organization.
    - `owner_id`: To find APIs owned by a specific user.
    - `tags`: To find APIs associated with one or more specific tags.
    """
    query = select(ApiRepository).where(ApiRepository.is_public == True)

    if organization_id:
        query = query.where(ApiRepository.organization_id == organization_id)
    if owner_id:
        query = query.where(ApiRepository.owner_id == owner_id)
    if tags:
        # Assuming ApiRepository.tags is an array of strings in PostgreSQL
        query = query.where(ApiRepository.tags.overlap(tags))

    return await paginate(db, query, ApiRepositoryPublic, page, size)


@router.get(
    "/search",
    response_model=PaginatedResponse[ApiRepositoryPublic],
    summary="Search public API repositories",
    description="Search public API repositories by name, description, tags, organization name, or owner username."
)
async def search_apis(
    db: AsyncSession = Depends(get_db),
    query: Optional[str] = Query(None, description="Search term for API name and description (case-insensitive)"),
    tags: Optional[List[str]] = Query(None, description="Filter by tags (e.g., 'payment,utility'). Multiple tags can be provided."),
    organization_name: Optional[str] = Query(None, description="Filter by organization name (case-insensitive)"),
    owner_username: Optional[str] = Query(None, description="Filter by owner username (case-insensitive)"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Number of items per page"),
) -> PaginatedResponse[ApiRepositoryPublic]:
    """
    Provides advanced search capabilities for public API repositories.

    This endpoint allows users to search for public API repositories using a combination of criteria:
    - `query`: A general search term that matches against the API repository's name or description.
    - `tags`: Filters repositories that have any of the specified tags.
    - `organization_name`: Filters repositories belonging to a specific organization by its name.
    - `owner_username`: Filters repositories owned by a specific user by their username.
    """
    base_query = select(ApiRepository).where(ApiRepository.is_public == True)

    conditions = []

    if query:
        search_pattern = f"%{query.lower()}%"
        conditions.append(
            or_(
                func.lower(ApiRepository.name).like(search_pattern),
                func.lower(ApiRepository.description).like(search_pattern)
            )
        )

    if tags:
        conditions.append(ApiRepository.tags.overlap(tags))

    if organization_name:
        # Join with Organization model to filter by organization name
        base_query = base_query.join(Organization, ApiRepository.organization_id == Organization.id)
        conditions.append(func.lower(Organization.name) == organization_name.lower())

    if owner_username:
        # Join with User model to filter by owner username
        base_query = base_query.join(User, ApiRepository.owner_id == User.id)
        conditions.append(func.lower(User.username) == owner_username.lower())

    if conditions:
        base_query = base_query.where(and_(*conditions))

    return await paginate(db, base_query, ApiRepositoryPublic, page, size)