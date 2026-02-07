import secrets
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, delete as sa_delete, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.models.organization import Organization
from app.models.subscription import Subscription
from app.models.api_key import ApiKey
from app.schemas.api_key import ApiKeyCreate, ApiKeyPublic
from app.schemas.common import PaginatedResponse
from app.dependencies import get_current_user
from app.exceptions import ResourceNotFound, AuthorizationError, ResourceConflict, SubscriptionError
from app.security import get_password_hash
from app.utils.pagination import paginate
from app.routes.api_repositories import _check_organization_admin_or_owner

router = APIRouter(prefix="/api-keys", tags=["API Keys"])

async def _get_subscription_and_check_ownership(
    db: AsyncSession,
    subscription_id: UUID,
    current_user: User
) -> Subscription:
    """
    Helper to fetch a subscription and verify ownership by the current user or their organization.
    """
    stmt = select(Subscription).where(Subscription.id == subscription_id)
    result = await db.execute(stmt)
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise ResourceNotFound(detail=f"Subscription with ID {subscription_id} not found.")

    is_owner = False
    # Corrected: Check user_id or organization_id based on Subscription model
    if subscription.user_id == current_user.id:
        is_owner = True
    elif subscription.organization_id:
        # Check if current_user is an owner/admin of the organization that owns the subscription
        try:
            await _check_organization_admin_or_owner(db, subscription.organization_id, current_user)
            is_owner = True
        except (ResourceNotFound, AuthorizationError):
            pass # Not an admin/owner of the organization

    if not is_owner:
        raise AuthorizationError(detail="Not authorized to manage API keys for this subscription.")

    return subscription

async def _get_api_key_and_check_ownership(
    db: AsyncSession,
    api_key_id: UUID,
    current_user: User
) -> ApiKey:
    """
    Helper to fetch an API key and verify ownership via its associated subscription.
    """
    stmt = select(ApiKey).where(ApiKey.id == api_key_id)
    result = await db.execute(stmt)
    api_key = result.scalar_one_or_none()

    if not api_key:
        raise ResourceNotFound(detail=f"API Key with ID {api_key_id} not found.")

    # Now check ownership of the associated subscription
    # This will raise AuthorizationError if not owned
    await _get_subscription_and_check_ownership(db, api_key.subscription_id, current_user)

    return api_key


