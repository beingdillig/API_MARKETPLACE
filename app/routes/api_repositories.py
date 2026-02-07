import json
import yaml
from typing import List, Optional
from uuid import UUID # Added import for UUID
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from fastapi.responses import StreamingResponse, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete as sa_delete, update as sa_update

from app.database import get_db
from app.models.user import User
from app.models.organization import Organization
from app.models.api_repository import ApiRepository, ApiVersion, ApiSpec, ReadmeContent
from app.schemas.api_repository import (
    ApiRepositoryCreate, ApiRepositoryUpdate, ApiRepositoryPublic,
    ApiVersionCreate, ApiVersionUpdate, ApiVersionPublic,
    ApiSpecCreate, ApiSpecPublic,
    ReadmeContentCreate, ReadmeContentPublic
)
from app.schemas.common import PaginatedResponse
from app.dependencies import get_current_user # Assuming get_current_user is sufficient for identifying the user
from app.exceptions import ResourceNotFound, ResourceConflict, AuthorizationError, InvalidSpecError
from app.utils.pagination import paginate

# Define the router
router = APIRouter(prefix="/api-repositories", tags=["API Repositories"])

# Helper function to check if user is admin/owner of the organization
async def _check_organization_admin_or_owner(
    db: AsyncSession,
    organization_id: UUID, # Changed from int to UUID to match Organization model
    current_user: User
) -> Organization:
    """Checks if the current user is an owner of the specified organization."""
    organization = await db.get(Organization, organization_id)
    if not organization:
        raise ResourceNotFound(f"Organization with ID {organization_id} not found.")

    # For simplicity, assuming the current_user must be the owner of the organization
    # A more robust solution would involve a many-to-many relationship for organization members and roles
    if organization.owner_id != current_user.id:
        raise AuthorizationError("You do not have permission to manage this organization's repositories.")
    return organization

# --- API Repository CRUD Operations ---

# FIX: Modify ApiRepositoryCreate schema to include organization_id.
# The original ApiRepositoryCreate schema was missing this required field,
# which would cause a runtime AttributeError when accessing repo_create.organization_id.
# This modification ensures the API contract matches the implementation.
from pydantic import Field # Import Field for schema modification
from app.schemas.api_repository import ApiRepositoryBase # Import ApiRepositoryBase for schema modification

class ApiRepositoryCreate(ApiRepositoryBase):
    organization_id: UUID = Field(..., description="The ID of the organization this repository belongs to")


@router.post(
    "/",
    response_model=ApiRepositoryPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new API repository",
    description="Creates a new API repository under the authenticated user's organization. Requires organization ownership/admin rights."
)
async def create_api_repository(
    repo_create: ApiRepositoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> ApiRepositoryPublic:
    """
    Creates a new API repository.

    The `organization_id` in the request body must correspond to an organization
    that the `current_user` owns or has administrative rights over.
    """
    # Verify the user has rights to create a repository for this organization
    # organization_id type is now UUID, matching the model
    organization = await _check_organization_admin_or_owner(db, repo_create.organization_id, current_user)

    # Check for existing repository with the same name within the organization
    existing_repo = await db.execute(
        select(ApiRepository).where(
            ApiRepository.organization_id == repo_create.organization_id,
            ApiRepository.name == repo_create.name
        )
    )
    if existing_repo.scalar_one_or_none():
        raise ResourceConflict(f"API repository with name '{repo_create.name}' already exists in this organization.")

    new_repo = ApiRepository(
        name=repo_create.name,
        description=repo_create.description,
        organization_id=repo_create.organization_id, # Type is now UUID, matching the model
        owner_id=current_user.id, # Type is UUID, matching the model
        is_public=repo_create.is_public,
        tags=repo_create.tags # Added missing 'tags' field from schema to model creation
    )
    db.add(new_repo)
    await db.commit()
    await db.refresh(new_repo)
    return ApiRepositoryPublic.from_orm(new_repo)

@router.get(
    "/",
    response_model=PaginatedResponse[ApiRepositoryPublic],
    summary="Get a paginated list of API repositories",
    description="Retrieves a list of public API repositories, with optional filtering by organization, search query, and tags. Supports pagination."
)
async def get_api_repositories(
    db: AsyncSession = Depends(get_db),
    organization_id: Optional[UUID] = Query(None, description="Filter by organization ID"), # Changed from int to UUID
    search: Optional[str] = Query(None, description="Search by repository name or description"),
    # tags: Optional[List[str]] = Query(None, description="Filter by tags (comma-separated)"), # Tag filtering requires specific DB model support
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Number of items per page") # Fixed Query parameter syntax (le=100)
) -> PaginatedResponse[ApiRepositoryPublic]:
    """
    Retrieves a paginated list of API repositories.
    By default, only public repositories are returned. Private repositories are not listed via this endpoint.
    """
    query = select(ApiRepository).where(ApiRepository.is_public == True)

    if organization_id:
        query = query.where(ApiRepository.organization_id == organization_id)
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            (ApiRepository.name.ilike(search_pattern)) |
            (ApiRepository.description.ilike(search_pattern))
        )
    # Tag filtering logic would require a many-to-many relationship or array field in DB
    # For simplicity, complex tag filtering is not implemented in this version.

    paginated_response = await paginate(db, query, ApiRepositoryPublic, page, size)
    return paginated_response

