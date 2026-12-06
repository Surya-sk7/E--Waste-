"""Pydantic schemas for marketplace discovery with seller privacy protection."""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict

from app.models.enums import ListingCondition, ListingStatus, UserRole
from app.schemas.listing import CategoryPublic


class MarketplaceSellerPrivacyView(BaseModel):
    """Privacy-safe seller identity (omits email, phone, and exact street address)."""

    seller_id: uuid.UUID
    display_name: str
    account_type: UserRole
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None


class MarketplaceListingPublic(BaseModel):
    """Marketplace listing card exposing only privacy-safe seller location info."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    category: Optional[CategoryPublic] = None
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
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    status: ListingStatus
    seller: MarketplaceSellerPrivacyView
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    """Paginated marketplace search response."""

    items: List[MarketplaceListingPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
