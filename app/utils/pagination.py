import math
from typing import TypeVar, Type, List, Generic

from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select as sa_select

from app.schemas.common import PaginatedResponse

# Define a TypeVar for the item type in the paginated response
ModelType = TypeVar("ModelType", bound=BaseModel)

async def paginate(
    session: AsyncSession,
    query: sa_select,
    page: int,
    page_size: int,
    response_model: Type[ModelType]
) -> PaginatedResponse[ModelType]:
    """
    Paginates a SQLAlchemy async query and returns a PaginatedResponse.

    This utility function takes a base SQLAlchemy `select` query, applies
    pagination logic (offset and limit), executes the query, and constructs
    a `PaginatedResponse` object with the fetched items and pagination metadata.

    Args:
        session: The SQLAlchemy async session for database interaction.
        query: The base SQLAlchemy `select` query object (e.g., `select(User)`).
               This query should not have `offset()` or `limit()` applied yet.
        page: The current page number (1-indexed). Must be >= 1.
        page_size: The number of items to return per page. Must be >= 1.
        response_model: The Pydantic schema type to use for serializing each
                        individual item fetched from the database.

    Returns:
        A `PaginatedResponse` object containing the list of items (serialized
        using `response_model`), total number of items, current page, page size,
        and total number of pages.

    Raises:
        ValueError: If `response_model` is not provided, or if `page` or `page_size`
                    are less than 1.
    """
    if response_model is None:
        raise ValueError("response_model must be provided for pagination.")
    if page < 1:
        raise ValueError("Page number must be 1 or greater.")
    if page_size < 1:
        raise ValueError("Page size must be 1 or greater.")

    # Calculate skip and limit for the database query
    skip = (page - 1) * page_size
    limit = page_size

    # Get total count of items matching the base query
    # We create a subquery from the original query to count rows correctly,
    # especially if the original query involves joins or distinct clauses.
    # We also remove any order_by clauses from the count query as they are not needed
    # and can sometimes cause issues with counting.
    count_query = sa_select(func.count()).select_from(query.subquery()).order_by(None)
    total_items_result = await session.execute(count_query)
    total_items = total_items_result.scalar_one()

    # Apply pagination (offset and limit) to the original query
    paginated_query = query.offset(skip).limit(limit)
    items_result = await session.execute(paginated_query)
    items = items_result.scalars().all()

    # Convert SQLAlchemy model instances to Pydantic schema instances
    paginated_items = [response_model.model_validate(item) for item in items]

    # Calculate total pages
    total_pages = math.ceil(total_items / page_size) if total_items > 0 else 1

    return PaginatedResponse[ModelType](
        items=paginated_items,
        total=total_items,
        page=page,
        size=page_size,
        pages=total_pages
    )