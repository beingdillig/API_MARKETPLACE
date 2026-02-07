from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi.security import OAuth2PasswordBearer
from fastapi import HTTPException, status

from app.config import Settings
from app.schemas.token import TokenData

# Initialize settings instance
settings = Settings()

# NAMING CONTRACT: pwd_context
# Using bcrypt for password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# NAMING CONTRACT: oauth2_scheme
# Defines the URL where the client should send the username and password to get a token
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# NAMING CONTRACT: verify_password
def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifies a plain text password against a hashed password.
    """
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    """
    Generates a bcrypt hash of the provided password.
    """
    return pwd_context.hash(password)

# NAMING CONTRACT: create_access_token
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Generates a JWT access token with an expiration time.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt

# NAMING CONTRACT: verify_access_token
def verify_access_token(token: str, credentials_exception: HTTPException) -> TokenData:
    """
    Decodes and validates a JWT access token.
    Returns TokenData if valid, otherwise raises the provided credentials_exception.
    """
    try:
        payload = jwt.decode(
            token, 
            settings.SECRET_KEY, 
            algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
        
        # TokenData schema expects user_id (usually the string representation of the UUID)
        token_data = TokenData(user_id=user_id)
        return token_data
    except JWTError:
        raise credentials_exception
