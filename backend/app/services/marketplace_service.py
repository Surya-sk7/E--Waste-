"""Marketplace discovery service with seller privacy enforcement."""

from decimal import Decimal
import math
from typing import List, Optional, Tuple
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.enums import ListingCondition, ListingStatus, UserRole
from app.models.listing import EWasteListing
from app.models.user import User
from app.schemas.listing import CategoryPublic, ListingSortBy
from app.schemas.marketplace import (
    MarketplaceListingPublic,
    MarketplaceSellerPrivacyView,
)
from app.services.listing_service import _apply_listing_filters, _apply_listing_sort


def mask_seller_display_name(user: User) -> str:
    """Expose business display names, but mask surname initials for individual sellers."""
    if user.role in {UserRole.BUSINESS, UserRole.RECYCLER}:
        return user.full_name
    parts = [part for part in user.full_name.strip().split() if part]
    if len(parts) <= 1:
        return parts[0] if parts else "EcoExchange Seller"
    return f"{parts[0]} {parts[-1][0].upper()}."


def to_marketplace_listing(listing: EWasteListing) -> MarketplaceListingPublic:
    """Serialize an active listing with privacy-filtered seller fields."""
    seller_user = listing.user
    seller_view = MarketplaceSellerPrivacyView(
        seller_id=seller_user.id,
        display_name=mask_seller_display_name(seller_user),
        account_type=seller_user.role,
        city=listing.city or seller_user.city,
        state=listing.state or seller_user.state,
        pincode=listing.pincode or seller_user.pincode,
    )
    return MarketplaceListingPublic(
        id=listing.id,
        category_id=listing.category_id,
        category=(
            CategoryPublic.model_validate(listing.category)
            if listing.category is not None
            else None
        ),
        product_name=listing.product_name,
        brand=listing.brand,
        model=listing.model,
        condition=listing.condition,
        quantity=listing.quantity,
        weight=listing.weight,
        estimated_price=listing.estimated_price,
        description=listing.description,
        image_url=listing.image_url,
        image_urls=listing.image_urls,
        city=listing.city,
        state=listing.state,
        pincode=listing.pincode,
        status=listing.status,
        seller=seller_view,
        created_at=listing.created_at,
        updated_at=listing.updated_at,
    )


def search_marketplace_listings(
    db: Session,
    *,
    search: Optional[str] = None,
    category_id: Optional[uuid.UUID] = None,
    category: Optional[str] = None,
    brand: Optional[str] = None,
    condition: Optional[ListingCondition] = None,
    location: Optional[str] = None,
    pincode: Optional[str] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    sort_by: ListingSortBy = ListingSortBy.NEWEST,
    page: int = 1,
    page_size: int = 12,
) -> Tuple[List[MarketplaceListingPublic], int, int]:
    """Return active and under-offer marketplace listings ready for buyer discovery/bids."""
    open_statuses = [ListingStatus.ACTIVE, ListingStatus.UNDER_OFFER]

    base_query = select(EWasteListing).where(EWasteListing.status.in_(open_statuses))
    count_query = (
        select(func.count())
        .select_from(EWasteListing)
        .where(EWasteListing.status.in_(open_statuses))
    )

    base_query = _apply_listing_filters(
        base_query,
        search=search,
        category_id=category_id,
        category=category,
        brand=brand,
        condition=condition,
        location=location,
        pincode=pincode,
        min_price=min_price,
        max_price=max_price,
    )
    count_query = _apply_listing_filters(
        count_query,
        search=search,
        category_id=category_id,
        category=category,
        brand=brand,
        condition=condition,
        location=location,
        pincode=pincode,
        min_price=min_price,
        max_price=max_price,
    )

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        _apply_listing_sort(
            base_query.options(
                selectinload(EWasteListing.category),
                selectinload(EWasteListing.user),
            ),
            sort_by,
        )
        .offset(offset)
        .limit(page_size)
    ).all()

    return [to_marketplace_listing(item) for item in rows], total, total_pages
