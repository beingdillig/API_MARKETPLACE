from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Import Settings as allowed by the manifest
from app.config import Settings

class Base(DeclarativeBase):
    """
    Base class for all SQLAlchemy models in the API Marketplace.
    
    This class serves as the declarative base for all database entities, 
    ensuring consistent timestamping and providing a foundation for 
    SQLAlchemy 2.0's type-annotated mapping style.

    Attributes:
        created_at (datetime): The timestamp when the record was first created.
        updated_at (datetime): The timestamp when the record was last modified.

    CIRCULAR DEP GUARDRAIL: 
    This file is the foundation for all models. Specific models (User, Organization, etc.) 
    should import Base from here. This file must NOT import from any other model files 
    or the database session utility to prevent circular dependencies.
    """

    # Common audit timestamps for all models
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
        comment="Timestamp of record creation"
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
        comment="Timestamp of last record update"
    )

    def __repr__(self) -> str:
        """
        Provides a helpful string representation of the model instance.
        """
        return f"<{self.__class__.__name__}>"

def to_dict(instance: Base) -> dict[str, Any]:
    """
    Utility function to convert a SQLAlchemy model instance into a dictionary.
    Useful for logging and simple serialization.
    """
    return {column.name: getattr(instance, column.name) for column in instance.__table__.columns}
