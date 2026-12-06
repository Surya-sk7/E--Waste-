"""Pydantic schemas for authentication, password lifecycle, and RBAC account control."""

from datetime import datetime
import re
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.models.enums import AccountStatus, UserRole

_ROLE_ALIASES = {
    "user": UserRole.INDIVIDUAL.value,
}


def validate_password_strength(password: str) -> str:
    """Enforce password complexity and bcrypt's 72-byte UTF-8 ceiling."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must not exceed 72 bytes.")
    if not any(ch.isupper() for ch in password):
        raise ValueError("Password must include at least one uppercase letter.")
    if not any(ch.islower() for ch in password):
        raise ValueError("Password must include at least one lowercase letter.")
    if not any(ch.isdigit() for ch in password):
        raise ValueError("Password must include at least one digit.")
    if not any(not ch.isalnum() for ch in password):
        raise ValueError("Password must include at least one special character.")
    return password


def _normalize_optional_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class UserPublic(BaseModel):
    """Publicly safe user profile representation (never exposes password hashes)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    email: EmailStr
    phone_number: Optional[str] = None
    role: UserRole
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    account_status: AccountStatus
    email_verified: bool
    email_verified_at: Optional[datetime] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class RegisterRequest(BaseModel):
    """Payload for self-service registration across non-admin platform roles."""

    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone_number: Optional[str] = Field(default=None, max_length=30)
    password: str = Field(..., min_length=8, max_length=72)
    role: UserRole = Field(default=UserRole.INDIVIDUAL)
    address: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=20)

    @field_validator("full_name", mode="before")
    @classmethod
    def clean_full_name(cls, value: str) -> str:
        cleaned = value.strip() if isinstance(value, str) else value
        if isinstance(cleaned, str) and len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("phone_number", mode="before")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        cleaned = _normalize_optional_text(value)
        if cleaned is None:
            return None
        if not re.fullmatch(r"\+?[0-9\-\s]{7,20}", cleaned):
            raise ValueError("Phone number must contain 7 to 20 valid phone characters.")
        return cleaned

    @field_validator("address", "city", "state", "pincode", mode="before")
    @classmethod
    def clean_optional_fields(cls, value: Optional[str]) -> Optional[str]:
        return _normalize_optional_text(value)

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role_alias(cls, value: object) -> object:
        if isinstance(value, str):
            lowered = value.strip().lower()
            return _ROLE_ALIASES.get(lowered, lowered)
        return value

    @field_validator("role")
    @classmethod
    def disallow_admin_self_registration(cls, value: UserRole) -> UserRole:
        if value == UserRole.ADMIN:
            raise ValueError("Admin accounts cannot be self-registered.")
        return value

    @field_validator("password")
    @classmethod
    def check_password_complexity(cls, value: str) -> str:
        return validate_password_strength(value)


class RegisterResponse(BaseModel):
    """Response returned after successful registration."""

    user: UserPublic
    email_verification_required: bool = True
    dev_verification_token: Optional[str] = Field(
        default=None,
        description="Populated only when EXPOSE_AUTH_DEBUG_TOKENS=true in local dev/test.",
    )


class LoginRequest(BaseModel):
    """Credentials for email + password authentication."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value


class TokenResponse(BaseModel):
    """JWT access token envelope returned on successful login."""

    access_token: str
    token_type: str = "bearer"
    expires_in: int
    expires_at: datetime
    user: UserPublic


class ChangePasswordRequest(BaseModel):
    """Payload to update password for an authenticated account."""

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def ensure_password_changed(self) -> "ChangePasswordRequest":
        if self.current_password == self.new_password:
            raise ValueError("New password must be different from your current password.")
        return self


class ForgotPasswordRequest(BaseModel):
    """Request to initiate a password reset token."""

    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value


class ForgotPasswordResponse(BaseModel):
    """Enumeration-safe response for forgot-password requests."""

    detail: str
    dev_reset_token: Optional[str] = Field(
        default=None,
        description="Populated only when EXPOSE_AUTH_DEBUG_TOKENS=true in local dev/test.",
    )


class ResetPasswordRequest(BaseModel):
    """Payload to complete a password reset using a single-use token."""

    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return validate_password_strength(value)


class VerifyEmailRequest(BaseModel):
    """Payload to verify an email address with a single-use token."""

    token: str = Field(..., min_length=16, max_length=256)


class ResendVerificationRequest(BaseModel):
    """Request to reissue an email verification token."""

    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower() if isinstance(value, str) else value


class ResendVerificationResponse(BaseModel):
    """Enumeration-safe response for verification email resend."""

    detail: str
    dev_verification_token: Optional[str] = Field(
        default=None,
        description="Populated only when EXPOSE_AUTH_DEBUG_TOKENS=true in local dev/test.",
    )


class AccountStatusUpdateRequest(BaseModel):
    """Admin payload to activate, pend, or suspend/deactivate a user account."""

    account_status: AccountStatus
    reason: Optional[str] = Field(default=None, max_length=300)


class UserListResponse(BaseModel):
    """Paginated user directory response for administrators."""

    items: List[UserPublic]
    total: int
