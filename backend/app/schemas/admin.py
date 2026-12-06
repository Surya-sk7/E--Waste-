"""Pydantic schemas for Admin Dashboard, Analytics, Moderation, Complaints, and Audit Logs."""

from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import (
    AccountStatus,
    ComplaintPriority,
    ComplaintStatus,
    ListingCondition,
    ListingStatus,
    OrderStatus,
    PaymentStatus,
    PickupStatus,
    UserRole,
)

_MODERATABLE_LISTING_STATUSES = {
    ListingStatus.ACTIVE,
    ListingStatus.REJECTED,
    ListingStatus.CANCELLED,
    ListingStatus.DRAFT,
}


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class AdminCategoryStat(BaseModel):
    """Per-category listing and weight breakdown."""

    category_id: uuid.UUID
    category_name: str
    total_listings: int
    active_listings: int
    completed_listings: int
    total_weight_kg: Decimal


class AdminTransactionStats(BaseModel):
    """Platform transaction volume and value breakdown."""

    total_orders: int
    pending_orders: int
    confirmed_orders: int
    pickup_scheduled_orders: int
    in_transit_orders: int
    completed_orders: int
    cancelled_orders: int
    total_transaction_value: Decimal
    completed_transaction_value: Decimal


class AdminDashboardResponse(BaseModel):
    """Complete summary payload powering the Admin Overview dashboard."""

    total_registered_users: int
    total_individual_users: int
    total_businesses: int
    total_recyclers: int
    total_verified_recyclers: int
    total_collectors: int
    total_verified_collectors: int
    total_listings: int
    total_active_listings: int
    total_completed_orders: int
    pending_offers: int
    pending_pickup_requests: int
    pending_recycler_verifications: int
    pending_collector_verifications: int
    total_reward_points_distributed: int
    total_certificates_issued: int
    open_complaints: int
    category_statistics: List[AdminCategoryStat]
    transaction_statistics: AdminTransactionStats


class AdminMonthlyTrendPoint(BaseModel):
    """Monthly trend aggregation for admin analytics charts."""

    month: str
    listings_created: int
    orders_created: int
    orders_completed: int
    completed_value: Decimal
    rewards_distributed: int


class AdminAnalyticsResponse(BaseModel):
    """Detailed platform analytics breakdowns."""

    category_statistics: List[AdminCategoryStat]
    transaction_statistics: AdminTransactionStats
    user_role_breakdown: Dict[str, int]
    listing_status_breakdown: Dict[str, int]
    pickup_status_breakdown: Dict[str, int]
    total_estimated_recycled_weight_kg: Decimal
    monthly_activity: List[AdminMonthlyTrendPoint]


class AdminUserSummary(BaseModel):
    """Privacy-minimized user record for admin tables (masks full email/street address)."""

    id: uuid.UUID
    full_name: str
    email_masked: str
    role: UserRole
    city: Optional[str] = None
    state: Optional[str] = None
    account_status: AccountStatus
    email_verified: bool
    last_login_at: Optional[datetime] = None
    created_at: datetime


