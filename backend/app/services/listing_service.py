"""Business logic for e-waste categories, listings, filtering, pagination, and image uploads."""

import math
from decimal import Decimal
from typing import List, Optional, Tuple
import uuid

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.dependencies.auth import ensure_owner_or_admin
from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.models.category import EWasteCategory
from app.models.enums import CategoryStatus, ListingCondition, ListingStatus
from app.models.listing import EWasteListing
from app.models.order import Order
from app.models.user import User
from app.schemas.listing import ListingCreate, ListingSortBy, ListingUpdate
from app.services.storage_service import get_storage_service

DEFAULT_CATEGORIES: List[Tuple[str, str, str]] = [
    ("Mobile phones", "Smartphones, feature phones, and cellular handsets", "smartphone"),
    ("Laptops", "Notebooks, ultrabooks, and business laptops", "laptop"),
    ("Computers", "Desktop towers, workstations, all-in-ones, and servers", "monitor"),
    ("Batteries", "Lithium-ion, laptop, UPS, and lead-acid rechargeable packs", "battery-charging"),
    ("Televisions", "LED, OLED, LCD, and smart television panels", "tv"),
    ("Printers", "Laser, inkjet, multifunction, and office scanners", "printer"),
    ("Refrigerators", "Domestic and commercial cooling appliances", "refrigerator"),
    ("Electronic accessories", "Chargers, cables, routers, keyboards, and peripherals", "cable"),
    ("Circuit boards", "Motherboards, PCBs, RAM modules, and processor boards", "cpu"),
    ("Other electronic waste", "Miscellaneous household or commercial e-waste equipment", "recycle"),
]


def ensure_default_categories(db: Session) -> List[EWasteCategory]:
    """Idempotently ensure the 10 standard e-waste categories exist in the database."""
    existing_names = set(db.scalars(select(EWasteCategory.category_name)).all())
    added = False
    for name, description, icon in DEFAULT_CATEGORIES:
        if name not in existing_names:
            db.add(
                EWasteCategory(
                    category_name=name,
                    description=description,
                    icon=icon,
                    status=CategoryStatus.ACTIVE,
                )
            )
            added = True
    if added:
        db.commit()

    return list(
        db.scalars(
            select(EWasteCategory)
            .where(EWasteCategory.status == CategoryStatus.ACTIVE)
            .order_by(EWasteCategory.category_name.asc())
        ).all()
    )


def _resolve_category(
    db: Session,
    *,
    category_id: Optional[uuid.UUID],
    category_name: Optional[str],
) -> EWasteCategory:
    if category_id is not None:
        category = db.scalar(
            select(EWasteCategory).where(
                EWasteCategory.id == category_id,
                EWasteCategory.status == CategoryStatus.ACTIVE,
            )
        )
        if category is None:
            raise NotFoundException("Active e-waste category not found.")
        return category

    if category_name:
        normalized = category_name.strip().lower()
        category = db.scalar(
            select(EWasteCategory).where(
                func.lower(EWasteCategory.category_name) == normalized,
                EWasteCategory.status == CategoryStatus.ACTIVE,
            )
        )
        if category is None:
            ensure_default_categories(db)
            category = db.scalar(
                select(EWasteCategory).where(
                    func.lower(EWasteCategory.category_name) == normalized,
                    EWasteCategory.status == CategoryStatus.ACTIVE,
                )
            )
        if category is None:
            raise NotFoundException(f"E-waste category '{category_name}' not found.")
        return category

    raise BadRequestException("Provide either 'category_id' or 'category_name'.")


def _normalize_gallery(
    image_url: Optional[str],
    image_urls: Optional[List[str]],
) -> Tuple[Optional[str], List[str]]:
    gallery: List[str] = []
    if image_url:
        gallery.append(image_url)
    for url in image_urls or []:
        if url not in gallery:
            gallery.append(url)
    primary = gallery[0] if gallery else None
    return primary, gallery


