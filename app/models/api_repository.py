from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.models.base import Base, to_dict
from app.models.user import User
from app.models.organization import Organization


class ApiRepository(Base):
    """
    Represents a top-level API project, similar to a GitHub repository.
    Owned by either a User or an Organization.
    """
    __tablename__ = "api_repositories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    
    # Ownership
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    
    # Metadata
    is_public = Column(Boolean, default=True)
    tags = Column(JSON, default=list)  # List of strings for discovery
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    owner = relationship("User", backref="repositories")
    organization = relationship("Organization", backref="repositories")
    versions = relationship("ApiVersion", back_populates="repository", cascade="all, delete-orphan")
    subscriptions = relationship("Subscription", back_populates="repository")

    def __repr__(self):
        return f"<ApiRepository(name='{self.name}', slug='{self.slug}')>"

    def to_dict(self):
        return to_dict(self)


class ApiVersion(Base):
    """
    Represents a specific version of an API (e.g., v1.0.0).
    Contains the changelog and links to the spec and documentation.
    """
    __tablename__ = "api_versions"

    id = Column(Integer, primary_key=True, index=True)
    repository_id = Column(Integer, ForeignKey("api_repositories.id"), nullable=False)
    version_number = Column(String(50), nullable=False)  # e.g., '1.0.0'
    changelog = Column(Text, nullable=True)
    is_deprecated = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    repository = relationship("ApiRepository", back_populates="versions")
    spec = relationship("ApiSpec", back_populates="version", uselist=False, cascade="all, delete-orphan")
    readme = relationship("ReadmeContent", back_populates="version", uselist=False, cascade="all, delete-orphan")

    def __repr__(self):
        return f"<ApiVersion(version='{self.version_number}', repo_id={self.repository_id})>"


class ApiSpec(Base):
    """
    Stores the actual OpenAPI specification (JSON/YAML) for a specific version.
    """
    __tablename__ = "api_specs"

    id = Column(Integer, primary_key=True, index=True)
    version_id = Column(Integer, ForeignKey("api_versions.id"), nullable=False, unique=True)
    spec_data = Column(JSON, nullable=False)  # The parsed OpenAPI object
    spec_type = Column(String(50), default="openapi_3.0")
    
    # Relationships
    version = relationship("ApiVersion", back_populates="spec")

    def __repr__(self):
        return f"<ApiSpec(version_id={self.version_id})>"


class ReadmeContent(Base):
    """
    Stores the Markdown documentation for a specific API version.
    """
    __tablename__ = "readme_contents"

    id = Column(Integer, primary_key=True, index=True)
    version_id = Column(Integer, ForeignKey("api_versions.id"), nullable=False, unique=True)
    content = Column(Text, nullable=False)  # Markdown content

    # Relationships
    version = relationship("ApiVersion", back_populates="readme")

    def __repr__(self):
        return f"<ReadmeContent(version_id={self.version_id})>"


# Alias for compatibility
APIRepository = ApiRepository
APIVersion = ApiVersion
