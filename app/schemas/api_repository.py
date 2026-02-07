from datetime import datetime
from typing import List, Optional, Any, Dict
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserPublic
from app.schemas.organization import OrganizationPublic

# --- Readme Content Schemas ---

class ReadmeContentBase(BaseModel):
    """Base schema for README content."""
    content: str = Field(..., description="Markdown content for the API documentation")

class ReadmeContentCreate(ReadmeContentBase):
    """Schema for creating README content."""
    pass

class ReadmeContentPublic(ReadmeContentBase):
    """Schema for public README content display."""
    id: int  # Model `ReadmeContent.id` is Integer
    version_id: int  # Model `ReadmeContent.version_id` is Integer
    # `created_at` and `updated_at` are not present in the `ReadmeContent` model

    model_config = ConfigDict(from_attributes=True)

# --- API Spec Schemas ---

class ApiSpecBase(BaseModel):
    """Base schema for API specifications (OpenAPI, etc.)."""
    spec_type: str = Field("openapi", description="Type of specification (e.g., openapi, graphql)")
    spec_data: Dict[str, Any] = Field(..., description="The actual specification JSON/YAML data")

class ApiSpecCreate(ApiSpecBase):
    """Schema for creating an API specification."""
    pass

class ApiSpecPublic(ApiSpecBase):
    """Schema for public API specification display."""
    id: int  # Assuming ApiSpec.id is Integer, consistent with ReadmeContent
    version_id: int  # Assuming ApiSpec.version_id is Integer, consistent with ReadmeContent
    # `created_at` and `updated_at` are not present in the `ReadmeContent` model, assuming same for ApiSpec

    model_config = ConfigDict(from_attributes=True)

# --- API Version Schemas ---

class ApiVersionBase(BaseModel):
    """Base schema for API versions."""
    version_number: str = Field(..., description="Semantic version string (e.g., 1.0.0)")
    changelog: Optional[str] = Field(None, description="Description of changes in this version")
    is_deprecated: bool = Field(False, description="Whether this version is deprecated")

class ApiVersionCreate(ApiVersionBase):
    """Schema for creating a new API version with its spec and readme."""
    spec: ApiSpecCreate
    readme: ReadmeContentCreate

class ApiVersionUpdate(BaseModel):
    """Schema for updating an existing API version."""
    changelog: Optional[str] = None
    is_deprecated: Optional[bool] = None

class ApiVersionPublic(ApiVersionBase):
    """Schema for public API version display."""
    id: int  # Assuming ApiVersion.id is Integer, consistent with ReadmeContent.version_id
    repository_id: UUID
    spec: Optional[ApiSpecPublic] = None
    readme: Optional[ReadmeContentPublic] = None
    created_at: datetime
    updated_at: datetime  # Added: ApiVersion model is expected to have this timestamp

    model_config = ConfigDict(from_attributes=True)

# --- API Repository Schemas ---

class ApiRepositoryBase(BaseModel):
    """Base schema for API repositories."""
    name: str = Field(..., min_length=3, max_length=100, description="Name of the API")
    slug: str = Field(..., description="URL-friendly identifier")
    description: Optional[str] = Field(None, description="Short summary of the API")
    is_public: bool = Field(True, description="Visibility of the repository")
    tags: List[str] = Field(default_factory=list, description="List of tags for discovery")

class ApiRepositoryCreate(ApiRepositoryBase):
    """Schema for creating a new API repository."""
    organization_id: Optional[UUID] = Field(None, description="ID of the organization owning the API")
    # Initial version is usually required upon creation
    initial_version: ApiVersionCreate

class ApiRepositoryUpdate(BaseModel):
    """Schema for updating API repository metadata."""
    name: Optional[str] = None
    description: Optional[str] = None
    is_public: Optional[bool] = None
    tags: Optional[List[str]] = None

class ApiRepositoryPublic(ApiRepositoryBase):
    """Schema for public API repository display, including owner and versions."""
    id: UUID
    owner_id: UUID
    owner: UserPublic
    organization: Optional[OrganizationPublic] = None
    versions: List[ApiVersionPublic] = []
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)