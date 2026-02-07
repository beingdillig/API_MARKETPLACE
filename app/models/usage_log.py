from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, BigInteger
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID # RUNTIME FIX: Import UUID type for UUID columns

from app.models.base import Base, to_dict, __repr__

class UsageLog(Base):
    """
    Represents a single API request log entry for tracking usage, billing, and analytics.
    """
    __tablename__ = "usage_logs"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    
    # Foreign Keys
    # RUNTIME FIX: api_key_id should be UUID to match ApiKey.id
    api_key_id = Column(UUID(as_uuid=True), ForeignKey("api_keys.id", ondelete="SET NULL"), nullable=True, index=True)
    # RUNTIME FIX: api_repository_id should be UUID to match ApiRepository.id (consistent with other UUID IDs)
    api_repository_id = Column(UUID(as_uuid=True), ForeignKey("api_repositories.id", ondelete="CASCADE"), nullable=False, index=True)
    api_version_id = Column(Integer, ForeignKey("api_versions.id", ondelete="SET NULL"), nullable=True)
    # RUNTIME FIX: user_id should be UUID to match User.id
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # Request Details
    endpoint = Column(String(512), nullable=False)
    method = Column(String(10), nullable=False)  # GET, POST, etc.
    status_code = Column(Integer, nullable=False)
    response_time_ms = Column(Integer, nullable=True)  # Latency in milliseconds
    
    # Metadata
    ip_address = Column(String(45), nullable=True)  # Supports IPv6
    user_agent = Column(String(512), nullable=True)
    request_payload_size = Column(BigInteger, nullable=True)  # Bytes
    response_payload_size = Column(BigInteger, nullable=True)  # Bytes
    
    # Timestamp
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # Relationships
    api_key = relationship("ApiKey", backref="usage_logs")
    api_repository = relationship("ApiRepository", backref="usage_logs")
    api_version = relationship("ApiVersion", backref="usage_logs")
    user = relationship("User", backref="api_usage_history")

    def __repr__(self):
        return f"<UsageLog(id={self.id}, endpoint='{self.endpoint}', status={self.status_code})>"

    def to_dict(self):
        """Convert model instance to dictionary for serialization."""
        return {
            "id": self.id,
            "api_key_id": str(self.api_key_id) if self.api_key_id else None, # RUNTIME FIX: Convert UUID to string, handle nullable
            "api_repository_id": str(self.api_repository_id), # RUNTIME FIX: Convert UUID to string (not nullable)
            "api_version_id": self.api_version_id,
            "user_id": str(self.user_id) if self.user_id else None, # RUNTIME FIX: Convert UUID to string, handle nullable
            "endpoint": self.endpoint,
            "method": self.method,
            "status_code": self.status_code,
            "response_time_ms": self.response_time_ms,
            "ip_address": self.ip_address,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None
        }
