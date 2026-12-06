"""Pydantic schemas for recycler registration, profiles, verification, and processing stats."""

from datetime import datetime
from decimal import Decimal
import re
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.enums import OrderStatus, RecyclerVerificationStatus
from app.schemas.auth import validate_password_strength


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class RecyclerProcessingStats(BaseModel):
    """Aggregate processing metrics derived from verified platform orders."""

    total_orders: int = 0
    active_orders: int = 0
    completed_orders: int = 0
    total_recycled_weight_kg: Decimal = Decimal("0.00")


class RecyclerProcessingActivityItem(BaseModel):
    """Individual processing order item tracked by a recycler."""

    order_id: uuid.UUID
    listing_id: uuid.UUID
    product_name: str
    category_name: Optional[str] = None
    weight_kg: Optional[Decimal] = None
    agreed_price: Decimal
    order_status: OrderStatus
    updated_at: datetime


class RecyclerProcessingActivityResponse(BaseModel):
    """Summary plus paginated processing activities for the logged-in recycler."""

    recycler_id: uuid.UUID
    business_name: str
    verification_status: RecyclerVerificationStatus
    stats: RecyclerProcessingStats
    items: List[RecyclerProcessingActivityItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class RecyclerRegisterRequest(BaseModel):
    """Payload to register a recycler business account and/or create a recycler profile."""

    # Account fields (required only when calling /recyclers/register unauthenticated)
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(default=None, min_length=8, max_length=72)
    phone_number: Optional[str] = Field(default=None, max_length=30)

    # Business profile & location fields
    business_name: str = Field(..., min_length=2, max_length=200)
    registration_number: str = Field(..., min_length=3, max_length=120)
    address: str = Field(..., min_length=5, max_length=300)
    location: Optional[str] = Field(default=None, max_length=150)
    city: str = Field(..., min_length=2, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: str = Field(..., min_length=4, max_length=20)
    latitude: Optional[Decimal] = Field(default=None, ge=Decimal("-90"), le=Decimal("90"))
    longitude: Optional[Decimal] = Field(default=None, ge=Decimal("-180"), le=Decimal("180"))
    service_categories: List[str] = Field(default_factory=list, max_length=20)
    service_pincodes: List[str] = Field(default_factory=list, max_length=50)
    operating_hours: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=3000)
    website: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=30)
    certification_authority: Optional[str] = Field(default=None, max_length=200)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: Optional[str]) -> Optional[str]:
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: Optional[str]) -> Optional[str]:
        if value is not None:
            return validate_password_strength(value)
        return None

    @field_validator(
        "full_name",
        "business_name",
        "registration_number",
        "address",
        "location",
        "city",
        "state",
        "operating_hours",
        "description",
        "website",
        "contact_phone",
        "certification_authority",
        mode="before",
    )
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)

    @field_validator("pincode", mode="before")
    @classmethod
    def validate_pincode(cls, value: str) -> str:
        cleaned = _clean_text(value) or ""
        if not re.fullmatch(r"[A-Za-z0-9\-\s]{4,12}", cleaned):
            raise ValueError("Pincode must be 4 to 12 alphanumeric characters.")
        return cleaned

    @field_validator("service_categories", "service_pincodes", mode="before")
    @classmethod
    def clean_lists(cls, value: Optional[List[str]]) -> List[str]:
        if not value:
            return []
        return [item.strip() for item in value if isinstance(item, str) and item.strip()]


class RecyclerProfileUpdate(BaseModel):
    """Editable business profile and location fields for an authenticated recycler."""

    business_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    location: Optional[str] = Field(default=None, max_length=150)
    city: Optional[str] = Field(default=None, min_length=2, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, min_length=4, max_length=20)
    latitude: Optional[Decimal] = Field(default=None, ge=Decimal("-90"), le=Decimal("90"))
    longitude: Optional[Decimal] = Field(default=None, ge=Decimal("-180"), le=Decimal("180"))
    service_categories: Optional[List[str]] = Field(default=None, max_length=20)
    service_pincodes: Optional[List[str]] = Field(default=None, max_length=50)
    operating_hours: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=3000)
    website: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=30)
    certification_authority: Optional[str] = Field(default=None, max_length=200)

    @field_validator(
        "business_name",
        "address",
        "location",
        "city",
        "state",
        "operating_hours",
        "description",
        "website",
        "contact_phone",
        "certification_authority",
        mode="before",
    )
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)

    @field_validator("pincode", mode="before")
    @classmethod
    def validate_pincode(cls, value: Optional[str]) -> Optional[str]:
        cleaned = _clean_text(value)
        if cleaned is not None and not re.fullmatch(r"[A-Za-z0-9\-\s]{4,12}", cleaned):
            raise ValueError("Pincode must be 4 to 12 alphanumeric characters.")
        return cleaned

    @field_validator("service_categories", "service_pincodes", mode="before")
    @classmethod
    def clean_lists(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return None
        return [item.strip() for item in value if isinstance(item, str) and item.strip()]


class RecyclerPublic(BaseModel):
    """
    Publicly visible recycler profile.
    Protects confidential business registration numbers, uploaded documents, and admin notes.
    Never asserts government certification unless evidence has been admin-verified.
    """

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    business_name: str
    location: str
    address: str
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    service_categories: List[str] = Field(default_factory=list)
    service_pincodes: List[str] = Field(default_factory=list)
    operating_hours: Optional[str] = None
    description: Optional[str] = None
    website: Optional[str] = None
    verification_status: RecyclerVerificationStatus
    is_verified: bool
    is_government_certified: bool
    certification_badge: str
    rating: Decimal
    review_count: int
    distance_km: Optional[float] = None
    processing_stats: RecyclerProcessingStats
    created_at: datetime
    updated_at: datetime


class RecyclerConfidentialDetail(RecyclerPublic):
    """Extended recycler record with confidential registration details (Owner & Admin only)."""

    registration_number: str
    contact_phone: Optional[str] = None
    certification_authority: Optional[str] = None
    registration_document_url: Optional[str] = None
    additional_document_urls: List[str] = Field(default_factory=list)
    verification_submitted_at: Optional[datetime] = None
    verified_at: Optional[datetime] = None
    verified_by_admin_id: Optional[uuid.UUID] = None
    verification_notes: Optional[str] = None


class RecyclerRegisterResponse(BaseModel):
    """Response returned on recycler onboarding/profile creation."""

    recycler: RecyclerConfidentialDetail
    access_token: Optional[str] = None
    token_type: Optional[str] = None


class RecyclerListResponse(BaseModel):
    """Paginated recycler search directory."""

    items: List[RecyclerPublic]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminRecyclerApprovalRequest(BaseModel):
    """Optional approval comments recorded by an administrator."""

    notes: Optional[str] = Field(default=None, max_length=500)


class AdminRecyclerRejectionRequest(BaseModel):
    """Required rejection reason provided by an administrator."""

    reason: str = Field(..., min_length=5, max_length=500)

    @field_validator("reason", mode="before")
    @classmethod
    def clean_reason(cls, value: str) -> str:
        cleaned = _clean_text(value)
        if not cleaned or len(cleaned) < 5:
            raise ValueError("Rejection reason must be at least 5 characters.")
        return cleaned
