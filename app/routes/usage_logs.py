import datetime
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_, func
from sqlalchemy.orm import selectinload # Needed for relationship loading

from app.database import get_db
from app.models.usage_log import UsageLog
from app.models.api_key import ApiKey
from app.models.subscription import Subscription
from app.models.user import User
from app.models.organization import Organization
from app.schemas.usage_log import UsageLogCreate, UsageLogEntry, UsageAnalyticsSummary
from app.schemas.common import PaginatedResponse
from app.dependencies import get_current_user
from app.exceptions import ResourceNotFound, AuthorizationError, ResourceConflict
from app.utils.pagination import paginate
from app.routes.api_repositories import _check_organization_admin_or_owner as check_org_admin_or_owner_dependency

# Naming contract identifier
router = APIRouter(prefix="/usage-logs", tags=["Usage Logs"])

async def _check_api_key_ownership( # Helper function, not part of naming contract exports
    db: AsyncSession,
    api_key_id: uuid.UUID,
    current_user: User
) -> ApiKey:
    """
    Checks if the current user has ownership or administrative rights over the API key.
    """
    result = await db.execute(
        select(ApiKey).filter(ApiKey.id == api_key_id)
    )
    api_key = result.scalar_one_or_none()

    if not api_key:
        raise ResourceNotFound(detail=f"API Key with ID '{api_key_id}' not found.")

    # Fetch the subscription associated with the API key
    # FIX: Load the subscription with its user_id and organization_id for direct access
    subscription_result = await db.execute(
        select(Subscription).options(selectinload(Subscription.user), selectinload(Subscription.organization)).filter(Subscription.id == api_key.subscription_id)
    )
    subscription = subscription_result.scalar_one_or_none()

    if not subscription:
        # This should ideally not happen if data integrity is maintained
        raise ResourceNotFound(detail=f"Subscription for API Key '{api_key_id}' not found.")

    # Check if the current user is the direct subscriber
    # FIX: Use subscription.user_id instead of non-existent subscriber_type/id
    if subscription.user_id == current_user.id:
        return api_key

    # Check if the current user is an admin/owner of the organization that subscribed
    # FIX: Use subscription.organization_id instead of non-existent subscriber_type/id
    if subscription.organization_id:
        try:
            # Use the existing dependency to check organization ownership
            await check_org_admin_or_owner_dependency(db, subscription.organization_id, current_user)
            return api_key
        except (ResourceNotFound, AuthorizationError):
            # If the org is not found or user is not admin/owner, it's an authorization error for the key
            pass # Fall through to the final AuthorizationError

    raise AuthorizationError(detail="Not authorized to access logs for this API Key.")


@router.post(
    "/",
    response_model=UsageLogEntry,
    status_code=status.HTTP_201_CREATED,
    summary="Log API Usage",
    description="Records a single API usage event. This endpoint is typically called by an API Gateway or internal service after an API request has been processed and validated. It does not require user authentication but expects a valid API Key ID in the payload."
)
async def log_api_usage(
    usage_log_data: UsageLogCreate, # FIX: UsageLogCreate schema needs api_key_id, request_payload_size, response_payload_size
    db: AsyncSession = Depends(get_db)
) -> UsageLogEntry:
    """
    **Log API Usage**

    Records a single API usage event. This endpoint is typically called by an API Gateway
    or an internal service after an API request has been processed and validated.

    It expects the `api_key_id` to be provided in the payload, which identifies
    the API key that was used for the request.

    **Parameters:**
    - `usage_log_data`: The usage log details, including `api_key_id`, `endpoint`,
      `response_status`, `request_method`, `request_path`, `response_time_ms`, etc.

    **Returns:**
    - The created `UsageLogEntry` object.

    **Raises:**
    - `ResourceNotFound`: If the `api_key_id` provided does not correspond to an existing API key.
    - `HTTPException` (500 Internal Server Error): For unexpected database errors.
    """
    # Verify the api_key_id exists and is active
    # FIX: Load subscription and api_repository with api_key to get necessary IDs
    api_key_result = await db.execute(
        select(ApiKey).options(
            selectinload(ApiKey.subscription).selectinload(Subscription.api_repository),
            selectinload(ApiKey.user) # To get user_id if subscription.user_id is null
        ).filter(
            ApiKey.id == usage_log_data.api_key_id,
            ApiKey.is_active == True,
            or_(ApiKey.expires_at == None, ApiKey.expires_at > datetime.datetime.utcnow())
        )
    )
    api_key = api_key_result.scalar_one_or_none()

    if not api_key:
        raise ResourceNotFound(detail=f"Active API Key with ID '{usage_log_data.api_key_id}' not found or is inactive/expired.")

    # Ensure subscription is available for api_repository_id and user_id
    if not api_key.subscription:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                            detail=f"Internal error: Subscription for API Key '{api_key.id}' not found.")

    # FIX: UsageLog model's ID is autoincrement, do not set it manually.
    # FIX: Map schema fields to model fields correctly.
    # FIX: Populate api_repository_id, user_id, subscription_id from api_key and its subscription.
    new_log = UsageLog(
        api_key_id=usage_log_data.api_key_id,
        api_repository_id=api_key.subscription.api_repository_id,
        api_version_id=None, # Not provided in UsageLogCreate, nullable in model
        user_id=api_key.user_id, # User who owns the API key
        subscription_id=api_key.subscription_id, # Link to subscription for easier analytics
        endpoint=usage_log_data.endpoint,
        method=usage_log_data.method,
        status_code=usage_log_data.status_code,
        response_time_ms=usage_log_data.response_time_ms,
        ip_address=usage_log_data.ip_address,
        user_agent=usage_log_data.user_agent,
        request_payload_size=usage_log_data.request_payload_size,
        response_payload_size=usage_log_data.response_payload_size,
        # timestamp is server_default, no need to set explicitly unless overriding
    )
    db.add(new_log)
    await db.commit()
    await db.refresh(new_log)

    return UsageLogEntry.model_validate(new_log)


