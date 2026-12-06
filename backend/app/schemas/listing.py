"""Pydantic schemas for e-waste categories, listings, filters, and image uploads."""

from datetime import datetime
from decimal import Decimal
import enum
import re
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import CategoryStatus, ListingCondition, ListingStatus, UserRole

_CREATOR_ALLOWED_STATUSES = {
    ListingStatus.DRAFT,
    ListingStatus.ACTIVE,
}

_USER_SETTABLE_STATUSES = {
    ListingStatus.DRAFT,
    ListingStatus.ACTIVE,
    ListingStatus.UNDER_OFFER,
    ListingStatus.SOLD,
    ListingStatus.PICKUP_SCHEDULED,
    ListingStatus.COMPLETED,
    ListingStatus.CANCELLED,
}


class ListingSortBy(str, enum.Enum):
    NEWEST = "newest"
    OLDEST = "oldest"
    PRICE_ASC = "price_asc"
    PRICE_DESC = "price_desc"


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


def _validate_image_ref(url: str) -> str:
    cleaned = url.strip()
    if not cleaned:
        raise ValueError("Image URL cannot be empty.")
    if cleaned.lower().startswith("data:"):
        raise ValueError(
            "Base64 data URLs are not permitted. Upload image files via the image upload endpoint."
        )
    if len(cleaned) > 500:
        raise ValueError("Image URL must not exceed 500 characters.")
    return cleaned


class CategoryPublic(BaseModel):
    """Public representation of an e-waste category."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    status: CategoryStatus


class ListingSellerSummary(BaseModel):
    """Safe summary of the listing owner shown on marketplace cards."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    role: UserRole
    city: Optional[str] = None
    state: Optional[str] = None


class ListingCreate(BaseModel):
    """Payload to create a new e-waste listing."""

    category_id: Optional[uuid.UUID] = None
    category_name: Optional[str] = Field(default=None, max_length=120)
    product_name: str = Field(..., min_length=2, max_length=200)
    brand: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=120)
    condition: ListingCondition
    quantity: int = Field(default=1, ge=1, le=10000)
    weight: Optional[Decimal] = Field(default=None, ge=0)
    estimated_price: Optional[Decimal] = Field(default=None, ge=0)
    description: Optional[str] = Field(default=None, max_length=4000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    image_urls: Optional[List[str]] = Field(default=None, max_length=10)
    pickup_address: str = Field(..., min_length=5, max_length=300)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=20)
    status: ListingStatus = Field(default=ListingStatus.ACTIVE)

    @field_validator(
        "product_name",
        "brand",
        "model",
        "description",
        "pickup_address",
        "city",
        "state",
        "category_name",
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

    @field_validator("image_url", mode="before")
    @classmethod
    def validate_single_image_url(cls, value: Optional[str]) -> Optional[str]:
        cleaned = _clean_text(value)
        return _validate_image_ref(cleaned) if cleaned is not None else None

    @field_validator("image_urls")
    @classmethod
    def validate_image_gallery(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return None
        return [_validate_image_ref(item) for item in value]

    @field_validator("status")
    @classmethod
    def validate_initial_status(cls, value: ListingStatus) -> ListingStatus:
        if value not in _CREATOR_ALLOWED_STATUSES:
            raise ValueError("New listings can only start as 'draft' or 'active'.")
        return value

    @model_validator(mode="after")
    def ensure_category_reference(self) -> "ListingCreate":
        if self.category_id is None and not self.category_name:
            raise ValueError("Provide either 'category_id' or 'category_name'.")
        return self


class ListingUpdate(BaseModel):
    """Payload to update an existing e-waste listing owned by the caller."""

    category_id: Optional[uuid.UUID] = None
    category_name: Optional[str] = Field(default=None, max_length=120)
    product_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    brand: Optional[str] = Field(default=None, max_length=100)
    model: Optional[str] = Field(default=None, max_length=120)
    condition: Optional[ListingCondition] = None
    quantity: Optional[int] = Field(default=None, ge=1, le=10000)
    weight: Optional[Decimal] = Field(default=None, ge=0)
    estimated_price: Optional[Decimal] = Field(default=None, ge=0)
    description: Optional[str] = Field(default=None, max_length=4000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    image_urls: Optional[List[str]] = Field(default=None, max_length=10)
    pickup_address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=20)
    status: Optional[ListingStatus] = None

    @field_validator(
        "product_name",
        "brand",
        "model",
        "description",
        "pickup_address",
        "city",
        "state",
        "category_name",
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

    @field_validator("image_url", mode="before")
    @classmethod
    def validate_single_image_url(cls, value: Optional[str]) -> Optional[str]:
        cleaned = _clean_text(value)
        return _validate_image_ref(cleaned) if cleaned is not None else None

    @field_validator("image_urls")
    @classmethod
    def validate_image_gallery(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return None
        return [_validate_image_ref(item) for item in value]

    @field_validator("status")
    @classmethod
    def validate_status_transition(cls, value: Optional[ListingStatus]) -> Optional[ListingStatus]:
        if value is not None and value not in _USER_SETTABLE_STATUSES:
            allowed = ", ".join(s.value for s in sorted(_USER_SETTABLE_STATUSES, key=lambda x: x.value))
            raise ValueError(f"Status must be one of: {allowed}.")
        return value


class ListingPublic(BaseModel):
    """Serialized listing response returned by marketplace and user endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    category_id: uuid.UUID
    category: Optional[CategoryPublic] = None
    user: Optional[ListingSellerSummary] = None
    product_name: str
    brand: Optional[str] = None
    model: Optional[str] = None
    condition: ListingCondition
    quantity: int
    weight: Optional[Decimal] = None
    estimated_price: Optional[Decimal] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    image_urls: Optional[List[str]] = None
    pickup_address: str
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    status: ListingStatus
    created_at: datetime
    updated_at: datetime


class ListingListResponse(BaseModel):
    """Paginated listing search/discovery response."""

    items: List[ListingPublic]
    total: int
    page: int
    page_size: int
    total_pages: int


class ListingImageUploadResponse(BaseModel):
    """Response returned after uploading a product image to object/local storage."""

    listing_id: uuid.UUID
    uploaded_url: str
    image_url: Optional[str] = None
    image_urls: List[str]