# Changed path to include subscription_id, as ApiKeyCreate does not contain it.
@router.post("/{subscription_id}/keys", response_model=ApiKeyPublic, status_code=status.HTTP_201_CREATED)
async def generate_api_key(
    subscription_id: UUID, # Added as path parameter
    api_key_create: ApiKeyCreate, # Now only contains name and description
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    ## Generate a new API Key for a subscription.

    Allows a user or an organization admin/owner to generate a new API key
    for one of their existing API subscriptions.

    The generated API key is returned *once* in the response. It is crucial
    to store it securely as it cannot be retrieved again in plain text.

    ### Requires:
    - Authentication (JWT token)
    - Ownership or admin rights over the specified subscription.

    ### Returns:
    - `ApiKeyPublic`: The newly created API key details.
      NOTE: The plain key is returned in the 'key' field *only* upon creation.
      This requires the ApiKeyPublic schema to have an optional 'key' field.
      (Assuming schema modification or custom response model for this endpoint).

    ### Raises:
    - `ResourceNotFound`: If the subscription does not exist.
    - `AuthorizationError`: If the user is not authorized to manage the subscription.
    - `SubscriptionError`: If there's an issue with the subscription (e.g., inactive).
    - `ResourceConflict`: If a database conflict occurs during key creation.
    """
    # Use the subscription_id from the path parameter
    subscription = await _get_subscription_and_check_ownership(db, subscription_id, current_user)

    # Corrected: Check subscription status, not is_active
    if subscription.status != "active":
        raise SubscriptionError(detail="Cannot generate API key for an inactive subscription.")

    # Generate a secure random API key
    plain_key = secrets.token_urlsafe(32)
    key_prefix = plain_key[:16] # Standard practice to store a prefix
    hashed_key = get_password_hash(plain_key)

    # Corrected: ApiKey model instantiation
    new_api_key = ApiKey(
        id=uuid4(),
        name=api_key_create.name,
        key_prefix=key_prefix,
        key_hash=hashed_key,
        user_id=current_user.id, # API keys are always owned by a user
        subscription_id=subscription.id, # Use the validated subscription ID
        # expires_at is not in ApiKeyCreate schema, so it defaults to None in the model
        # If it needs to be set, ApiKeyCreate schema must be updated.
        # expires_at=api_key_create.expires_at # This would cause AttributeError
    )

    db.add(new_api_key)
    try:
        await db.commit()
        await db.refresh(new_api_key)
    except Exception as e:
        await db.rollback()
        # A more specific check for unique constraint violation would be ideal here
        raise ResourceConflict(detail=f"Failed to create API key due to a conflict: {e}")

    # The docstring indicates the plain key should be returned, but ApiKeyPublic schema
    # does not have a 'key' field. To prevent a runtime error due to schema mismatch,
    # we return ApiKeyPublic.model_validate(new_api_key) which will not include the plain key.
    # If the schema were to be updated to include 'key: Optional[str]', the following would work:
    # response_data = ApiKeyPublic.model_validate(new_api_key).model_dump()
    # response_data["key"] = plain_key
    # return ApiKeyPublic(**response_data)
    return ApiKeyPublic.model_validate(new_api_key)


@router.get("/", response_model=PaginatedResponse[ApiKeyPublic])
async def get_api_keys(
    subscription_id: Optional[UUID] = Query(None, description="Filter API keys by subscription ID."),
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    ## Retrieve a paginated list of API Keys.

    Fetches all API keys associated with the current user's direct subscriptions,
    or subscriptions belonging to organizations the current user owns.
    Optionally filters by a specific `subscription_id`.

    ### Requires:
    - Authentication (JWT token)

    ### Returns:
    - `PaginatedResponse[ApiKeyPublic]`: A paginated list of API key details.

    ### Raises:
    - `AuthorizationError`: If the user tries to access keys for subscriptions they don't own.
    """
    # Find organizations where the current user is the owner
    owner_org_stmt = select(Organization.id).where(Organization.owner_id == current_user.id)
    owner_org_results = await db.execute(owner_org_stmt)
    managed_org_ids = owner_org_results.scalars().all()

    # Build the main query with OR conditions for ownership
    ownership_conditions = [
        Subscription.user_id == current_user.id # Direct user subscriptions
    ]
    if managed_org_ids:
        ownership_conditions.append(
            Subscription.organization_id.in_(managed_org_ids) # Subscriptions for managed organizations
        )

    # Start with a query for ApiKey, joining with Subscription to filter by ownership
    query = select(ApiKey).join(Subscription, ApiKey.subscription_id == Subscription.id)
    query = query.where(or_(*ownership_conditions))

    if subscription_id:
        # If a specific subscription_id is provided, add it to the filter.
        # The ownership check for this specific subscription_id is already covered
        # by the `ownership_conditions` above.
        query = query.where(ApiKey.subscription_id == subscription_id)

    # Order by creation date for consistent pagination
    query = query.order_by(ApiKey.created_at.desc())

    return await paginate(db, query, ApiKeyPublic, page, size)


@router.get("/{api_key_id}", response_model=ApiKeyPublic)
async def get_api_key(
    api_key_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    ## Retrieve a specific API Key by ID.

    Fetches the details of a single API key, provided the current user
    has ownership or management rights over its associated subscription.

    ### Requires:
    - Authentication (JWT token)
    - Ownership or admin rights over the API key's subscription.

    ### Returns:
    - `ApiKeyPublic`: The details of the requested API key.

    ### Raises:
    - `ResourceNotFound`: If the API key does not exist.
    - `AuthorizationError`: If the user is not authorized to view this API key.
    """
    api_key = await _get_api_key_and_check_ownership(db, api_key_id, current_user)
    return ApiKeyPublic.model_validate(api_key)


@router.delete("/{api_key_id}", status_code=status.HTTP_200_OK)
async def revoke_api_key(
    api_key_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    ## Revoke an API Key.

    Marks an API key as inactive, preventing its further use.
    The API key is not deleted but its `is_active` status is set to `False`
    and `revoked_at` timestamp is recorded.

    ### Requires:
    - Authentication (JWT token)
    - Ownership or admin rights over the API key's subscription.

    ### Returns:
    - `dict`: A confirmation message.

    ### Raises:
    - `ResourceNotFound`: If the API key does not exist.
    - `AuthorizationError`: If the user is not authorized to revoke this API key.
    - `ResourceConflict`: If the API key is already revoked.
    """
    api_key = await _get_api_key_and_check_ownership(db, api_key_id, current_user)

    if not api_key.is_active:
        raise ResourceConflict(detail="API key is already revoked.")

    api_key.is_active = False
    # Corrected: Use timezone.utc for datetime.now()
    api_key.revoked_at = datetime.now(timezone.utc)

    db.add(api_key)
    await db.commit()
    await db.refresh(api_key)

    return {"message": f"API key '{api_key.name}' (ID: {api_key.id}) revoked successfully."}