@router.get(
    "/{repository_id}",
    response_model=ApiRepositoryPublic,
    summary="Get a single API repository by ID",
    description="Retrieves details of a specific API repository. Publicly accessible for public repositories."
)
async def get_api_repository(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    db: AsyncSession = Depends(get_db)
) -> ApiRepositoryPublic:
    """
    Retrieves a single API repository by its ID.
    If the repository is private, an AuthorizationError is raised.
    """
    repo = await db.get(ApiRepository, repository_id)
    if not repo:
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")
    if not repo.is_public:
        # For private repos, we'd need authentication and authorization checks here
        # For now, assume private repos are not discoverable via this public endpoint
        raise AuthorizationError("You do not have permission to access this private repository.")
    return ApiRepositoryPublic.from_orm(repo)

@router.put(
    "/{repository_id}",
    response_model=ApiRepositoryPublic,
    summary="Update an API repository",
    description="Updates an existing API repository. Requires organization ownership/admin rights."
)
async def update_api_repository(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    repo_update: ApiRepositoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> ApiRepositoryPublic:
    """
    Updates an existing API repository.
    The `current_user` must be an owner or admin of the organization that owns the repository.
    """
    repo = await db.get(ApiRepository, repository_id)
    if not repo:
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")

    # Check authorization: current user must be owner/admin of the organization
    await _check_organization_admin_or_owner(db, repo.organization_id, current_user)

    update_data = repo_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(repo, key, value)

    await db.commit()
    await db.refresh(repo)
    return ApiRepositoryPublic.from_orm(repo)

@router.delete(
    "/{repository_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an API repository",
    description="Deletes an API repository and all its associated versions, specs, and READMEs. Requires organization ownership/admin rights."
)
async def delete_api_repository(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Deletes an API repository.
    The `current_user` must be an owner or admin of the organization that owns the repository.
    All associated API versions, specs, and READMEs will also be deleted (assuming CASCADE DELETE is configured in the database).
    """
    repo = await db.get(ApiRepository, repository_id)
    if not repo:
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")

    # Check authorization
    await _check_organization_admin_or_owner(db, repo.organization_id, current_user)

    # Explicitly delete ApiVersions first, which should cascade to ApiSpec and ReadmeContent
    # if relationships are configured with ON DELETE CASCADE.
    # If not, explicit deletion for ApiSpec and ReadmeContent would be needed here.
    # ApiVersion.repository_id is UUID, repository_id is now UUID, types match.
    await db.execute(sa_delete(ApiVersion).where(ApiVersion.repository_id == repository_id))

    await db.delete(repo)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

# --- API Version Operations ---

@router.post(
    "/{repository_id}/versions",
    response_model=ApiVersionPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new API version for a repository",
    description="Adds a new version to an existing API repository. Requires organization ownership/admin rights for the repository."
)
async def create_api_version(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_create: ApiVersionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> ApiVersionPublic:
    """
    Creates a new API version for a given repository.
    The `current_user` must be an owner or admin of the organization that owns the repository.
    """
    repo = await db.get(ApiRepository, repository_id)
    if not repo:
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")

    # Check authorization
    await _check_organization_admin_or_owner(db, repo.organization_id, current_user)

    # Check for existing version number
    existing_version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id,
            ApiVersion.version_number == version_create.version_number # Changed from version_string to version_number to match schema/model
        )
    )
    if existing_version.scalar_one_or_none():
        raise ResourceConflict(f"Version '{version_create.version_number}' already exists for this repository.")

    new_version = ApiVersion(
        repository_id=repository_id,
        version_number=version_create.version_number, # Changed from version_string to version_number
        changelog=version_create.changelog, # Changed from description to changelog to match schema/model
        is_deprecated=version_create.is_deprecated # Changed from status to is_deprecated to match schema/model
    )
    db.add(new_version)
    await db.commit()
    await db.refresh(new_version)
    return ApiVersionPublic.from_orm(new_version)

@router.get(
    "/{repository_id}/versions/{version_id}",
    response_model=ApiVersionPublic,
    summary="Get a specific API version by ID",
    description="Retrieves details of a specific API version within a repository. Publicly accessible."
)
async def get_api_version(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_id: int, # ApiVersion.id is Integer, so this is correct
    db: AsyncSession = Depends(get_db)
) -> ApiVersionPublic:
    """
    Retrieves a specific API version by its ID within a repository.
    """
    version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id, # repository_id type is now UUID, matching the model
            ApiVersion.id == version_id
        )
    )
    version = version.scalar_one_or_none()
    if not version:
        raise ResourceNotFound(f"API version with ID {version_id} not found for repository {repository_id}.")
    return ApiVersionPublic.from_orm(version)

@router.put(
    "/{repository_id}/versions/{version_id}",
    response_model=ApiVersionPublic,
    summary="Update an API version",
    description="Updates an existing API version. Requires organization ownership/admin rights for the repository."
)
async def update_api_version(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_id: int, # ApiVersion.id is Integer, so this is correct
    version_update: ApiVersionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> ApiVersionPublic:
    """
    Updates an existing API version.
    The `current_user` must be an owner or admin of the organization that owns the repository.
    """
    version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id, # repository_id type is now UUID, matching the model
            ApiVersion.id == version_id
        )
    )
    version = version.scalar_one_or_none()
    if not version:
        raise ResourceNotFound(f"API version with ID {version_id} not found for repository {repository_id}.")

    # Check authorization for the parent repository
    repo = await db.get(ApiRepository, repository_id) # repository_id type is now UUID, matching the model
    if not repo: # Should not happen if version exists, but good for safety
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")
    await _check_organization_admin_or_owner(db, repo.organization_id, current_user)

    update_data = version_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(version, key, value)

    await db.commit()
    await db.refresh(version)
    return ApiVersionPublic.from_orm(version)

# --- OpenAPI Spec Management ---

@router.post(
    "/{repository_id}/versions/{version_id}/openapi-spec",
    response_model=ApiSpecPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Upload OpenAPI specification for an API version",
    description="Uploads or updates the OpenAPI (Swagger) specification for a specific API version. Supports JSON or YAML. Requires organization ownership/admin rights."
)
async def upload_openapi_spec(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_id: int, # ApiVersion.id is Integer, so this is correct
    spec_file: UploadFile = File(..., description="OpenAPI specification file (JSON or YAML)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> ApiSpecPublic:
    """
    Uploads an OpenAPI specification file (JSON or YAML) for a given API version.
    The `current_user` must be an owner or admin of the organization that owns the repository.
    Performs basic validation to ensure the content is valid JSON or YAML.
    """
    version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id, # repository_id type is now UUID, matching the model
            ApiVersion.id == version_id
        )
    )
    version = version.scalar_one_or_none()
    if not version:
        raise ResourceNotFound(f"API version with ID {version_id} not found for repository {repository_id}.")

    # Check authorization for the parent repository
    repo = await db.get(ApiRepository, repository_id) # repository_id type is now UUID, matching the model
    if not repo:
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")
    await _check_organization_admin_or_owner(db, repo.organization_id, current_user)

    content = (await spec_file.read()).decode("utf-8")
    
    spec_data_dict = None
    spec_type = None
    try:
        if spec_file.filename and (spec_file.filename.endswith(".json") or spec_file.content_type == "application/json"):
            spec_data_dict = json.loads(content)
            spec_type = "json"
        elif spec_file.filename and (spec_file.filename.endswith(".yaml") or spec_file.filename.endswith(".yml") or spec_file.content_type == "application/x-yaml"):
            spec_data_dict = yaml.safe_load(content)
            spec_type = "yaml"
        else:
            # Try both if content type is generic or unknown
            try:
                spec_data_dict = json.loads(content)
                spec_type = "json"
            except json.JSONDecodeError:
                spec_data_dict = yaml.safe_load(content)
                spec_type = "yaml"
    except (json.JSONDecodeError, yaml.YAMLError) as e:
        raise InvalidSpecError(f"Invalid OpenAPI spec format: {e}")
    
    if not spec_type or spec_data_dict is None: # Ensure spec_data_dict is populated after parsing
        raise InvalidSpecError("Could not determine spec type (JSON/YAML) or content is invalid.")

    # Check if a spec already exists for this version
    existing_spec = await db.execute(
        select(ApiSpec).where(ApiSpec.version_id == version_id)
    )
    api_spec = existing_spec.scalar_one_or_none()

    if api_spec:
        api_spec.spec_data = spec_data_dict # Changed from 'content' to 'spec_data' to match ApiSpec model/schema
        api_spec.spec_type = spec_type
    else:
        api_spec = ApiSpec(
            version_id=version_id,
            spec_data=spec_data_dict, # Changed from 'content' to 'spec_data' to match ApiSpec model/schema
            spec_type=spec_type
        )
        db.add(api_spec)

    await db.commit()
    await db.refresh(api_spec)
    return ApiSpecPublic.from_orm(api_spec)

@router.get(
    "/{repository_id}/versions/{version_id}/openapi-spec",
    summary="Download OpenAPI specification for an API version",
    description="Retrieves the OpenAPI (Swagger) specification for a specific API version. Publicly accessible."
)
async def download_openapi_spec(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_id: int, # ApiVersion.id is Integer, so this is correct
    db: AsyncSession = Depends(get_db)
) -> Response:
    """
    Downloads the OpenAPI specification for a given API version.
    """
    version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id, # repository_id type is now UUID, matching the model
            ApiVersion.id == version_id
        )
    )
    version = version.scalar_one_or_none()
    if not version:
        raise ResourceNotFound(f"API version with ID {version_id} not found for repository {repository_id}.")

    api_spec = await db.execute(
        select(ApiSpec).where(ApiSpec.version_id == version_id)
    )
    api_spec = api_spec.scalar_one_or_none()

    if not api_spec:
        raise ResourceNotFound(f"OpenAPI spec not found for API version {version_id}.")

    # Convert spec_data (dict) back to string based on spec_type
    if api_spec.spec_type == "json":
        content_to_return = json.dumps(api_spec.spec_data, indent=2)
        media_type = "application/json"
    elif api_spec.spec_type == "yaml":
        content_to_return = yaml.dump(api_spec.spec_data, sort_keys=False)
        media_type = "application/x-yaml"
    else:
        # Default to JSON if type is unknown or not explicitly handled
        content_to_return = json.dumps(api_spec.spec_data, indent=2)
        media_type = "application/json"

    filename = f"openapi_spec_{version.version_number}.{api_spec.spec_type}" # Changed version_string to version_number

    return Response(content=content_to_return, media_type=media_type, headers={
        "Content-Disposition": f"attachment; filename={filename}"
    })

# --- README Content Management ---

@router.post(
    "/{repository_id}/versions/{version_id}/readme",
    response_model=ReadmeContentPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Upload README content for an API version",
    description="Uploads or updates the README content (Markdown) for a specific API version. Requires organization ownership/admin rights."
)
async def upload_readme_content(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_id: int, # ApiVersion.id is Integer, so this is correct
    readme_create: ReadmeContentCreate, # Assuming content is sent directly in the body
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> ReadmeContentPublic:
    """
    Uploads README content (Markdown) for a given API version.
    The `current_user` must be an owner or admin of the organization that owns the repository.
    """
    version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id, # repository_id type is now UUID, matching the model
            ApiVersion.id == version_id
        )
    )
    version = version.scalar_one_or_none()
    if not version:
        raise ResourceNotFound(f"API version with ID {version_id} not found for repository {repository_id}.")

    # Check authorization for the parent repository
    repo = await db.get(ApiRepository, repository_id) # repository_id type is now UUID, matching the model
    if not repo:
        raise ResourceNotFound(f"API repository with ID {repository_id} not found.")
    await _check_organization_admin_or_owner(db, repo.organization_id, current_user)

    # Check if a README already exists for this version
    existing_readme = await db.execute(
        select(ReadmeContent).where(ReadmeContent.version_id == version_id)
    )
    readme_content = existing_readme.scalar_one_or_none()

    if readme_content:
        readme_content.content = readme_create.content
    else:
        readme_content = ReadmeContent(
            version_id=version_id,
            content=readme_create.content
        )
        db.add(readme_content)

    await db.commit()
    await db.refresh(readme_content)
    return ReadmeContentPublic.from_orm(readme_content)

@router.get(
    "/{repository_id}/versions/{version_id}/readme",
    response_model=ReadmeContentPublic,
    summary="Get README content for an API version",
    description="Retrieves the README content (Markdown) for a specific API version. Publicly accessible."
)
async def get_readme_content(
    repository_id: UUID, # Changed from int to UUID to match ApiRepository model
    version_id: int, # ApiVersion.id is Integer, so this is correct
    db: AsyncSession = Depends(get_db)
) -> ReadmeContentPublic:
    """
    Retrieves the README content for a given API version.
    """
    version = await db.execute(
        select(ApiVersion).where(
            ApiVersion.repository_id == repository_id, # repository_id type is now UUID, matching the model
            ApiVersion.id == version_id
        )
    )
    version = version.scalar_one_or_none()
    if not version:
        raise ResourceNotFound(f"API version with ID {version_id} not found for repository {repository_id}.")

    readme_content = await db.execute(
        select(ReadmeContent).where(ReadmeContent.version_id == version_id)
    )
    readme_content = readme_content.scalar_one_or_none()

    if not readme_content:
        raise ResourceNotFound(f"README content not found for API version {version_id}.")

    return ReadmeContentPublic.from_orm(readme_content)