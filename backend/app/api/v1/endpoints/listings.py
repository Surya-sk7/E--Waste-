"""E-waste marketplace listing management, search, filtering, and image upload endpoints."""

from decimal import Decimal
from typing import Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import (
    get_current_active_user,
    get_optional_current_active_user,
)
from app.database.session import get_db
from app.models.enums import ListingCondition, ListingStatus
from app.models.user import User
from app.schemas.listing import (
    CategoryPublic,
    ListingCreate,
    ListingImageUploadResponse,
    ListingListResponse,
    ListingPublic,
    ListingSortBy,
    ListingUpdate,
)
from app.services import listing_service

router = APIRouter(prefix="/listings", tags=["E-Waste Listings"])


@router.get(
    "/categories",
    response_model=List[CategoryPublic],
    status_code=status.HTTP_200_OK,
    summary="List active e-waste categories",
    description="Return all active e-waste categories (seeds the 10 platform defaults if empty).",
)
def get_categories(db: Session = Depends(get_db)) -> List[CategoryPublic]:
    categories = listing_service.ensure_default_categories(db)
    return [CategoryPublic.model_validate(cat) for cat in categories]


@router.get(
    "/my-listings",
    response_model=ListingListResponse,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated user's listings",
    description="List all e-waste listings owned by the current user across all statuses.",
)
def get_my_listings(
    listing_status: Optional[ListingStatus] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, min_length=1, max_length=120),
    category_id: Optional[uuid.UUID] = Query(default=None),
    category: Optional[str] = Query(default=None, max_length=120),
    brand: Optional[str] = Query(default=None, max_length=100),
    condition: Optional[ListingCondition] = Query(default=None),
    sort_by: ListingSortBy = Query(default=ListingSortBy.NEWEST),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ListingListResponse:
    items, total, total_pages = listing_service.list_listings(
        db,
        status_filter=listing_status,
        owner_id=current_user.id,
        search=search,
        category_id=category_id,
        category=category,
        brand=brand,
        condition=condition,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )
    return ListingListResponse(
        items=[ListingPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post(
    "",
    response_model=ListingPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new e-waste listing",
    description="Create a new e-waste product listing for authenticated individuals, businesses, or users.",
)
def create_listing(
    payload: ListingCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ListingPublic:
    listing = listing_service.create_listing(
        db,
        current_user=current_user,
        payload=payload,
    )
    return ListingPublic.model_validate(listing)


@router.get(
    "",
    response_model=ListingListResponse,
    status_code=status.HTTP_200_OK,
    summary="Browse active e-waste listings",
    description=(
        "Search active marketplace listings by product name and filter by category, brand, "
        "condition, location, pincode, or price range with sorting and pagination."
    ),
)
def list_active_listings(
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
    db: Session = Depends(get_db),
) -> ListingListResponse:
    items, total, total_pages = listing_service.list_listings(
        db,
        status_filter=ListingStatus.ACTIVE,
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
    return ListingListResponse(
        items=[ListingPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/{listing_id}",
    response_model=ListingPublic,
    status_code=status.HTTP_200_OK,
    summary="Get e-waste listing details",
    description="Retrieve a single listing. Active listings are public; non-active listings require owner or admin.",
)
def get_listing_detail(
    listing_id: uuid.UUID,
    viewer: Optional[User] = Depends(get_optional_current_active_user),
    db: Session = Depends(get_db),
) -> ListingPublic:
    listing = listing_service.get_listing_for_viewer(
        db,
        listing_id=listing_id,
        viewer=viewer,
    )
    return ListingPublic.model_validate(listing)


@router.put(
    "/{listing_id}",
    response_model=ListingPublic,
    status_code=status.HTTP_200_OK,
    summary="Update e-waste listing details",
    description="Update an e-waste listing. Only the listing owner (or an admin) may modify it.",
)
def update_listing(
    listing_id: uuid.UUID,
    payload: ListingUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ListingPublic:
    listing = listing_service.update_listing(
        db,
        listing_id=listing_id,
        current_user=current_user,
        payload=payload,
    )
    return ListingPublic.model_validate(listing)


@router.delete(
    "/{listing_id}",
    status_code=status.HTTP_200_OK,
    summary="Deactivate or delete an e-waste listing",
    description=(
        "Soft-deactivate a listing (sets status='cancelled') by default, or permanently "
        "remove it when permanent=true and no linked order exists. Owner or admin only."
    ),
)
def delete_listing(
    listing_id: uuid.UUID,
    permanent: bool = Query(default=False),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    action, listing = listing_service.delete_or_deactivate_listing(
        db,
        listing_id=listing_id,
        current_user=current_user,
        permanent=permanent,
    )
    return {
        "detail": f"Listing {action} successfully.",
        "listing_id": str(listing_id),
        "status": listing.status.value if action == "deactivated" else "deleted",
    }


@router.post(
    "/{listing_id}/image",
    response_model=ListingImageUploadResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload product image for a listing",
    description=(
        "Validate JPEG/PNG/WebP format and file size, save to configurable file storage, "
        "and persist only the image URL reference in PostgreSQL."
    ),
)
async def upload_listing_image(
    listing_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ListingImageUploadResponse:
    uploaded_url, listing = await listing_service.attach_listing_image(
        db,
        listing_id=listing_id,
        current_user=current_user,
        file=file,
    )
    return ListingImageUploadResponse(
        listing_id=listing.id,
        uploaded_url=uploaded_url,
        image_url=listing.image_url,
        image_urls=list(listing.image_urls or []),
    )
