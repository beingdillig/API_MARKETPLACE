import uuid
from sqlalchemy import Column, String, Text, Boolean, ForeignKey, DateTime, Table
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.models.base import Base, to_dict
from app.models.user import User

# Association table for many-to-many relationship between Users and Organizations
# This allows users to belong to multiple organizations with specific roles.
organization_members = Table(
    "organization_members",
    Base.metadata,
    Column(
        "organization_id", 
        UUID(as_uuid=True), 
        ForeignKey("organizations.id", ondelete="CASCADE"), 
        primary_key=True
    ),
    Column(
        "user_id", 
        UUID(as_uuid=True), 
        ForeignKey("users.id", ondelete="CASCADE"), 
        primary_key=True
    ),
    Column("role", String, default="member", nullable=False),  # e.g., 'admin', 'member', 'billing'
    Column("joined_at", DateTime(timezone=True), server_default=func.now()),
)

class Organization(Base):
    """
    Represents an Organization entity in the API Marketplace.
    Organizations act as namespaces for API repositories and allow for 
    collaborative management of APIs, documentation, and subscriptions.
    """
    __tablename__ = "organizations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # Unique slug used for URLs (e.g., marketplace.com/org/stripe)
    slug = Column(String, unique=True, nullable=False, index=True)
    
    # Human-readable name (e.g., "Stripe Inc.")
    name = Column(String, nullable=False)
    
    description = Column(Text, nullable=True)
    website_url = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)
    
    # Verification status for official/trusted organizations
    is_verified = Column(Boolean, default=False, nullable=False)
    
    # The primary contact/creator of the organization
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    # We use string-based references for relationships to avoid circular dependency issues at runtime
    owner = relationship("User", foreign_keys=[owner_id])
    
    # Many-to-many relationship with Users via the association table
    members = relationship(
        "User", 
        secondary=organization_members, 
        back_populates="organizations"
    )

    # One-to-many relationship with API Repositories
    # An organization can own multiple API projects
    repositories = relationship(
        "ApiRepository", 
        back_populates="organization", 
        cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Organization(slug='{self.slug}', name='{self.name}', owner_id='{self.owner_id}')>"

    def to_dict(self):
        """Converts the model instance to a dictionary for serialization."""
        return to_dict(self)