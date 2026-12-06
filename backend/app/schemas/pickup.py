"""Pydantic schemas for pickup scheduling, collector assignment, proof upload, and history."""

from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional
import uuid

from pydantic import BaseModel, Field, field_validator

from app.models.enums import OrderStatus, PickupStatus


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class PickupCreate(BaseModel):
    """Payload to schedule a pickup for a confirmed order."""

    order_id: uuid.UUID
    pickup_date: datetime
    time_slot: Optional[str] = Field(default=None, max_length=60)
    pickup_address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    city: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=20)
    pickup_latitude: Optional[Decimal] = Field(default=None, ge=Decimal("-90"), le=Decimal("90"))
    pickup_longitude: Optional[Decimal] = Field(default=None, ge=Decimal("-180"), le=Decimal("180"))
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("time_slot", "pickup_address", "city", "pincode", "notes", mode="before")
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class PickupAssignRequest(BaseModel):
    """Admin payload assigning a verified collector to a pickup."""

    collector_id: uuid.UUID = Field(
        ...,
        description="Collector's User ID or CollectorProfile ID.",
    )
    notes: Optional[str] = Field(default=None, max_length=300)


class PickupStatusUpdateRequest(BaseModel):
    """Payload to advance or update a pickup's field execution status."""

    pickup_status: PickupStatus
    reported_latitude: Optional[Decimal] = Field(default=None, ge=Decimal("-90"), le=Decimal("90"))
    reported_longitude: Optional[Decimal] = Field(default=None, ge=Decimal("-180"), le=Decimal("180"))
    item_verified: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("notes", mode="before")
    @classmethod
    def trim_notes(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class PickupCustomerContact(BaseModel):
    """Customer contact details disclosed only to authorized field/order participants."""

    customer_id: uuid.UUID
    full_name: str
    phone_number: Optional[str] = None
    email: Optional[str] = None


class PickupCollectorSummary(BaseModel):
    """Assigned collector summary attached to pickup responses."""

    collector_id: uuid.UUID
    full_name: str
    phone_number: Optional[str] = None
    vehicle_type: Optional[str] = None


class PickupPublic(BaseModel):
    """Serialized pickup record including proof URLs, GPS honesty flag, and history."""

    id: uuid.UUID
    order_id: uuid.UUID
    collector_id: Optional[uuid.UUID] = None
    pickup_date: datetime
    time_slot: Optional[str] = None
    pickup_address: str
    city: Optional[str] = None
    pincode: Optional[str] = None
    pickup_latitude: Optional[Decimal] = None
    pickup_longitude: Optional[Decimal] = None
    reported_latitude: Optional[Decimal] = None
    reported_longitude: Optional[Decimal] = None
    gps_location_verified: bool
    pickup_status: PickupStatus
    item_verified: bool
    item_verification_notes: Optional[str] = None
    proof_image_urls: List[str] = Field(default_factory=list)
    verification_details: Optional[Dict[str, Any]] = None
    status_history: List[Dict[str, Any]] = Field(default_factory=list)
    assigned_at: Optional[datetime] = None
    arrived_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    order_status: Optional[OrderStatus] = None
    product_name: Optional[str] = None
    customer_contact: Optional[PickupCustomerContact] = None
    collector: Optional[PickupCollectorSummary] = None


class PickupListResponse(BaseModel):
    """Paginated pickup schedule / history list."""

    items: List[PickupPublic]
    total: int
    page: int
    page_size: int
    total_pages: int


class PickupProofUploadResponse(BaseModel):
    """Response returned after collector uploads pickup proof photo."""

    pickup_id: uuid.UUID
    uploaded_url: str
    proof_image_urls: List[str]
    pickup_status: PickupStatus
    item_verified: bool
    gps_location_verified: bool
