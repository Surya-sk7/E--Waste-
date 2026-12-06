"""Reusable FastAPI authentication and role-based access control (RBAC) dependencies."""

from typing import Any, Callable, Dict, Optional
import uuid

from fastapi import Depends, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenException, UnauthorizedException
from app.core.security import decode_access_token
from app.database.session import get_db
from app.models.auth_token import RevokedToken
from app.models.enums import AccountStatus, UserRole
from app.models.user import User

bearer_scheme = HTTPBearer(
    scheme_name="BearerAuth",
    description="Paste the JWT access token returned by POST /api/v1/auth/login.",
    auto_error=False,
)


def get_token_payload(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer_scheme),
) -> Dict[str, Any]:
    """Extract and cryptographically verify the Bearer JWT payload."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedException("Missing or invalid Authorization Bearer token.")
    return decode_access_token(credentials.credentials)


def get_current_user(
    token_payload: Dict[str, Any] = Depends(get_token_payload),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the authenticated User while enforcing token revocation and token versioning."""
    jti = str(token_payload.get("jti", ""))
    if db.scalar(select(RevokedToken.id).where(RevokedToken.jti == jti)) is not None:
        raise UnauthorizedException("Token has been revoked. Please log in again.")

    try:
        user_id = uuid.UUID(str(token_payload.get("sub")))
    except (TypeError, ValueError) as exc:
        raise UnauthorizedException("Invalid user subject claim in token.") from exc

    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise UnauthorizedException("Authenticated user account no longer exists.")

    if token_payload.get("tv") != user.token_version:
        raise UnauthorizedException("Session is no longer valid. Please log in again.")

    return user


def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Ensure the authenticated user account is currently active."""
    if current_user.account_status == AccountStatus.SUSPENDED:
        raise ForbiddenException("Your account is deactivated. Access denied.")
    if current_user.account_status == AccountStatus.PENDING:
        raise ForbiddenException("Your account is pending activation. Access denied.")
    return current_user


def get_optional_current_active_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Resolve an active user when a Bearer token is supplied, or return None for guests."""
    if credentials is None:
        return None
    if credentials.scheme.lower() != "bearer":
        raise UnauthorizedException("Missing or invalid Authorization Bearer token.")
    token_payload = decode_access_token(credentials.credentials)
    user = get_current_user(token_payload=token_payload, db=db)
    return get_current_active_user(current_user=user)


def require_verified_email(
    current_user: User = Depends(get_current_active_user),
) -> User:
    """Optional guard for sensitive routes requiring a verified email address."""
    if not current_user.email_verified:
        raise ForbiddenException("Email verification is required to perform this action.")
    return current_user


def require_roles(*allowed_roles: UserRole) -> Callable[[User], User]:
    """Dependency factory restricting an endpoint to one or more UserRole values."""
    allowed_set = set(allowed_roles)

    def _role_checker(current_user: User = Depends(get_current_active_user)) -> User:
        if current_user.role not in allowed_set:
            allowed_labels = ", ".join(sorted(role.value for role in allowed_set))
            raise ForbiddenException(
                f"Access denied. Allowed role(s): {allowed_labels}."
            )
        return current_user

    return _role_checker


def ensure_owner_or_admin(resource_owner_id: uuid.UUID, current_user: User) -> None:
    """Prevent horizontal privilege escalation across user-owned private resources."""
    if current_user.role != UserRole.ADMIN and current_user.id != resource_owner_id:
        raise ForbiddenException(
            "You do not have permission to access another user's private resource."
        )


# Reusable role-specific FastAPI dependencies
require_admin = require_roles(UserRole.ADMIN)
require_recycler = require_roles(UserRole.RECYCLER)
require_collector = require_roles(UserRole.COLLECTOR)
require_business = require_roles(UserRole.BUSINESS)
require_individual = require_roles(UserRole.INDIVIDUAL)
require_seller = require_roles(UserRole.INDIVIDUAL, UserRole.BUSINESS)
