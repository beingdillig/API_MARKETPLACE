from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID # Added for UUID type
import uuid # Added for uuid.uuid4 default

from app.models.base import Base, to_dict, __repr__

class Subscription(Base):
    """
    Represents a developer's or organization's subscription to an API repository.
    
    This model acts as the bridge between consumers (Users/Organizations) and 
    providers (ApiRepositories). It manages the subscription lifecycle, 
    plan levels (Free vs Paid), and serves as the parent for API Keys.
    """
    __tablename__ = "subscriptions"

    # CRITICAL FIX: Changed ID type from Integer to UUID to match ApiKey.subscription_id and other UUID-based IDs (User, Organization)
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    
    # The consumer of the API (either a direct user or an organization)
    # CRITICAL FIX: Changed user_id type from Integer to UUID to match User.id
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    # CRITICAL FIX: Changed organization_id type from Integer to UUID to match Organization.id
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id"), nullable=True)
    
    # The API being subscribed to
    # CRITICAL FIX: Changed api_repository_id type from Integer to UUID (assuming ApiRepository.id is UUID based on other models)
    api_repository_id = Column(UUID(as_uuid=True), ForeignKey("api_repositories.id"), nullable=False)

    # Subscription Metadata
    # plan_name: 'free', 'pro', 'enterprise'
    plan_name = Column(String, nullable=False, default="free")
    # status: 'active', 'cancelled', 'past_due', 'pending'
    status = Column(String, nullable=False, default="active")

    # Integration hooks for payment providers (e.g., Stripe)
    external_subscription_id = Column(String, nullable=True, unique=True, index=True)

    # Audit Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())

    # Relationships
    # Note: back_populates names assume standard naming in related models
    user = relationship("User", back_populates="subscriptions")
    organization = relationship("Organization", back_populates="subscriptions")
    api_repository = relationship("ApiRepository", back_populates="subscriptions")
    
    # A subscription can have multiple API keys (e.g., for different environments or rotation)
    # FIX: Removed back_populates="subscription" because ApiKey model uses backref="api_keys".
    # Using both backref and back_populates on opposite sides is redundant and can lead to issues.
    api_keys = relationship("ApiKey", cascade="all, delete-orphan")

    def __repr__(self):
        # FIX: Corrected 'api_id' to 'api_repository_id' to match the actual attribute name
        return f"<Subscription(id={self.id}, user_id={self.user_id}, api_repository_id={self.api_repository_id}, plan='{self.plan_name}', status='{self.status}')>"

    def to_dict(self):
        """
        Serializes the Subscription model into a dictionary format.
        Utilizes the base to_dict utility while ensuring specific fields are formatted.
        """
        return {
            "id": str(self.id), # FIX: Convert UUID to string for serialization
            "user_id": str(self.user_id), # FIX: Convert UUID to string for serialization
            "organization_id": str(self.organization_id) if self.organization_id else None, # FIX: Convert UUID to string, handle nullable
            "api_repository_id": str(self.api_repository_id), # FIX: Convert UUID to string for serialization
            "plan_name": self.plan_name,
            "status": self.status,
            "external_subscription_id": self.external_subscription_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