def create_listing(db: Session, *, current_user: User, payload: ListingCreate) -> EWasteListing:
    """Create a new e-waste listing owned by the authenticated user."""
    category = _resolve_category(
        db,
        category_id=payload.category_id,
        category_name=payload.category_name,
    )
    primary_image, gallery = _normalize_gallery(payload.image_url, payload.image_urls)

    listing = EWasteListing(
        user_id=current_user.id,
        category_id=category.id,
        product_name=payload.product_name,
        brand=payload.brand,
        model=payload.model,
        condition=payload.condition,
        quantity=payload.quantity,
        weight=payload.weight,
        estimated_price=payload.estimated_price,
        description=payload.description,
        image_url=primary_image,
        image_urls=gallery or None,
        pickup_address=payload.pickup_address,
        city=payload.city or current_user.city,
        state=payload.state or current_user.state,
        pincode=payload.pincode or current_user.pincode,
        status=payload.status,
    )
    db.add(listing)
    db.commit()
    return get_listing_with_relations(db, listing.id)


def get_listing_with_relations(db: Session, listing_id: uuid.UUID) -> EWasteListing:
    """Fetch a listing with category and seller summary eagerly loaded."""
    listing = db.scalar(
        select(EWasteListing)
        .options(
            selectinload(EWasteListing.category),
            selectinload(EWasteListing.user),
        )
        .where(EWasteListing.id == listing_id)
    )
    if listing is None:
        raise NotFoundException("E-waste listing not found.")
    return listing


def get_listing_for_viewer(
    db: Session,
    *,
    listing_id: uuid.UUID,
    viewer: Optional[User],
) -> EWasteListing:
    """Allow public viewing of active listings; restrict non-active listings to owner/admin."""
    listing = get_listing_with_relations(db, listing_id)
    if listing.status != ListingStatus.ACTIVE:
        if viewer is None:
            raise NotFoundException("E-waste listing not found.")
        ensure_owner_or_admin(listing.user_id, viewer)
    return listing


def update_listing(
    db: Session,
    *,
    listing_id: uuid.UUID,
    current_user: User,
    payload: ListingUpdate,
) -> EWasteListing:
    """Update listing details after verifying ownership (or admin privileges)."""
    listing = get_listing_with_relations(db, listing_id)
    ensure_owner_or_admin(listing.user_id, current_user)

    update_data = payload.model_dump(exclude_unset=True)
    new_cat_id = update_data.pop("category_id", None)
    new_cat_name = update_data.pop("category_name", None)
    if new_cat_id is not None or new_cat_name is not None:
        category = _resolve_category(
            db,
            category_id=new_cat_id,
            category_name=new_cat_name,
        )
        listing.category_id = category.id

    has_image_url = "image_url" in update_data
    has_image_urls = "image_urls" in update_data
    next_image_url = update_data.pop("image_url", listing.image_url)
    next_image_urls = update_data.pop("image_urls", listing.image_urls)
    if has_image_url or has_image_urls:
        primary, gallery = _normalize_gallery(next_image_url, next_image_urls)
        listing.image_url = primary
        listing.image_urls = gallery or None

    for field, value in update_data.items():
        setattr(listing, field, value)

    db.commit()
    return get_listing_with_relations(db, listing.id)


def delete_or_deactivate_listing(
    db: Session,
    *,
    listing_id: uuid.UUID,
    current_user: User,
    permanent: bool = False,
) -> Tuple[str, EWasteListing]:
    """
    Deactivate a listing (status='cancelled') by default, or permanently delete it
    when permanent=True and no linked order exists.
    """
    listing = db.scalar(
        select(EWasteListing)
        .options(
            selectinload(EWasteListing.category),
            selectinload(EWasteListing.user),
        )
        .where(EWasteListing.id == listing_id)
    )
    if listing is None:
        raise NotFoundException("E-waste listing not found.")

    ensure_owner_or_admin(listing.user_id, current_user)

    if permanent:
        has_order = db.scalar(select(Order.id).where(Order.listing_id == listing.id).limit(1))
        if has_order is not None:
            raise ConflictException(
                "Cannot permanently delete a listing linked to an existing order."
            )
        storage = get_storage_service()
        for url in set(([listing.image_url] if listing.image_url else []) + (listing.image_urls or [])):
            storage.delete_by_url(url)
        db.delete(listing)
        db.commit()
        return "deleted", listing

    if listing.status in {ListingStatus.SOLD, ListingStatus.COMPLETED}:
        raise BadRequestException(
            f"Cannot deactivate a listing already marked as '{listing.status.value}'."
        )

    listing.status = ListingStatus.CANCELLED
    db.commit()
    return "deactivated", get_listing_with_relations(db, listing.id)


