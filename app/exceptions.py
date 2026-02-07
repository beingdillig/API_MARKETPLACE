from fastapi import HTTPException, status


class BaseAppException(Exception):
    """Base class for all application-specific exceptions."""
    def __init__(self, message: str = "An internal error occurred"):
        self.message = message
        super().__init__(self.message)


class AuthenticationError(BaseAppException):
    """Raised when user authentication fails (e.g., invalid credentials)."""
    pass


class AuthorizationError(BaseAppException):
    """Raised when a user lacks the necessary permissions for an action."""
    pass


class ResourceNotFound(BaseAppException):
    """Raised when a requested resource (User, API, Org) does not exist."""
    pass


class ResourceConflict(BaseAppException):
    """Raised when a resource already exists (e.g., duplicate API name)."""
    pass


class SubscriptionError(BaseAppException):
    """Raised when a subscription is required or has expired."""
    pass


class UsageLimitExceeded(BaseAppException):
    """Raised when an API key or user exceeds their usage quota."""
    pass


class InvalidSpecError(BaseAppException):
    """Raised when an uploaded OpenAPI spec or README is malformed."""
    pass


class HTTP:
    """
    A utility class providing pre-configured FastAPI HTTPException factories
    to ensure consistent error responses across the marketplace API.
    """

    @staticmethod
    def bad_request(detail: str = "Bad request") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail
        )

    @staticmethod
    def unauthorized(detail: str = "Could not validate credentials") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
            headers={"WWW-Authenticate": "Bearer"},
        )

    @staticmethod
    def forbidden(detail: str = "Not enough permissions") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=detail
        )

    @staticmethod
    def not_found(detail: str = "Resource not found") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=detail
        )

    @staticmethod
    def conflict(detail: str = "Resource already exists") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=detail
        )

    @staticmethod
    def unprocessable(detail: str = "Unprocessable entity") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=detail
        )

    @staticmethod
    def too_many_requests(detail: str = "Usage limit exceeded") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=detail
        )

    @staticmethod
    def internal_server_error(detail: str = "Internal server error") -> HTTPException:
        return HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=detail
        )


# Exported list of custom exception classes for registration in main.py handlers
exceptions = [
    BaseAppException,
    AuthenticationError,
    AuthorizationError,
    ResourceNotFound,
    ResourceConflict,
    SubscriptionError,
    UsageLimitExceeded,
    InvalidSpecError,
]