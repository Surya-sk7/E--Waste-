"""Pydantic schemas for confirmed marketplace orders and status lifecycle."""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ListingCondition, ListingStatus, OrderStatus, PaymentStatus, UserRole


class OrderCreate(BaseModel):
    """Payload to create an order from an accepted offer."""

    offer_id: uuid.UUID
    notes: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("notes", mode="before")
    @classmethod
    def trim_notes(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class OrderStatusUpdateRequest(BaseModel):
    """Payload to advance or cancel an order status."""

    order_status: OrderStatus
    payment_status: Optional[PaymentStatus] = None
    reason: Optional[str] = Field(default=None, max_length=300)

    @field_validator("reason", mode="before")
    @classmethod
    def trim_reason(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class OrderPartyDetail(BaseModel):
    """Counterparty fulfillment info visible only to transaction participants and admins."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    email: str
    phone_number: Optional[str] = None
    role: UserRole
    city: Optional[str] = None
    state: Optional[str] = None


class OrderListingDetail(BaseModel):
    """Listing snapshot & pickup address disclosed once an order is created."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    product_name: str
    brand: Optional[str] = None
    model: Optional[str] = None
    condition: ListingCondition
    quantity: int
    weight: Optional[Decimal] = None
    pickup_address: str
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    status: ListingStatus


class OrderPublic(BaseModel):
    """Complete transaction order record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    listing_id: uuid.UUID
    offer_id: Optional[uuid.UUID] = None
    seller_id: uuid.UUID
    buyer_id: uuid.UUID
    agreed_price: Decimal
    order_status: OrderStatus
    payment_status: PaymentStatus
    notes: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    cancellation_reason: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    listing: Optional[OrderListingDetail] = None
    seller: Optional[OrderPartyDetail] = None
    buyer: Optional[OrderPartyDetail] = None


class OrderListResponse(BaseModel):
    """Paginated order history list."""

    items: List[OrderPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
