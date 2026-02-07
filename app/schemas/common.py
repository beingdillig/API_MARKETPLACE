from typing import Generic, TypeVar, List
from pydantic import BaseModel, Field

# Generic type variable for the items in the paginated response
T = TypeVar("T")

class PaginatedResponse(BaseModel, Generic[T]):
    """
    A standardized wrapper for paginated API responses across the marketplace.
    
    This schema ensures that all list-based endpoints (discovery, repository lists, 
    usage logs) return a consistent structure for the frontend to consume.
    """
    items: List[T] = Field(
        ..., 
        description="The list of data objects for the current page."
    )
    total: int = Field(
        ..., 
        description="The total number of items matching the query across all pages."
    )
    page: int = Field(
        ..., 
        description="The current page number (starting from 1)."
    )
    size: int = Field(
        ..., 
        description="The number of items per page."
    )
    pages: int = Field(
        ..., 
        description="The total number of pages available based on the current size."
    )

    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "items": [],
                "total": 100,
                "page": 1,
                "size": 10,
                "pages": 10
            }
        }
