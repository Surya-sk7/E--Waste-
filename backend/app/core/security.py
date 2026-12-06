"""Cryptographic helpers for password hashing, JWT tokens, and single-use auth tokens."""

from datetime import datetime, timedelta, timezone
import hashlib
import secrets
from typing import Any, Dict, Optional, Tuple
import uuid

import bcrypt
import jwt

from app.core.config import settings
from app.core.exceptions import AppException, UnauthorizedException
from app.models.enums import UserRole

_INSECURE_PLACEHOLDER_KEYS = {
    "",
    "replace_with_a_secure_random_secret_key",
    "replace_with_a_secure_random_secret_key_at_least_32_chars",
}


def _get_jwt_secret() -> str:
    """Return the configured JWT signing secret or fail loudly if unconfigured."""
    secret = (settings.SECRET_KEY or "").strip()
    if secret in _INSECURE_PLACEHOLDER_KEYS or len(secret) < 32:
        raise AppException(
            message=(
                "JWT SECRET_KEY is missing or too weak. "
                "Configure a 32+ character SECRET_KEY in backend/.env."
            ),
            status_code=500,
            code="AUTH_MISCONFIGURED",
        )
    return secret


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password using bcrypt with a fresh per-user salt."""
    password_bytes = plain_password.encode("utf-8")
    if len(password_bytes) > 72:
        raise ValueError("Password cannot exceed 72 UTF-8 bytes.")
    hashed = bcrypt.hashpw(password_bytes, bcrypt.gensalt(rounds=12))
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against a stored bcrypt hash in constant time."""
    if not plain_password or not hashed_password:
        return False
    password_bytes = plain_password.encode("utf-8")
    if len(password_bytes) > 72:
        return False
    try:
        return bcrypt.checkpw(password_bytes, hashed_password.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(
    *,
    subject: uuid.UUID,
    role: UserRole,
    token_version: int,
    expires_delta: Optional[timedelta] = None,
) -> Tuple[str, str, datetime]:
    """Generate a signed JWT access token along with its jti and expiration timestamp."""
    now = datetime.now(timezone.utc)
    lifetime = expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    expires_at = now + lifetime
    jti = str(uuid.uuid4())

    payload: Dict[str, Any] = {
        "sub": str(subject),
        "role": role.value,
        "tv": token_version,
        "jti": jti,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    encoded_jwt = jwt.encode(payload, _get_jwt_secret(), algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt, jti, expires_at


def decode_access_token(token: str) -> Dict[str, Any]:
    """Decode and validate a JWT access token signature, expiry, and required claims."""
    if not token:
        raise UnauthorizedException("Authentication token is missing.")

    try:
        payload = jwt.decode(
            token,
            _get_jwt_secret(),
            algorithms=[settings.JWT_ALGORITHM],
            options={"require": ["sub", "exp", "iat", "jti", "role", "tv", "type"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedException("Access token has expired. Please log in again.") from exc
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedException("Invalid authentication token.") from exc

    if payload.get("type") != "access":
        raise UnauthorizedException("Invalid token type for API authentication.")

    return payload


def generate_opaque_token() -> Tuple[str, str]:
    """Return a URL-safe random token and its SHA-256 hex digest for DB storage."""
    raw_token = secrets.token_urlsafe(32)
    return raw_token, hash_opaque_token(raw_token)


def hash_opaque_token(raw_token: str) -> str:
    """Compute a deterministic SHA-256 hex digest for verification/reset tokens."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
