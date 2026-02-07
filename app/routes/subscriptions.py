import uuid
from typing import List, Optional
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_

from app.database import get_db
from app.models.user import User
from app.models.organization import Organization
from app.models.api_repository import ApiRepository
from app.models.subscription import Subscription
from app.schemas.subscription import SubscriptionCreate, SubscriptionUpdate, SubscriptionPublic
from app.schemas.common import PaginatedResponse
from app.dependencies import get_current_user
from app.exceptions import ResourceNotFound, ResourceConflict, AuthorizationError, SubscriptionError
from app.utils.pagination import paginate

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

async def _check_organization_admin_or_owner(
    db: AsyncSession, organization_id: uuid.UUID, current_user: User
) -> Organization:
    """
    Helper to check if the current user is an admin or owner of the specified organization.
    Raises ResourceNotFound if organization does not exist, or AuthorizationError if not authorized.
    """
    organization = await db.get(Organization, organization_id)
    if not organization:
        raise ResourceNotFound(f"Organization with id {organization_id} not found.")

    # Check if current_user is an owner or admin of the organization
    # Assuming organization.admins is a relationship that loads User objects
    # and we need to check their IDs.
    admin_ids = [admin.id for admin in organization.admins] if organization.admins else []

    if not (
        current_user.id == organization.owner_id
        or current_user.id in admin_ids
    ):
        raise AuthorizationError(
            f"User {current_user.username} is not authorized to manage subscriptions for organization {organization.name}."
        )
    return organization