async def attach_listing_image(
    db: Session,
    *,
    listing_id: uuid.UUID,
    current_user: User,
    file: UploadFile,
) -> Tuple[str, EWasteListing]:
    """Validate and upload an image via storage service and store only its URL in PostgreSQL."""
    listing = get_listing_with_relations(db, listing_id)
    ensure_owner_or_admin(listing.user_id, current_user)

    storage = get_storage_service()
    uploaded_url = await storage.save_listing_image(listing.id, file)

    gallery = list(listing.image_urls or [])
    if listing.image_url and listing.image_url not in gallery:
        gallery.insert(0, listing.image_url)
    gallery.append(uploaded_url)

    listing.image_url = listing.image_url or uploaded_url
    listing.image_urls = gallery
    db.commit()
    return uploaded_url, get_listing_with_relations(db, listing.id)


def _apply_listing_filters(
    stmt,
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
):
    if search and search.strip():
        term = f"%{search.strip()}%"
        stmt = stmt.where(EWasteListing.product_name.ilike(term))
    if category_id is not None:
        stmt = stmt.where(EWasteListing.category_id == category_id)
    if category and category.strip():
        cat_term = f"%{category.strip()}%"
        stmt = stmt.join(EWasteListing.category).where(
            EWasteCategory.category_name.ilike(cat_term)
        )
    if brand and brand.strip():
        stmt = stmt.where(EWasteListing.brand.ilike(f"%{brand.strip()}%"))
    if condition is not None:
        stmt = stmt.where(EWasteListing.condition == condition)
    if location and location.strip():
        loc_term = f"%{location.strip()}%"
        stmt = stmt.where(
            or_(
                EWasteListing.city.ilike(loc_term),
                EWasteListing.state.ilike(loc_term),
                EWasteListing.pickup_address.ilike(loc_term),
            )
        )
    if pincode and pincode.strip():
        stmt = stmt.where(EWasteListing.pincode == pincode.strip())
    if min_price is not None:
        stmt = stmt.where(EWasteListing.estimated_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(EWasteListing.estimated_price <= max_price)
    return stmt


def _apply_listing_sort(stmt, sort_by: ListingSortBy):
    if sort_by == ListingSortBy.OLDEST:
        return stmt.order_by(EWasteListing.created_at.asc())
    if sort_by == ListingSortBy.PRICE_ASC:
        return stmt.order_by(
            EWasteListing.estimated_price.asc().nulls_last(),
            EWasteListing.created_at.desc(),
        )
    if sort_by == ListingSortBy.PRICE_DESC:
        return stmt.order_by(
            EWasteListing.estimated_price.desc().nulls_last(),
            EWasteListing.created_at.desc(),
        )
    return stmt.order_by(EWasteListing.created_at.desc())


def list_listings(
    db: Session,
    *,
    status_filter: Optional[ListingStatus] = ListingStatus.ACTIVE,
    owner_id: Optional[uuid.UUID] = None,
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
) -> Tuple[List[EWasteListing], int, int]:
    """Query listings with search, multi-attribute filters, sorting, and pagination."""
    base_query = select(EWasteListing)
    count_query = select(func.count()).select_from(EWasteListing)

    if status_filter is not None:
        base_query = base_query.where(EWasteListing.status == status_filter)
        count_query = count_query.where(EWasteListing.status == status_filter)
    if owner_id is not None:
        base_query = base_query.where(EWasteListing.user_id == owner_id)
        count_query = count_query.where(EWasteListing.user_id == owner_id)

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

    data_query = _apply_listing_sort(
        base_query.options(
            selectinload(EWasteListing.category),
            selectinload(EWasteListing.user),
        ),
        sort_by,
    ).offset(offset).limit(page_size)

    items = list(db.scalars(data_query).all())
    return items, total, total_pages
