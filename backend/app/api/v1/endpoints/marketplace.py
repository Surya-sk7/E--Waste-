"""Marketplace discovery endpoint exposing active listings with seller privacy rules."""

from decimal import Decimal
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_optional_current_active_user
from app.database.session import get_db
from app.models.enums import ListingCondition
from app.models.user import User
from app.schemas.listing import ListingSortBy
from app.schemas.marketplace import MarketplaceListResponse
from app.services import marketplace_service

router = APIRouter(prefix="/marketplace", tags=["Marketplace"])


@router.get(
    "",
    response_model=MarketplaceListResponse,
    status_code=status.HTTP_200_OK,
    summary="Discover active e-waste listings",
    description=(
        "Browse active and under-offer marketplace listings with search, category, "
        "location, condition, and price filters while hiding private seller contact details."
    ),
)
def discover_marketplace(
    search: Optional[str] = Query(default=None, min_length=1, max_length=120),
    category_id: Optional[uuid.UUID] = Query(default=None),
    category: Optional[str] = Query(default=None, max_length=120),
    brand: Optional[str] = Query(default=None, max_length=100),
    condition: Optional[ListingCondition] = Query(default=None),
    location: Optional[str] = Query(default=None, max_length=150),
    pincode: Optional[str] = Query(default=None, max_length=20),
    min_price: Optional[Decimal] = Query(default=None, ge=0),
    max_price: Optional[Decimal] = Query(default=None, ge=0),
    sort_by: ListingSortBy = Query(default=ListingSortBy.NEWEST),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    _viewer: Optional[User] = Depends(get_optional_current_active_user),
    db: Session = Depends(get_db),
) -> MarketplaceListResponse:
    items, total, total_pages = marketplace_service.search_marketplace_listings(
        db,
        search=search,
        category_id=category_id,
        category=category,
        brand=brand,
        condition=condition,
        location=location,
        pincode=pincode,
        min_price=min_price,
        max_price=max_price,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )
    return MarketplaceListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