@router.get(
    "/",
    response_model=PaginatedResponse[UsageLogEntry],
    summary="Retrieve API Usage Logs",
    description="Retrieves a paginated list of API usage logs for API keys owned by the current user or organizations they manage. Supports filtering by API key, subscription, date range, endpoint, and status code."
)
async def get_usage_logs(
    api_key_id: Optional[uuid.UUID] = Query(None, description="Filter logs by a specific API Key ID."),
    subscription_id: Optional[uuid.UUID] = Query(None, description="Filter logs by a specific Subscription ID."),
    start_date: Optional[datetime.datetime] = Query(None, description="Start date for log retrieval (UTC).", alias="startDate"),
    end_date: Optional[datetime.datetime] = Query(None, description="End date for log retrieval (UTC).", alias="endDate"),
    endpoint: Optional[str] = Query(None, description="Filter logs by API endpoint path (e.g., '/users')."),
    response_status: Optional[int] = Query(None, description="Filter logs by HTTP response status code (e.g., 200, 404)."),
    page: int = Query(1, ge=1, description="Page number for pagination."),
    size: int = Query(50, ge=1, le=100, description="Number of items per page."),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> PaginatedResponse[UsageLogEntry]:
    """
    **Retrieve API Usage Logs**

    Fetches a paginated list of API usage logs. Users can only retrieve logs
    associated with API keys they own directly (via their subscriptions) or
    API keys belonging to organizations they are an admin or owner of.

    **Query Parameters:**
    - `api_key_id`: Optional. Filter logs for a specific API key.
    - `subscription_id`: Optional. Filter logs for a specific subscription.
    - `startDate`: Optional. Filter logs from this UTC timestamp onwards.
    - `endDate`: Optional. Filter logs up to this UTC timestamp.
    - `endpoint`: Optional. Filter logs by the API endpoint path.
    - `response_status`: Optional. Filter logs by the HTTP response status code.
    - `page`: The page number for results (default: 1).
    - `size`: The number of results per page (default: 50, max: 100).

    **Returns:**
    - A `PaginatedResponse` containing a list of `UsageLogEntry` objects.

    **Raises:**
    - `AuthorizationError`: If the user attempts to access logs for API keys/subscriptions
      they do not own or manage.
    - `ResourceNotFound`: If a specified `api_key_id` or `subscription_id` does not exist
      or is not accessible to the user.
    """
    query = select(UsageLog)
    conditions = []

    # Determine accessible subscriptions/API keys for the current user
    accessible_subscription_ids = []

    # Get subscriptions owned by the current user
    # FIX: Use Subscription.user_id instead of non-existent subscriber_type/id
    user_subscriptions_result = await db.execute(
        select(Subscription.id).filter(
            Subscription.user_id == current_user.id
        )
    )
    accessible_subscription_ids.extend(user_subscriptions_result.scalars().all())

    # Get subscriptions owned by organizations where the user is an admin/owner
    # FIX: Remove Organization.admins.any(...) as it's not in the provided model.
    # Only check for owner_id for now, as per the Organization model definition.
    org_memberships_result = await db.execute(
        select(Organization.id).filter(
            Organization.owner_id == current_user.id
        )
    )
    managed_org_ids = org_memberships_result.scalars().all()

    if managed_org_ids:
        # FIX: Use Subscription.organization_id instead of non-existent subscriber_type/id
        org_subscriptions_result = await db.execute(
            select(Subscription.id).filter(
                Subscription.organization_id.in_(managed_org_ids)
            )
        )
        accessible_subscription_ids.extend(org_subscriptions_result.scalars().all())
    
    # If a specific api_key_id is provided, validate ownership for that key
    if api_key_id:
        try:
            owned_api_key = await _check_api_key_ownership(db, api_key_id, current_user)
            conditions.append(UsageLog.api_key_id == owned_api_key.id)
        except (ResourceNotFound, AuthorizationError) as e:
            raise HTTPException(status_code=e.status_code, detail=e.detail)
    elif subscription_id:
        # If a specific subscription_id is provided, ensure it's one of the accessible ones
        if subscription_id not in accessible_subscription_ids:
            raise AuthorizationError(detail=f"Not authorized to access logs for subscription ID '{subscription_id}'.")
        # FIX: UsageLog model needs subscription_id column to filter by it
        conditions.append(UsageLog.subscription_id == subscription_id)
    else:
        # If neither api_key_id nor subscription_id is provided, filter by all accessible subscriptions
        if not accessible_subscription_ids:
            # If the user has no accessible subscriptions, they can't see any logs
            return PaginatedResponse(
                items=[],
                total=0,
                page=page,
                size=size,
                pages=0 # FIX: Changed total_pages to pages for PaginatedResponse schema
            )
        # FIX: UsageLog model needs subscription_id column to filter by it
        conditions.append(UsageLog.subscription_id.in_(accessible_subscription_ids))


    if start_date:
        conditions.append(UsageLog.timestamp >= start_date)
    if end_date:
        conditions.append(UsageLog.timestamp <= end_date)
    if endpoint:
        conditions.append(UsageLog.endpoint.ilike(f"%{endpoint}%"))
    if response_status:
        # FIX: UsageLog model has status_code, not response_status
        conditions.append(UsageLog.status_code == response_status)

    if conditions:
        query = query.filter(and_(*conditions))

    query = query.order_by(UsageLog.timestamp.desc())

    return await paginate(db, query, page, size, UsageLogEntry)