class AdminUserListResponse(BaseModel):
    items: List[AdminUserSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminListingSummary(BaseModel):
    """Operational listing view for admin moderation without private street details."""

    id: uuid.UUID
    product_name: str
    category_name: Optional[str] = None
    brand: Optional[str] = None
    condition: ListingCondition
    quantity: int
    weight: Optional[Decimal] = None
    estimated_price: Optional[Decimal] = None
    city: Optional[str] = None
    pincode: Optional[str] = None
    status: ListingStatus
    seller_id: uuid.UUID
    seller_display_name: str
    created_at: datetime
    updated_at: datetime


class AdminListingListResponse(BaseModel):
    items: List[AdminListingSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminListingModerationRequest(BaseModel):
    """Validated moderation decision for a marketplace listing."""

    status: ListingStatus
    reason: Optional[str] = Field(default=None, max_length=300)

    @field_validator("reason", mode="before")
    @classmethod
    def trim_reason(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)

    @field_validator("status")
    @classmethod
    def validate_moderation_status(cls, value: ListingStatus) -> ListingStatus:
        if value not in _MODERATABLE_LISTING_STATUSES:
            allowed = ", ".join(
                s.value for s in sorted(_MODERATABLE_LISTING_STATUSES, key=lambda x: x.value)
            )
            raise ValueError(f"Moderation status must be one of: {allowed}.")
        return value

    @model_validator(mode="after")
    def require_reason_for_rejection_or_removal(self) -> "AdminListingModerationRequest":
        if self.status in {ListingStatus.REJECTED, ListingStatus.CANCELLED} and not self.reason:
            raise ValueError("A moderation 'reason' is required when rejecting or cancelling a listing.")
        return self


class AdminOrderSummary(BaseModel):
    id: uuid.UUID
    listing_id: uuid.UUID
    product_name: Optional[str] = None
    seller_id: uuid.UUID
    seller_display_name: str
    buyer_id: uuid.UUID
    buyer_display_name: str
    agreed_price: Decimal
    order_status: OrderStatus
    payment_status: PaymentStatus
    created_at: datetime
    completed_at: Optional[datetime] = None


class AdminOrderListResponse(BaseModel):
    items: List[AdminOrderSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminPickupSummary(BaseModel):
    id: uuid.UUID
    order_id: uuid.UUID
    product_name: Optional[str] = None
    collector_id: Optional[uuid.UUID] = None
    collector_name: Optional[str] = None
    city: Optional[str] = None
    pincode: Optional[str] = None
    pickup_date: datetime
    pickup_status: PickupStatus
    item_verified: bool
    gps_location_verified: bool
    created_at: datetime
    completed_at: Optional[datetime] = None


class AdminPickupListResponse(BaseModel):
    items: List[AdminPickupSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class ComplaintCreate(BaseModel):
    """Payload for authenticated users to file a support/dispute complaint."""

    subject: str = Field(..., min_length=4, max_length=200)
    category: str = Field(default="general", min_length=2, max_length=80)
    description: str = Field(..., min_length=10, max_length=3000)
    priority: ComplaintPriority = ComplaintPriority.MEDIUM
    order_id: Optional[uuid.UUID] = None
    listing_id: Optional[uuid.UUID] = None

    @field_validator("subject", "category", "description", mode="before")
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class AdminComplaintStatusUpdateRequest(BaseModel):
    """Validated status & resolution update for a complaint."""

    status: ComplaintStatus
    resolution_notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("resolution_notes", mode="before")
    @classmethod
    def trim_notes(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)

    @model_validator(mode="after")
    def require_notes_on_close(self) -> "AdminComplaintStatusUpdateRequest":
        if (
            self.status in {ComplaintStatus.RESOLVED, ComplaintStatus.DISMISSED}
            and not self.resolution_notes
        ):
            raise ValueError(
                "Please provide 'resolution_notes' when resolving or dismissing a complaint."
            )
        return self


class ComplaintPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    reporter_id: uuid.UUID
    order_id: Optional[uuid.UUID] = None
    listing_id: Optional[uuid.UUID] = None
    subject: str
    category: str
    description: str
    priority: ComplaintPriority
    status: ComplaintStatus
    resolution_notes: Optional[str] = None
    resolved_by_admin_id: Optional[uuid.UUID] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ComplaintListResponse(BaseModel):
    items: List[ComplaintPublic]
    total: int
    page: int
    page_size: int
    total_pages: int


class AuditLogPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    admin_id: Optional[uuid.UUID] = None
    admin_email_masked: Optional[str] = None
    action: str
    entity_type: str
    entity_id: str
    summary: str
    details: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogPublic]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminPendingRecyclerListResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    page_size: int
    total_pages: int
