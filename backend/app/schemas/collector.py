"""Pydantic schemas for collection partner onboarding, profiles, and verification."""

from datetime import datetime
import re
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.enums import CollectorVerificationStatus
from app.schemas.auth import validate_password_strength


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class CollectorRegisterRequest(BaseModel):
    """Register a collector user account + profile, or attach profile to current collector."""

    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=8, max_length=72)
    phone_number: Optional[str] = Field(default=None, max_length=30)

    vehicle_type: Optional[str] = Field(default=None, max_length=80)
    vehicle_number: Optional[str] = Field(default=None, max_length=40)
    license_number: Optional[str] = Field(default=None, max_length=80)
    service_city: str = Field(..., min_length=2, max_length=100)
    service_pincodes: List[str] = Field(default_factory=list, max_length=50)
    is_available: bool = True

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: Optional[str]) -> Optional[str]:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("password")
    @classmethod
    def check_password(cls, value: Optional[str]) -> Optional[str]:
        if value is not None:
            return validate_password_strength(value)
        return None

    @field_validator(
        "full_name",
        "phone_number",
        "vehicle_type",
        "vehicle_number",
        "license_number",
        "service_city",
        mode="before",
    )
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)

    @field_validator("service_pincodes", mode="before")
    @classmethod
    def validate_pincodes(cls, value: Optional[List[str]]) -> List[str]:
        if not value:
            return []
        cleaned: List[str] = []
        for pin in value:
            if isinstance(pin, str) and pin.strip():
                p = pin.strip()
                if not re.fullmatch(r"[A-Za-z0-9\-\s]{4,12}", p):
                    raise ValueError(f"Invalid pincode '{p}'.")
                cleaned.append(p)
        return cleaned


class CollectorProfileUpdate(BaseModel):
    """Editable collector availability, vehicle, and service area fields."""

    vehicle_type: Optional[str] = Field(default=None, max_length=80)
    vehicle_number: Optional[str] = Field(default=None, max_length=40)
    license_number: Optional[str] = Field(default=None, max_length=80)
    service_city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    service_pincodes: Optional[List[str]] = Field(default=None, max_length=50)
    is_available: Optional[bool] = None

    @field_validator(
        "vehicle_type",
        "vehicle_number",
        "license_number",
        "service_city",
        mode="before",
    )
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class CollectorPublic(BaseModel):
    """Public/overview collector profile omitting sensitive license & ID doc fields."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    vehicle_type: Optional[str] = None
    service_city: Optional[str] = None
    service_pincodes: List[str] = Field(default_factory=list)
    is_available: bool
    verification_status: CollectorVerificationStatus
    is_verified: bool
    completed_pickups_count: int
    created_at: datetime
    updated_at: datetime


class CollectorConfidentialDetail(CollectorPublic):
    """Full collector profile including confidential IDs (Owner & Admin only)."""

    email: EmailStr
    phone_number: Optional[str] = None
    vehicle_number: Optional[str] = None
    license_number: Optional[str] = None
    id_document_url: Optional[str] = None
    verification_submitted_at: Optional[datetime] = None
    verified_at: Optional[datetime] = None
    verified_by_admin_id: Optional[uuid.UUID] = None
    verification_notes: Optional[str] = None


class CollectorRegisterResponse(BaseModel):
    """Response returned on collector registration."""

    collector: CollectorConfidentialDetail
    access_token: Optional[str] = None
    token_type: Optional[str] = None


class AdminCollectorApprovalRequest(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=500)


class AdminCollectorRejectionRequest(BaseModel):
    reason: str = Field(..., min_length=5, max_length=500)
