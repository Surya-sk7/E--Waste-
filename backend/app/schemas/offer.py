"""Pydantic schemas for buyer offer submission, responses, and offer history."""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ListingCondition, ListingStatus, OfferStatus, UserRole


class OfferCreate(BaseModel):
    """Payload for a business or recycler buyer to bid on an active listing."""

    listing_id: uuid.UUID
    offered_price: Decimal = Field(..., gt=0, le=Decimal("100000000.00"))
    message: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("message", mode="before")
    @classmethod
    def trim_message(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class OfferDecisionNote(BaseModel):
    """Optional note when rejecting or withdrawing an offer."""

    reason: Optional[str] = Field(default=None, max_length=300)

    @field_validator("reason", mode="before")
    @classmethod
    def trim_reason(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class OfferListingSummary(BaseModel):
    """Compact listing metadata attached to offer views."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    product_name: str
    brand: Optional[str] = None
    model: Optional[str] = None
    condition: ListingCondition
    estimated_price: Optional[Decimal] = None
    city: Optional[str] = None
    pincode: Optional[str] = None
    status: ListingStatus


class OfferBuyerSummary(BaseModel):
    """Safe buyer summary shown to sellers reviewing incoming offers."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    role: UserRole
    city: Optional[str] = None
    state: Optional[str] = None


class OfferPublic(BaseModel):
    """Serialized offer record preserving status and decision history."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    listing_id: uuid.UUID
    buyer_id: uuid.UUID
    offered_price: Decimal
    message: Optional[str] = None
    offer_status: OfferStatus
    responded_at: Optional[datetime] = None
    response_note: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    listing: Optional[OfferListingSummary] = None
    buyer: Optional[OfferBuyerSummary] = None


class OfferListResponse(BaseModel):
    """Paginated offer history list."""

    items: List[OfferPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
