"""Service layer for recycler onboarding, verification workflow, nearby search, and processing stats."""

from datetime import datetime, timezone
from decimal import Decimal
import math
from typing import Dict, List, Optional, Tuple, Union
import uuid

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.core.security import create_access_token, hash_password
from app.models.enums import (
    AccountStatus,
    OrderStatus,
    RecyclerVerificationStatus,
    UserRole,
)
from app.models.listing import EWasteListing
from app.models.order import Order
from app.models.recycler_profile import RecyclerProfile
from app.models.user import User
from app.schemas.recycler import (
    RecyclerConfidentialDetail,
    RecyclerProcessingActivityItem,
    RecyclerProcessingStats,
    RecyclerProfileUpdate,
    RecyclerPublic,
    RecyclerRegisterRequest,
)
from app.services import audit_service, notification_service
from app.services.storage_service import get_storage_service

_COMPLETED_ORDER_STATUSES = {OrderStatus.COMPLETED}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in kilometers between two WGS84 coordinates."""
    radius_earth_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return round(radius_earth_km * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def _build_certification_flags(recycler: RecyclerProfile) -> Tuple[bool, bool, str]:
    """Never assert verification or government certification without verified evidence."""
    is_verified = recycler.verification_status == RecyclerVerificationStatus.VERIFIED
    has_evidence = bool(recycler.registration_document_url and recycler.verified_by_admin_id)
    is_gov_certified = bool(is_verified and has_evidence and recycler.certification_authority)

    if is_gov_certified:
        badge = f"Verified ({recycler.certification_authority})"
    elif is_verified and has_evidence:
        badge = "Verified Authorized Recycler"
    elif recycler.verification_status == RecyclerVerificationStatus.UNDER_REVIEW:
        badge = "Verification Under Review"
    elif recycler.verification_status == RecyclerVerificationStatus.REJECTED:
        badge = "Verification Rejected"
    elif recycler.verification_status == RecyclerVerificationStatus.EXPIRED:
        badge = "Verification Expired"
    else:
        badge = "Unverified Business"

    return is_verified, is_gov_certified, badge


def _get_processing_stats_map(
    db: Session,
    recycler_user_ids: List[uuid.UUID],
) -> Dict[uuid.UUID, RecyclerProcessingStats]:
    """Aggregate order processing counts and recycled weight across recyclers without N+1 queries."""
    stats_map: Dict[uuid.UUID, RecyclerProcessingStats] = {
        uid: RecyclerProcessingStats() for uid in recycler_user_ids
    }
    if not recycler_user_ids:
        return stats_map

    rows = db.execute(
        select(
            Order.buyer_id,
            Order.order_status,
            EWasteListing.weight,
            EWasteListing.quantity,
        )
        .join(EWasteListing, Order.listing_id == EWasteListing.id)
        .where(
            Order.buyer_id.in_(recycler_user_ids),
            Order.order_status != OrderStatus.CANCELLED,
        )
    ).all()

    for buyer_id, order_status, weight, quantity in rows:
        bucket = stats_map[buyer_id]
        bucket.total_orders += 1
        if order_status in _COMPLETED_ORDER_STATUSES:
            bucket.completed_orders += 1
            if weight is not None:
                bucket.total_recycled_weight_kg += Decimal(weight) * Decimal(quantity or 1)
        else:
            bucket.active_orders += 1

    return stats_map


def serialize_recycler_public(
    recycler: RecyclerProfile,
    *,
    stats: Optional[RecyclerProcessingStats] = None,
    distance_km: Optional[float] = None,
) -> RecyclerPublic:
    """Serialize public recycler profile while stripping confidential registration fields."""
    is_verified, is_gov_certified, badge = _build_certification_flags(recycler)
    return RecyclerPublic(
        id=recycler.id,
        user_id=recycler.user_id,
        business_name=recycler.business_name,
        location=recycler.location,
        address=recycler.address,
        city=recycler.city,
        state=recycler.state,
        pincode=recycler.pincode,
        latitude=recycler.latitude,
        longitude=recycler.longitude,
        service_categories=list(recycler.service_categories or []),
        service_pincodes=list(recycler.service_pincodes or []),
        operating_hours=recycler.operating_hours,
        description=recycler.description,
        website=recycler.website,
        verification_status=recycler.verification_status,
        is_verified=is_verified,
        is_government_certified=is_gov_certified,
        certification_badge=badge,
        rating=recycler.rating,
        review_count=recycler.review_count,
        distance_km=distance_km,
        processing_stats=stats or RecyclerProcessingStats(),
        created_at=recycler.created_at,
        updated_at=recycler.updated_at,
    )


def serialize_recycler_confidential(
    recycler: RecyclerProfile,
    *,
    stats: Optional[RecyclerProcessingStats] = None,
) -> RecyclerConfidentialDetail:
    """Serialize full recycler compliance/registration record for owner or Admin only."""
    is_verified, is_gov_certified, badge = _build_certification_flags(recycler)
    return RecyclerConfidentialDetail(
        id=recycler.id,
        user_id=recycler.user_id,
        business_name=recycler.business_name,
        location=recycler.location,
        address=recycler.address,
        city=recycler.city,
        state=recycler.state,
        pincode=recycler.pincode,
        latitude=recycler.latitude,
        longitude=recycler.longitude,
        service_categories=list(recycler.service_categories or []),
        service_pincodes=list(recycler.service_pincodes or []),
        operating_hours=recycler.operating_hours,
        description=recycler.description,
        website=recycler.website,
        verification_status=recycler.verification_status,
        is_verified=is_verified,
        is_government_certified=is_gov_certified,
        certification_badge=badge,
        rating=recycler.rating,
        review_count=recycler.review_count,
        processing_stats=stats or RecyclerProcessingStats(),
        created_at=recycler.created_at,
        updated_at=recycler.updated_at,
        registration_number=recycler.registration_number,
        contact_phone=recycler.contact_phone,
        certification_authority=recycler.certification_authority,
        registration_document_url=recycler.registration_document_url,
        additional_document_urls=list(recycler.additional_document_urls or []),
        verification_submitted_at=recycler.verification_submitted_at,
        verified_at=recycler.verified_at,
        verified_by_admin_id=recycler.verified_by_admin_id,
        verification_notes=recycler.verification_notes,
    )


def register_recycler(
    db: Session,
    *,
    payload: RecyclerRegisterRequest,
    current_user: Optional[User] = None,
) -> Tuple[RecyclerProfile, Optional[str]]:
    """
    Create a RecyclerProfile for an authenticated recycler user OR register a new recycler
    user account together with their business profile in a single transaction.
    """
    issued_token: Optional[str] = None

    if current_user is not None:
        if current_user.role != UserRole.RECYCLER:
            raise ForbiddenException("Only recycler accounts can create a recycler profile.")
        if db.scalar(select(RecyclerProfile.id).where(RecyclerProfile.user_id == current_user.id)):
            raise ConflictException("A recycler business profile already exists for this account.")
        recycler_user = current_user
    else:
        if not payload.full_name or not payload.email or not payload.password:
            raise BadRequestException(
                "Unauthenticated recycler registration requires 'full_name', 'email', and 'password'."
            )
        if db.scalar(select(User.id).where(User.email == payload.email)) is not None:
            raise ConflictException("An account with this email address already exists.")
        if payload.phone_number:
            if db.scalar(select(User.id).where(User.phone_number == payload.phone_number)) is not None:
                raise ConflictException("An account with this phone number already exists.")

        recycler_user = User(
            full_name=payload.full_name,
            email=payload.email,
            phone_number=payload.phone_number,
            hashed_password=hash_password(payload.password),
            role=UserRole.RECYCLER,
            address=payload.address,
            city=payload.city,
            state=payload.state,
            pincode=payload.pincode,
            account_status=AccountStatus.ACTIVE,
            email_verified=False,
            token_version=1,
        )
        db.add(recycler_user)
        db.flush()
        issued_token, _jti, _exp = create_access_token(
            subject=recycler_user.id,
            role=recycler_user.role,
            token_version=recycler_user.token_version,
        )

    existing_reg = db.scalar(
        select(RecyclerProfile.id).where(
            func.lower(RecyclerProfile.registration_number) == payload.registration_number.lower()
        )
    )
    if existing_reg is not None:
        raise ConflictException("A recycler with this registration number already exists.")

    service_pincodes = list(payload.service_pincodes)
    if payload.pincode not in service_pincodes:
        service_pincodes.insert(0, payload.pincode)

    profile = RecyclerProfile(
        user_id=recycler_user.id,
        business_name=payload.business_name,
        registration_number=payload.registration_number,
        address=payload.address,
        location=payload.location or payload.city,
        city=payload.city,
        state=payload.state,
        pincode=payload.pincode,
        latitude=payload.latitude,
        longitude=payload.longitude,
        service_categories=payload.service_categories,
        service_pincodes=service_pincodes,
        operating_hours=payload.operating_hours,
        description=payload.description,
        website=payload.website,
        contact_phone=payload.contact_phone or recycler_user.phone_number,
        certification_authority=payload.certification_authority,
        verification_status=RecyclerVerificationStatus.NOT_SUBMITTED,
        rating=Decimal("0.00"),
        review_count=0,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile, issued_token


def get_my_recycler_profile(db: Session, *, current_user: User) -> RecyclerProfile:
    if current_user.role != UserRole.RECYCLER:
        raise ForbiddenException("Only recycler accounts have a recycler business profile.")
    profile = db.scalar(
        select(RecyclerProfile).where(RecyclerProfile.user_id == current_user.id)
    )
    if profile is None:
        raise NotFoundException("Recycler business profile has not been created yet.")
    return profile


def update_recycler_profile(
    db: Session,
    *,
    current_user: User,
    payload: RecyclerProfileUpdate,
) -> RecyclerProfile:
    """Update recycler profile and locations; require re-verification if certification claims change."""
    profile = get_my_recycler_profile(db, current_user=current_user)
    update_data = payload.model_dump(exclude_unset=True)

    new_authority = update_data.get("certification_authority")
    if (
        "certification_authority" in update_data
        and new_authority != profile.certification_authority
        and profile.verification_status == RecyclerVerificationStatus.VERIFIED
    ):
        # Prevent claiming a new certification authority without fresh admin review
        profile.verification_status = RecyclerVerificationStatus.NOT_SUBMITTED
        profile.verified_at = None
        profile.verified_by_admin_id = None

    for field, value in update_data.items():
        setattr(profile, field, value)

    if "city" in update_data and "location" not in update_data and update_data["city"]:
        profile.location = update_data["city"]

    db.commit()
    db.refresh(profile)
    return profile


async def submit_verification_request(
    db: Session,
    *,
    current_user: User,
    document_file: UploadFile,
    certification_authority: Optional[str] = None,
    notes: Optional[str] = None,
) -> RecyclerProfile:
    """Upload confidential business registration evidence and request admin verification."""
    profile = get_my_recycler_profile(db, current_user=current_user)

    storage = get_storage_service()
    doc_ref = await storage.save_recycler_document(profile.id, document_file)

    extra_docs = list(profile.additional_document_urls or [])
    if profile.registration_document_url and profile.registration_document_url not in extra_docs:
        extra_docs.append(profile.registration_document_url)

    profile.registration_document_url = doc_ref
    profile.additional_document_urls = extra_docs or None
    if certification_authority is not None:
        cleaned_auth = certification_authority.strip() or None
        profile.certification_authority = cleaned_auth
    if notes is not None:
        profile.verification_notes = notes.strip() or None

    profile.verification_status = RecyclerVerificationStatus.UNDER_REVIEW
    profile.verification_submitted_at = _utc_now()
    profile.verified_at = None
    profile.verified_by_admin_id = None

    db.commit()
    db.refresh(profile)
    return profile


def admin_approve_recycler(
    db: Session,
    *,
    recycler_id: uuid.UUID,
    admin_user: User,
    notes: Optional[str] = None,
) -> RecyclerProfile:
    """Approve a recycler verification request only if supporting document evidence exists."""
    if admin_user.role != UserRole.ADMIN:
        raise ForbiddenException("Only platform administrators can approve recyclers.")

    profile = db.scalar(select(RecyclerProfile).where(RecyclerProfile.id == recycler_id))
    if profile is None:
        raise NotFoundException("Recycler profile not found.")

    if not profile.registration_document_url:
        raise BadRequestException(
            "Cannot approve recycler without an uploaded business registration document."
        )

    profile.verification_status = RecyclerVerificationStatus.VERIFIED
    profile.verified_at = _utc_now()
    profile.verified_by_admin_id = admin_user.id
    if notes is not None:
        profile.verification_notes = notes.strip() or None

    notification_service.notify_user(
        db,
        user_id=profile.user_id,
        notification_type="verification",
        reference_id=profile.id,
        title="Recycler Verification Approved",
        message=f"Your recycler profile '{profile.business_name}' has been verified by an administrator.",
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="RECYCLER_VERIFIED",
        entity_type="recycler_profile",
        entity_id=profile.id,
        summary=f"Approved verification for recycler '{profile.business_name}'.",
        details={"notes": profile.verification_notes},
    )
    db.commit()
    db.refresh(profile)
    return profile


def admin_reject_recycler(
    db: Session,
    *,
    recycler_id: uuid.UUID,
    admin_user: User,
    reason: str,
) -> RecyclerProfile:
    """Reject a recycler verification request with an audit reason."""
    if admin_user.role != UserRole.ADMIN:
        raise ForbiddenException("Only platform administrators can reject recyclers.")

    profile = db.scalar(select(RecyclerProfile).where(RecyclerProfile.id == recycler_id))
    if profile is None:
        raise NotFoundException("Recycler profile not found.")

    profile.verification_status = RecyclerVerificationStatus.REJECTED
    profile.verified_at = None
    profile.verified_by_admin_id = None
    profile.verification_notes = reason.strip()

    notification_service.notify_user(
        db,
        user_id=profile.user_id,
        notification_type="verification",
        reference_id=profile.id,
        title="Recycler Verification Rejected",
        message=f"Your recycler verification was rejected: {profile.verification_notes}",
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="RECYCLER_REJECTED",
        entity_type="recycler_profile",
        entity_id=profile.id,
        summary=f"Rejected verification for recycler '{profile.business_name}'.",
        details={"reason": profile.verification_notes},
    )
    db.commit()
    db.refresh(profile)
    return profile


def get_recycler_detail(
    db: Session,
    *,
    recycler_id: uuid.UUID,
    viewer: Optional[User] = None,
) -> Union[RecyclerConfidentialDetail, RecyclerPublic]:
    """Return confidential fields only to owner or Admin; mask/omit them for all others."""
    profile = db.scalar(select(RecyclerProfile).where(RecyclerProfile.id == recycler_id))
    if profile is None:
        raise NotFoundException("Recycler profile not found.")

    stats = _get_processing_stats_map(db, [profile.user_id]).get(profile.user_id)
    if viewer is not None and (viewer.role == UserRole.ADMIN or viewer.id == profile.user_id):
        return serialize_recycler_confidential(profile, stats=stats)
    return serialize_recycler_public(profile, stats=stats)


def search_recyclers(
    db: Session,
    *,
    search: Optional[str] = None,
    city: Optional[str] = None,
    state: Optional[str] = None,
    pincode: Optional[str] = None,
    category: Optional[str] = None,
    verified_only: bool = False,
    min_rating: Optional[Decimal] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    radius_km: Optional[float] = None,
    page: int = 1,
    page_size: int = 12,
) -> Tuple[List[RecyclerPublic], int, int]:
    """Search and filter recyclers by city, pincode, category, verified status, and proximity."""
    query = select(RecyclerProfile)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.where(RecyclerProfile.business_name.ilike(term))
    if city and city.strip():
        query = query.where(RecyclerProfile.city.ilike(f"%{city.strip()}%"))
    if state and state.strip():
        query = query.where(RecyclerProfile.state.ilike(f"%{state.strip()}%"))
    if verified_only:
        query = query.where(
            RecyclerProfile.verification_status == RecyclerVerificationStatus.VERIFIED
        )
    if min_rating is not None:
        query = query.where(RecyclerProfile.rating >= min_rating)

    candidates = list(db.scalars(query).all())

    # Apply JSON-list & geospatial filters cleanly across PostgreSQL and SQLite
    filtered_with_distance: List[Tuple[RecyclerProfile, Optional[float]]] = []
    target_pincode = pincode.strip() if pincode else None
    target_cat = category.strip().lower() if category else None

    for item in candidates:
        if target_pincode:
            covered = {item.pincode} | set(item.service_pincodes or [])
            if target_pincode not in covered:
                continue

        if target_cat:
            cats = [c.lower() for c in (item.service_categories or [])]
            if not any(target_cat in c for c in cats):
                continue

        dist_km: Optional[float] = None
        if latitude is not None and longitude is not None:
            if item.latitude is not None and item.longitude is not None:
                dist_km = _haversine_km(
                    latitude,
                    longitude,
                    float(item.latitude),
                    float(item.longitude),
                )
                if radius_km is not None and dist_km > radius_km:
                    continue
            elif radius_km is not None:
                continue

        filtered_with_distance.append((item, dist_km))

    if latitude is not None and longitude is not None:
        filtered_with_distance.sort(
            key=lambda pair: (
                pair[1] if pair[1] is not None else float("inf"),
                -float(pair[0].rating),
            )
        )
    else:
        filtered_with_distance.sort(
            key=lambda pair: (
                0 if pair[0].verification_status == RecyclerVerificationStatus.VERIFIED else 1,
                -float(pair[0].rating),
                -pair[0].review_count,
            )
        )

    total = len(filtered_with_distance)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size
    page_slice = filtered_with_distance[offset : offset + page_size]

    stats_map = _get_processing_stats_map(
        db, [profile.user_id for profile, _dist in page_slice]
    )
    items = [
        serialize_recycler_public(
            profile,
            stats=stats_map.get(profile.user_id),
            distance_km=dist,
        )
        for profile, dist in page_slice
    ]
    return items, total, total_pages


def get_recycler_processing_activities(
    db: Session,
    *,
    current_user: User,
    order_status: Optional[OrderStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[RecyclerProfile, RecyclerProcessingStats, List[RecyclerProcessingActivityItem], int, int]:
    """Return processing orders and aggregate recycled volume for the authenticated recycler."""
    profile = get_my_recycler_profile(db, current_user=current_user)
    stats = _get_processing_stats_map(db, [current_user.id]).get(
        current_user.id, RecyclerProcessingStats()
    )

    base_query = select(Order).where(Order.buyer_id == current_user.id)
    count_query = (
        select(func.count()).select_from(Order).where(Order.buyer_id == current_user.id)
    )
    if order_status is not None:
        base_query = base_query.where(Order.order_status == order_status)
        count_query = count_query.where(Order.order_status == order_status)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    orders = list(
        db.scalars(
            base_query.options(
                selectinload(Order.listing).selectinload(EWasteListing.category)
            )
            .order_by(Order.updated_at.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )

    items = [
        RecyclerProcessingActivityItem(
            order_id=order.id,
            listing_id=order.listing_id,
            product_name=order.listing.product_name,
            category_name=(
                order.listing.category.category_name
                if order.listing and order.listing.category
                else None
            ),
            weight_kg=order.listing.weight if order.listing else None,
            agreed_price=order.agreed_price,
            order_status=order.order_status,
            updated_at=order.updated_at,
        )
        for order in orders
    ]
    return profile, stats, items, total, total_pages
