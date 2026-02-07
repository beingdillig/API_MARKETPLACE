from fastapi import APIRouter
from http import HTTPStatus


# Define the router for health-related endpoints
router = APIRouter(
    prefix="/health",
    tags=["Health Check"],
)


@router.get(
    "/",
    summary="Perform a health check on the API",
    description="""
    This endpoint checks the operational status of the API.
    It returns a simple 'OK' message if the service is running.
    This is a basic check to ensure the FastAPI application is responsive.
    """,
    response_model=dict,
    status_code=HTTPStatus.OK,
)
async def health_check():
    """
    Performs a health check on the API.

    Returns:
        dict: A dictionary indicating the status and a message.
    """
    return {"status": "OK", "message": "API is healthy and running"}