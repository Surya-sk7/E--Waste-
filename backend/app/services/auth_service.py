"""Business logic for authentication, token lifecycle, and account status control."""

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
import uuid

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
    UnauthorizedException,
)
from app.core.rate_limiter import login_rate_limiter
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    verify_password,
)
from app.models.auth_token import AuthToken, RevokedToken
from app.models.enums import AccountStatus, AuthTokenPurpose, UserRole
from app.models.user import User
from app.schemas.auth import (
    AccountStatusUpdateRequest,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    VerifyEmailRequest,
)
from app.services import email_service


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(value: datetime) -> datetime:
    """Normalize naive datetimes (e.g., from SQLite) to UTC-aware timestamps."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _expose_debug_token(raw_token: Optional[str]) -> Optional[str]:
    """Return raw single-use tokens only in non-production environments when explicitly enabled."""
    if (
        raw_token
        and settings.EXPOSE_AUTH_DEBUG_TOKENS
        and settings.ENVIRONMENT.lower() != "production"
    ):
        return raw_token
    return None


def _issue_single_use_token(
    db: Session,
    *,
    user: User,
    purpose: AuthTokenPurpose,
    expires_delta: timedelta,
) -> str:
    """Invalidate prior unused tokens for this purpose and persist a newly hashed token."""
    now = _utc_now()
    db.execute(
        update(AuthToken)
        .where(
            AuthToken.user_id == user.id,
            AuthToken.purpose == purpose,
            AuthToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    raw_token, token_hash = generate_opaque_token()
    db.add(
        AuthToken(
            user_id=user.id,
            purpose=purpose,
            token_hash=token_hash,
            expires_at=now + expires_delta,
        )
    )
    return raw_token


def register_user(db: Session, payload: RegisterRequest) -> Tuple[User, Optional[str]]:
    """Register a new user account, hash password with bcrypt, and queue email verification."""
    existing_email = db.scalar(select(User).where(User.email == payload.email))
    if existing_email is not None:
        raise ConflictException("An account with this email address already exists.")

    if payload.phone_number:
        existing_phone = db.scalar(
            select(User).where(User.phone_number == payload.phone_number)
        )
        if existing_phone is not None:
            raise ConflictException("An account with this phone number already exists.")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        phone_number=payload.phone_number,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        address=payload.address,
        city=payload.city,
        state=payload.state,
        pincode=payload.pincode,
        account_status=AccountStatus.ACTIVE,
        email_verified=False,
        token_version=1,
    )
    db.add(user)
    db.flush()

    raw_verification_token = _issue_single_use_token(
        db,
        user=user,
        purpose=AuthTokenPurpose.EMAIL_VERIFICATION,
        expires_delta=timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS),
    )
    db.commit()
    db.refresh(user)

    email_service.send_verification_email(user.email, user.full_name, raw_verification_token)
    return user, _expose_debug_token(raw_verification_token)


def authenticate_user(
    db: Session,
    payload: LoginRequest,
    *,
    client_ip: str,
) -> Tuple[str, int, datetime, User]:
    """Authenticate email + password with rate limiting and account-status enforcement."""
    window = settings.LOGIN_RATE_LIMIT_WINDOW_SECONDS
    max_pair_attempts = settings.LOGIN_RATE_LIMIT_ATTEMPTS
    max_ip_attempts = max_pair_attempts * 4

    pair_key = f"login:pair:{client_ip}:{payload.email}"
    ip_key = f"login:ip:{client_ip}"

    login_rate_limiter.ensure_within_limit(pair_key, max_pair_attempts, window)
    login_rate_limiter.ensure_within_limit(ip_key, max_ip_attempts, window)

    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.hashed_password):
        login_rate_limiter.record_attempt(pair_key, window)
        login_rate_limiter.record_attempt(ip_key, window)
        raise UnauthorizedException("Invalid email or password.")

    if user.account_status == AccountStatus.SUSPENDED:
        raise ForbiddenException(
            "Your account has been deactivated. Please contact an administrator."
        )
    if user.account_status == AccountStatus.PENDING:
        raise ForbiddenException(
            "Your account is pending activation. Please contact an administrator."
        )

    login_rate_limiter.reset(pair_key)

    user.last_login_at = _utc_now()
    access_token, _jti, expires_at = create_access_token(
        subject=user.id,
        role=user.role,
        token_version=user.token_version,
    )
    db.commit()
    db.refresh(user)

    expires_in = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    return access_token, expires_in, expires_at, user


def logout_user(db: Session, *, current_user: User, token_payload: Dict[str, Any]) -> None:
    """Revoke the current JWT by persisting its jti until natural expiration."""
    jti = str(token_payload["jti"])
    already_revoked = db.scalar(select(RevokedToken).where(RevokedToken.jti == jti))
    if already_revoked is not None:
        return

    expires_at = datetime.fromtimestamp(int(token_payload["exp"]), tz=timezone.utc)
    db.add(
        RevokedToken(
            jti=jti,
            user_id=current_user.id,
            token_type=str(token_payload.get("type", "access")),
            expires_at=expires_at,
        )
    )
    db.commit()


def change_password(
    db: Session,
    *,
    current_user: User,
    payload: ChangePasswordRequest,
    token_payload: Dict[str, Any],
) -> None:
    """Verify current password, update hash, invalidate active sessions, and revoke current JWT."""
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise UnauthorizedException("Current password is incorrect.")

    current_user.hashed_password = hash_password(payload.new_password)
    current_user.token_version += 1

    jti = str(token_payload["jti"])
    if db.scalar(select(RevokedToken).where(RevokedToken.jti == jti)) is None:
        expires_at = datetime.fromtimestamp(int(token_payload["exp"]), tz=timezone.utc)
        db.add(
            RevokedToken(
                jti=jti,
                user_id=current_user.id,
                token_type=str(token_payload.get("type", "access")),
                expires_at=expires_at,
            )
        )
    db.commit()


def initiate_password_reset(db: Session, payload: ForgotPasswordRequest) -> Optional[str]:
    """Generate a single-use password reset token if the account exists and is not suspended."""
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or user.account_status == AccountStatus.SUSPENDED:
        return None

    raw_token = _issue_single_use_token(
        db,
        user=user,
        purpose=AuthTokenPurpose.PASSWORD_RESET,
        expires_delta=timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES),
    )
    db.commit()
    email_service.send_password_reset_email(user.email, user.full_name, raw_token)
    return _expose_debug_token(raw_token)


def _consume_auth_token(
    db: Session,
    *,
    raw_token: str,
    purpose: AuthTokenPurpose,
) -> Tuple[AuthToken, User]:
    token_hash = hash_opaque_token(raw_token)
    auth_token = db.scalar(
        select(AuthToken).where(
            AuthToken.token_hash == token_hash,
            AuthToken.purpose == purpose,
        )
    )
    if auth_token is None:
        raise BadRequestException("Invalid or unrecognized token.")
    if auth_token.used_at is not None:
        raise BadRequestException("This token has already been used.")
    if _as_utc(auth_token.expires_at) <= _utc_now():
        raise BadRequestException("This token has expired. Please request a new one.")

    user = db.scalar(select(User).where(User.id == auth_token.user_id))
    if user is None:
        raise NotFoundException("Associated user account no longer exists.")
    return auth_token, user


def reset_password(db: Session, payload: ResetPasswordRequest) -> None:
    """Validate single-use reset token, set new bcrypt hash, and invalidate old JWTs."""
    auth_token, user = _consume_auth_token(
        db,
        raw_token=payload.token,
        purpose=AuthTokenPurpose.PASSWORD_RESET,
    )
    auth_token.used_at = _utc_now()
    user.hashed_password = hash_password(payload.new_password)
    user.token_version += 1
    db.commit()


def verify_email(db: Session, payload: VerifyEmailRequest) -> User:
    """Validate single-use verification token and mark user email as verified."""
    auth_token, user = _consume_auth_token(
        db,
        raw_token=payload.token,
        purpose=AuthTokenPurpose.EMAIL_VERIFICATION,
    )
    now = _utc_now()
    auth_token.used_at = now
    user.email_verified = True
    user.email_verified_at = now
    db.commit()
    db.refresh(user)
    return user


def resend_verification_email(db: Session, email: str) -> Optional[str]:
    """Reissue an email verification token for an unverified non-suspended user."""
    user = db.scalar(select(User).where(User.email == email))
    if user is None or user.email_verified or user.account_status == AccountStatus.SUSPENDED:
        return None

    raw_token = _issue_single_use_token(
        db,
        user=user,
        purpose=AuthTokenPurpose.EMAIL_VERIFICATION,
        expires_delta=timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS),
    )
    db.commit()
    email_service.send_verification_email(user.email, user.full_name, raw_token)
    return _expose_debug_token(raw_token)


def update_user_account_status(
    db: Session,
    *,
    target_user_id: uuid.UUID,
    payload: AccountStatusUpdateRequest,
    admin_user: User,
) -> User:
    """Activate, pend, or suspend/deactivate a user account and revoke tokens on deactivation."""
    target_user = db.scalar(select(User).where(User.id == target_user_id))
    if target_user is None:
        raise NotFoundException("User account not found.")

    if target_user.id == admin_user.id and payload.account_status != AccountStatus.ACTIVE:
        raise BadRequestException("Administrators cannot deactivate their own active account.")

    target_user.account_status = payload.account_status
    if payload.account_status != AccountStatus.ACTIVE:
        target_user.token_version += 1

    db.commit()
    db.refresh(target_user)
    return target_user


def list_users(
    db: Session,
    *,
    role: Optional[UserRole] = None,
    account_status: Optional[AccountStatus] = None,
    skip: int = 0,
    limit: int = 50,
) -> Tuple[List[User], int]:
    """List user accounts with optional role and status filters for administrators."""
    query = select(User)
    count_query = select(func.count()).select_from(User)

    if role is not None:
        query = query.where(User.role == role)
        count_query = count_query.where(User.role == role)
    if account_status is not None:
        query = query.where(User.account_status == account_status)
        count_query = count_query.where(User.account_status == account_status)

    users = list(
        db.scalars(query.order_by(User.created_at.desc()).offset(skip).limit(limit)).all()
    )
    total = int(db.scalar(count_query) or 0)
    return users, total


def get_user_by_id(db: Session, user_id: uuid.UUID) -> User:
    """Fetch a single user account or raise NotFoundException."""
    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise NotFoundException("User account not found.")
    return user
