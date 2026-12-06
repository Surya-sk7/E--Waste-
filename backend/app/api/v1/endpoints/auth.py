"""Authentication, password lifecycle, email verification, and RBAC user management endpoints."""

from typing import Any, Dict, Optional
import uuid

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import (
    ensure_owner_or_admin,
    get_current_active_user,
    get_token_payload,
    require_admin,
)
from app.database.session import get_db
from app.models.enums import AccountStatus, UserRole
from app.models.user import User
from app.schemas.auth import (
    AccountStatusUpdateRequest,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RegisterRequest,
    RegisterResponse,
    ResendVerificationRequest,
    ResendVerificationResponse,
    ResetPasswordRequest,
    TokenResponse,
    UserListResponse,
    UserPublic,
    VerifyEmailRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])


def _get_client_ip(request: Request) -> str:
    """Resolve client IP from socket peer address (not spoofable headers)."""
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
    description=(
        "Register an individual ('individual' or alias 'user'), 'business', "
        "'recycler', or 'collector' account. Admin self-registration is blocked."
    ),
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> RegisterResponse:
    user, dev_token = auth_service.register_user(db, payload)
    return RegisterResponse(
        user=UserPublic.model_validate(user),
        email_verification_required=True,
        dev_verification_token=dev_token,
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
    summary="Authenticate and obtain JWT access token",
    description="Verify email and password with sliding-window rate limiting and issue a JWT.",
)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> TokenResponse:
    access_token, expires_in, expires_at, user = auth_service.authenticate_user(
        db,
        payload,
        client_ip=_get_client_ip(request),
    )
    return TokenResponse(
        access_token=access_token,
        expires_in=expires_in,
        expires_at=expires_at,
        user=UserPublic.model_validate(user),
    )


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Log out and revoke current JWT",
    description="Invalidate the caller's current JWT access token by recording its jti.",
)
def logout(
    current_user: User = Depends(get_current_active_user),
    token_payload: Dict[str, Any] = Depends(get_token_payload),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    auth_service.logout_user(db, current_user=current_user, token_payload=token_payload)
    return {"detail": "Successfully logged out. Current access token has been revoked."}


@router.get(
    "/me",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated user profile",
    description="Return the authenticated active user's profile without sensitive fields.",
)
def get_me(
    current_user: User = Depends(get_current_active_user),
) -> UserPublic:
    return UserPublic.model_validate(current_user)


@router.put(
    "/change-password",
    status_code=status.HTTP_200_OK,
    summary="Change authenticated user's password",
    description=(
        "Verify current password, store a new bcrypt hash, and invalidate all active "
        "access tokens by incrementing token_version and revoking the current jti."
    ),
)
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_active_user),
    token_payload: Dict[str, Any] = Depends(get_token_payload),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    auth_service.change_password(
        db,
        current_user=current_user,
        payload=payload,
        token_payload=token_payload,
    )
    return {"detail": "Password updated successfully. Please log in again with your new password."}


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    status_code=status.HTTP_200_OK,
    summary="Request password reset token",
    description=(
        "Generate a single-use password reset token and dispatch reset instructions "
        "without leaking whether the email exists."
    ),
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> ForgotPasswordResponse:
    dev_token = auth_service.initiate_password_reset(db, payload)
    return ForgotPasswordResponse(
        detail=(
            "If an active account with that email exists, password reset instructions "
            "have been sent."
        ),
        dev_reset_token=dev_token,
    )


@router.post(
    "/reset-password",
    status_code=status.HTTP_200_OK,
    summary="Reset password with single-use token",
    description="Consume a single-use password reset token, update password, and revoke prior JWTs.",
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    auth_service.reset_password(db, payload)
    return {"detail": "Password reset successfully. You can now log in with your new password."}


@router.post(
    "/verify-email",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Verify account email address",
    description="Consume a single-use email verification token and mark email_verified=true.",
)
def verify_email(
    payload: VerifyEmailRequest,
    db: Session = Depends(get_db),
) -> UserPublic:
    user = auth_service.verify_email(db, payload)
    return UserPublic.model_validate(user)


@router.post(
    "/resend-verification",
    response_model=ResendVerificationResponse,
    status_code=status.HTTP_200_OK,
    summary="Resend email verification token",
    description="Issue a fresh email verification token for an unverified active account.",
)
def resend_verification(
    payload: ResendVerificationRequest,
    db: Session = Depends(get_db),
) -> ResendVerificationResponse:
    dev_token = auth_service.resend_verification_email(db, payload.email)
    return ResendVerificationResponse(
        detail=(
            "If an unverified active account with that email exists, a verification "
            "token has been sent."
        ),
        dev_verification_token=dev_token,
    )


@router.get(
    "/users",
    response_model=UserListResponse,
    status_code=status.HTTP_200_OK,
    summary="List platform users (Admin only)",
    description="Protected administrator endpoint to list and filter platform user accounts.",
)
def admin_list_users(
    role: Optional[UserRole] = Query(default=None),
    account_status: Optional[AccountStatus] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    _admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserListResponse:
    users, total = auth_service.list_users(
        db,
        role=role,
        account_status=account_status,
        skip=skip,
        limit=limit,
    )
    return UserListResponse(
        items=[UserPublic.model_validate(user) for user in users],
        total=total,
    )


@router.get(
    "/users/{user_id}",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Get user profile (Owner or Admin)",
    description="Prevent horizontal access: only the account owner or an Admin may read this profile.",
)
def get_user_profile(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> UserPublic:
    ensure_owner_or_admin(user_id, current_user)
    target_user = auth_service.get_user_by_id(db, user_id)
    return UserPublic.model_validate(target_user)


@router.patch(
    "/users/{user_id}/status",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Activate or deactivate user account (Admin only)",
    description=(
        "Allow administrators to set a user's account_status to active, pending, or "
        "suspended. Deactivating an account immediately revokes active JWT sessions."
    ),
)
def admin_update_user_status(
    user_id: uuid.UUID,
    payload: AccountStatusUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserPublic:
    updated_user = auth_service.update_user_account_status(
        db,
        target_user_id=user_id,
        payload=payload,
        admin_user=admin_user,
    )
    return UserPublic.model_validate(updated_user)