@router.post(
    "/",
    response_model=SubscriptionPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new API subscription",
    description="Allows an authenticated user or an organization (if the user is an admin/owner) to subscribe to an API repository. "
                "A user can subscribe to an API for themselves, or for an organization they manage. "
                "Each API repository can only be subscribed to once by a given subscriber (user or organization)."
)
async def create_subscription(
    subscription_in: SubscriptionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Create a new API subscription.

    - **api_repository_id**: The ID of the API repository to subscribe to.
    - **tier**: The subscription tier (e.g., 'free', 'basic', 'premium'). Defaults to 'free'.
    - **organization_id**: Optional. If provided, the subscription is made on behalf of this organization. The current user must be an admin or owner of the organization.

    Returns the newly created subscription.
    """
    # 1. Verify API Repository exists
    api_repository = await db.get(ApiRepository, subscription_in.api_repository_id)
    if not api_repository:
        raise ResourceNotFound(f"API Repository with id {subscription_in.api_repository_id} not found.")

    subscriber_id = current_user.id
    subscriber_type = "user"

    if subscription_in.organization_id:
        # If organization_id is provided, the subscription is for the organization
        # Current user must be an admin or owner of that organization
        organization = await _check_organization_admin_or_owner(db, subscription_in.organization_id, current_user)
        subscriber_id = organization.id
        subscriber_type = "organization"
    
    # Check if current user/organization is authorized to subscribe to a private API
    if not api_repository.is_public:
        is_authorized_for_private = False
        # If the subscriber is the owner of the API repository
        if subscriber_type == "user" and subscriber_id == api_repository.owner_id:
            is_authorized_for_private = True
        # If the subscriber is the organization that owns the API repository
        elif subscriber_type == "organization" and subscriber_id == api_repository.organization_id:
            is_authorized_for_private = True
        
        if not is_authorized_for_private:
            raise AuthorizationError(f"API Repository '{api_repository.name}' is private and you are not authorized to subscribe.")

    # 2. Check for existing active subscription
    existing_subscription_stmt = select(Subscription).where(
        and_(
            Subscription.api_repository_id == subscription_in.api_repository_id,
            Subscription.subscriber_id == subscriber_id,
            Subscription.subscriber_type == subscriber_type,
            Subscription.status == "active" # Only consider active subscriptions as conflicts
        )
    )
    existing_subscription = (await db.execute(existing_subscription_stmt)).scalar_one_or_none()

    if existing_subscription:
        raise ResourceConflict(
            f"{subscriber_type.capitalize()} '{subscriber_id}' is already actively subscribed to API Repository '{api_repository.name}'."
        )

    # 3. Create the subscription
    db_subscription = Subscription(
        api_repository_id=subscription_in.api_repository_id,
        subscriber_id=subscriber_id,
        subscriber_type=subscriber_type,
        tier=subscription_in.tier,
        status="active",
        subscribed_at=datetime.utcnow(),
        # expires_at can be set based on tier/plan logic, for now, leave as None for free tier
    )
    db.add(db_subscription)
    await db.commit()
    await db.refresh(db_subscription)

    return SubscriptionPublic.model_validate(db_subscription)


@router.get(
    "/",
    response_model=PaginatedResponse[SubscriptionPublic],
    summary="Get current user's or organization's subscriptions",
    description="Retrieves a paginated list of API subscriptions for the authenticated user. "
                "If an `organization_id` is provided and the user is an admin/owner, "
                "it retrieves subscriptions for that organization."
)
async def get_subscriptions(
    organization_id: Optional[uuid.UUID] = Query(None, description="Filter subscriptions by organization ID (if current user is admin/owner)."),
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get a paginated list of subscriptions for the current user or a managed organization.

    - **organization_id**: Optional. Filter subscriptions by this organization's ID. The current user must be an admin or owner of this organization.
    - **page**: Page number for pagination.
    - **size**: Number of items per page.

    Returns a paginated list of subscriptions.
    """
    query_filters = []
    subscriber_id = current_user.id
    subscriber_type = "user"

    if organization_id:
        # If organization_id is provided, check user's authorization for that organization
        organization = await _check_organization_admin_or_owner(db, organization_id, current_user)
        subscriber_id = organization.id
        subscriber_type = "organization"
    
    query_filters.append(Subscription.subscriber_id == subscriber_id)
    query_filters.append(Subscription.subscriber_type == subscriber_type)

    stmt = select(Subscription).where(and_(*query_filters)).order_by(Subscription.subscribed_at.desc())
    
    return await paginate(
        db=db,
        query=stmt,
        response_model=SubscriptionPublic,
        page=page,
        size=size
    )


@router.get(
    "/{subscription_id}",
    response_model=SubscriptionPublic,
    summary="Get a specific API subscription",
    description="Retrieves details of a specific API subscription by its ID. "
                "The authenticated user must be the subscriber or an admin/owner of the subscribing organization."
)
async def get_subscription(
    subscription_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get a specific API subscription by ID.

    - **subscription_id**: The ID of the subscription to retrieve.

    Returns the subscription details.
    """
    subscription = await db.get(Subscription, subscription_id)
    if not subscription:
        raise ResourceNotFound(f"Subscription with id {subscription_id} not found.")

    # Authorization check: User must be the subscriber or an admin/owner of the subscribing organization
    is_authorized = False
    if subscription.subscriber_type == "user" and subscription.subscriber_id == current_user.id:
        is_authorized = True
    elif subscription.subscriber_type == "organization":
        try:
            # This will raise AuthorizationError if not authorized
            await _check_organization_admin_or_owner(db, subscription.subscriber_id, current_user)
            is_authorized = True
        except (ResourceNotFound, AuthorizationError):
            pass # Not authorized for this organization

    if not is_authorized:
        raise AuthorizationError(f"User {current_user.username} is not authorized to view this subscription.")

    return SubscriptionPublic.model_validate(subscription)


@router.delete(
    "/{subscription_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Cancel an API subscription",
    description="Cancels an existing API subscription by setting its status to 'cancelled'. "
                "The authenticated user must be the subscriber or an admin/owner of the subscribing organization."
)
async def cancel_subscription(
    subscription_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Cancel an API subscription by ID.

    - **subscription_id**: The ID of the subscription to cancel.

    Returns a 204 No Content on successful cancellation.
    """
    subscription = await db.get(Subscription, subscription_id)
    if not subscription:
        raise ResourceNotFound(f"Subscription with id {subscription_id} not found.")

    # Authorization check: User must be the subscriber or an admin/owner of the subscribing organization
    is_authorized = False
    if subscription.subscriber_type == "user" and subscription.subscriber_id == current_user.id:
        is_authorized = True
    elif subscription.subscriber_type == "organization":
        try:
            await _check_organization_admin_or_owner(db, subscription.subscriber_id, current_user)
            is_authorized = True
        except (ResourceNotFound, AuthorizationError):
            pass

    if not is_authorized:
        raise AuthorizationError(f"User {current_user.username} is not authorized to cancel this subscription.")

    if subscription.status == "cancelled":
        raise SubscriptionError(f"Subscription with id {subscription_id} is already cancelled.")

    subscription.status = "cancelled"
    subscription.cancelled_at = datetime.utcnow()
    db.add(subscription)
    await db.commit()
    # No content to return for 204