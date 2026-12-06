"""Admin dashboard aggregations, analytics, moderation, complaints, and monitoring services."""

from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal
import math
from typing import Dict, List, Optional, Tuple
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    NotFoundException,
)
from app.models.category import EWasteCategory
from app.models.certificate import Certificate
from app.models.collector_profile import CollectorProfile
from app.models.complaint import Complaint
from app.models.enums import (
    AccountStatus,
    CollectorVerificationStatus,
    ComplaintPriority,
    ComplaintStatus,
    ListingStatus,
    OfferStatus,
    OrderStatus,
    PickupStatus,
    RecyclerVerificationStatus,
    RewardType,
    UserRole,
)
from app.models.listing import EWasteListing
from app.models.offer import Offer
from app.models.order import Order
from app.models.pickup import Pickup
from app.models.recycler_profile import RecyclerProfile
from app.models.reward import Reward
from app.models.user import User
from app.schemas.admin import (
    AdminAnalyticsResponse,
    AdminCategoryStat,
    AdminComplaintStatusUpdateRequest,
    AdminDashboardResponse,
    AdminListingModerationRequest,
    AdminListingSummary,
    AdminMonthlyTrendPoint,
    AdminOrderSummary,
    AdminPickupSummary,
    AdminTransactionStats,
    AdminUserSummary,
    ComplaintCreate,
)
from app.schemas.auth import AccountStatusUpdateRequest
from app.services import auth_service, audit_service, listing_service, notification_service
from app.services.marketplace_service import mask_seller_display_name


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _compute_category_stats(db: Session) -> List[AdminCategoryStat]:
    categories = listing_service.ensure_default_categories(db)
    listings = list(
        db.scalars(
            select(EWasteListing)
        ).all()
    )
    by_cat: Dict[uuid.UUID, Dict[str, object]] = {
        c.id: {
            "total": 0,
            "active": 0,
            "completed": 0,
            "weight": Decimal("0.00"),
        }
        for c in categories
    }
    for item in listings:
        bucket = by_cat.get(item.category_id)
        if bucket is None:
            continue
        bucket["total"] = int(bucket["total"]) + 1  # type: ignore[arg-type]
        if item.status == ListingStatus.ACTIVE:
            bucket["active"] = int(bucket["active"]) + 1  # type: ignore[arg-type]
        elif item.status == ListingStatus.COMPLETED:
            bucket["completed"] = int(bucket["completed"]) + 1  # type: ignore[arg-type]
        if item.weight is not None:
            bucket["weight"] = Decimal(bucket["weight"]) + (  # type: ignore[arg-type]
                Decimal(item.weight) * Decimal(item.quantity or 1)
            )

    return [
        AdminCategoryStat(
            category_id=cat.id,
            category_name=cat.category_name,
            total_listings=int(by_cat[cat.id]["total"]),  # type: ignore[arg-type]
            active_listings=int(by_cat[cat.id]["active"]),  # type: ignore[arg-type]
            completed_listings=int(by_cat[cat.id]["completed"]),  # type: ignore[arg-type]
            total_weight_kg=Decimal(by_cat[cat.id]["weight"]),  # type: ignore[arg-type]
        )
        for cat in categories
    ]


def _compute_transaction_stats(db: Session) -> AdminTransactionStats:
    orders = list(db.scalars(select(Order)).all())
    counts: Dict[OrderStatus, int] = defaultdict(int)
    total_value = Decimal("0.00")
    completed_value = Decimal("0.00")

    for ord_item in orders:
        counts[ord_item.order_status] += 1
        if ord_item.order_status != OrderStatus.CANCELLED:
            total_value += Decimal(ord_item.agreed_price)
        if ord_item.order_status == OrderStatus.COMPLETED:
            completed_value += Decimal(ord_item.agreed_price)

    return AdminTransactionStats(
        total_orders=len(orders),
        pending_orders=counts[OrderStatus.PENDING],
        confirmed_orders=counts[OrderStatus.CONFIRMED],
        pickup_scheduled_orders=counts[OrderStatus.PICKUP_SCHEDULED],
        in_transit_orders=counts[OrderStatus.IN_TRANSIT] + counts[OrderStatus.COLLECTED],
        completed_orders=counts[OrderStatus.COMPLETED],
        cancelled_orders=counts[OrderStatus.CANCELLED],
        total_transaction_value=total_value,
        completed_transaction_value=completed_value,
    )


def get_dashboard_summary(db: Session) -> AdminDashboardResponse:
    """Aggregate live platform KPIs, category breakdowns, and transaction statistics."""
    total_users = int(db.scalar(select(func.count()).select_from(User)) or 0)
    total_individuals = int(
        db.scalar(select(func.count()).select_from(User).where(User.role == UserRole.INDIVIDUAL))
        or 0
    )
    total_businesses = int(
        db.scalar(select(func.count()).select_from(User).where(User.role == UserRole.BUSINESS))
        or 0
    )
    total_recyclers = int(
        db.scalar(select(func.count()).select_from(User).where(User.role == UserRole.RECYCLER))
        or 0
    )
    verified_recyclers = int(
        db.scalar(
            select(func.count())
            .select_from(RecyclerProfile)
            .where(RecyclerProfile.verification_status == RecyclerVerificationStatus.VERIFIED)
        )
        or 0
    )
    total_collectors = int(
        db.scalar(select(func.count()).select_from(User).where(User.role == UserRole.COLLECTOR))
        or 0
    )
    verified_collectors = int(
        db.scalar(
            select(func.count())
            .select_from(CollectorProfile)
            .where(CollectorProfile.verification_status == CollectorVerificationStatus.VERIFIED)
        )
        or 0
    )

    total_listings = int(db.scalar(select(func.count()).select_from(EWasteListing)) or 0)
    active_listings = int(
        db.scalar(
            select(func.count())
            .select_from(EWasteListing)
            .where(EWasteListing.status == ListingStatus.ACTIVE)
        )
        or 0
    )
    pending_offers = int(
        db.scalar(
            select(func.count())
            .select_from(Offer)
            .where(Offer.offer_status == OfferStatus.PENDING)
        )
        or 0
    )
    pending_pickups = int(
        db.scalar(
            select(func.count())
            .select_from(Pickup)
            .where(Pickup.pickup_status.in_([PickupStatus.SCHEDULED, PickupStatus.RESCHEDULED]))
        )
        or 0
    )
    pending_recycler_verifications = int(
        db.scalar(
            select(func.count())
            .select_from(RecyclerProfile)
            .where(RecyclerProfile.verification_status == RecyclerVerificationStatus.UNDER_REVIEW)
        )
        or 0
    )
    pending_collector_verifications = int(
        db.scalar(
            select(func.count())
            .select_from(CollectorProfile)
            .where(CollectorProfile.verification_status == CollectorVerificationStatus.UNDER_REVIEW)
        )
        or 0
    )
    total_reward_points = int(
        db.scalar(
            select(func.coalesce(func.sum(Reward.points), 0)).where(
                Reward.reward_type != RewardType.REDEEMED
            )
        )
        or 0
    )
    total_certificates = int(db.scalar(select(func.count()).select_from(Certificate)) or 0)
    open_complaints = int(
        db.scalar(
            select(func.count())
            .select_from(Complaint)
            .where(Complaint.status.in_([ComplaintStatus.OPEN, ComplaintStatus.IN_REVIEW]))
        )
        or 0
    )

    cat_stats = _compute_category_stats(db)
    tx_stats = _compute_transaction_stats(db)

    return AdminDashboardResponse(
        total_registered_users=total_users,
        total_individual_users=total_individuals,
        total_businesses=total_businesses,
        total_recyclers=total_recyclers,
        total_verified_recyclers=verified_recyclers,
        total_collectors=total_collectors,
        total_verified_collectors=verified_collectors,
        total_listings=total_listings,
        total_active_listings=active_listings,
        total_completed_orders=tx_stats.completed_orders,
        pending_offers=pending_offers,
        pending_pickup_requests=pending_pickups,
        pending_recycler_verifications=pending_recycler_verifications,
        pending_collector_verifications=pending_collector_verifications,
        total_reward_points_distributed=total_reward_points,
        total_certificates_issued=total_certificates,
        open_complaints=open_complaints,
        category_statistics=cat_stats,
        transaction_statistics=tx_stats,
    )


def get_platform_analytics(db: Session) -> AdminAnalyticsResponse:
    """Compute cross-dialect analytics breakdowns and monthly trends."""
    cat_stats = _compute_category_stats(db)
    tx_stats = _compute_transaction_stats(db)

    role_counts: Dict[str, int] = defaultdict(int)
    for role_val in db.scalars(select(User.role)).all():
        role_counts[role_val.value] += 1

    listing_counts: Dict[str, int] = defaultdict(int)
    listings = list(db.scalars(select(EWasteListing)).all())
    recycled_weight = Decimal("0.00")
    monthly: Dict[str, Dict[str, object]] = defaultdict(
        lambda: {
            "listings": 0,
            "orders": 0,
            "completed": 0,
            "value": Decimal("0.00"),
            "rewards": 0,
        }
    )

    for item in listings:
        listing_counts[item.status.value] += 1
        if item.status == ListingStatus.COMPLETED and item.weight is not None:
            recycled_weight += Decimal(item.weight) * Decimal(item.quantity or 1)
        m_key = item.created_at.strftime("%Y-%m")
        monthly[m_key]["listings"] = int(monthly[m_key]["listings"]) + 1  # type: ignore[arg-type]

    pickup_counts: Dict[str, int] = defaultdict(int)
    for p_status in db.scalars(select(Pickup.pickup_status)).all():
        pickup_counts[p_status.value] += 1

    for ord_item in db.scalars(select(Order)).all():
        m_key = ord_item.created_at.strftime("%Y-%m")
        monthly[m_key]["orders"] = int(monthly[m_key]["orders"]) + 1  # type: ignore[arg-type]
        if ord_item.order_status == OrderStatus.COMPLETED:
            monthly[m_key]["completed"] = int(monthly[m_key]["completed"]) + 1  # type: ignore[arg-type]
            monthly[m_key]["value"] = Decimal(monthly[m_key]["value"]) + Decimal(  # type: ignore[arg-type]
                ord_item.agreed_price
            )

    for rew in db.scalars(select(Reward).where(Reward.reward_type != RewardType.REDEEMED)).all():
        m_key = rew.created_at.strftime("%Y-%m")
        monthly[m_key]["rewards"] = int(monthly[m_key]["rewards"]) + rew.points  # type: ignore[arg-type]

    trends = [
        AdminMonthlyTrendPoint(
            month=month_key,
            listings_created=int(bucket["listings"]),  # type: ignore[arg-type]
            orders_created=int(bucket["orders"]),  # type: ignore[arg-type]
            orders_completed=int(bucket["completed"]),  # type: ignore[arg-type]
            completed_value=Decimal(bucket["value"]),  # type: ignore[arg-type]
            rewards_distributed=int(bucket["rewards"]),  # type: ignore[arg-type]
        )
        for month_key, bucket in sorted(monthly.items())
    ]

    return AdminAnalyticsResponse(
        category_statistics=cat_stats,
        transaction_statistics=tx_stats,
        user_role_breakdown=dict(role_counts),
        listing_status_breakdown=dict(listing_counts),
        pickup_status_breakdown=dict(pickup_counts),
        total_estimated_recycled_weight_kg=recycled_weight,
        monthly_activity=trends,
    )


def list_admin_users(
    db: Session,
    *,
    search: Optional[str] = None,
    role: Optional[UserRole] = None,
    account_status: Optional[AccountStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[AdminUserSummary], int, int]:
    """Return paginated, privacy-minimized user accounts for admin review."""
    base_query = select(User)
    count_query = select(func.count()).select_from(User)

    if search and search.strip():
        term = f"%{search.strip()}%"
        cond = or_(User.full_name.ilike(term), User.city.ilike(term))
        base_query = base_query.where(cond)
        count_query = count_query.where(cond)
    if role is not None:
        base_query = base_query.where(User.role == role)
        count_query = count_query.where(User.role == role)
    if account_status is not None:
        base_query = base_query.where(User.account_status == account_status)
        count_query = count_query.where(User.account_status == account_status)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.order_by(User.created_at.desc()).offset(offset).limit(page_size)
    ).all()

    items = [
        AdminUserSummary(
            id=u.id,
            full_name=u.full_name,
            email_masked=audit_service.mask_email(u.email),
            role=u.role,
            city=u.city,
            state=u.state,
            account_status=u.account_status,
            email_verified=u.email_verified,
            last_login_at=u.last_login_at,
            created_at=u.created_at,
        )
        for u in rows
    ]
    return items, total, total_pages


def update_user_status_by_admin(
    db: Session,
    *,
    target_user_id: uuid.UUID,
    payload: AccountStatusUpdateRequest,
    admin_user: User,
    ip_address: Optional[str] = None,
) -> AdminUserSummary:
    updated = auth_service.update_user_account_status(
        db,
        target_user_id=target_user_id,
        payload=payload,
        admin_user=admin_user,
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="USER_STATUS_UPDATED",
        entity_type="user",
        entity_id=updated.id,
        summary=f"Set user '{updated.full_name}' account status to '{updated.account_status.value}'.",
        details={"account_status": updated.account_status.value, "reason": payload.reason},
        ip_address=ip_address,
    )
    db.commit()
    return AdminUserSummary(
        id=updated.id,
        full_name=updated.full_name,
        email_masked=audit_service.mask_email(updated.email),
        role=updated.role,
        city=updated.city,
        state=updated.state,
        account_status=updated.account_status,
        email_verified=updated.email_verified,
        last_login_at=updated.last_login_at,
        created_at=updated.created_at,
    )


def list_admin_listings(
    db: Session,
    *,
    search: Optional[str] = None,
    listing_status: Optional[ListingStatus] = None,
    category_id: Optional[uuid.UUID] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[AdminListingSummary], int, int]:
    base_query = select(EWasteListing)
    count_query = select(func.count()).select_from(EWasteListing)

    if search and search.strip():
        term = f"%{search.strip()}%"
        base_query = base_query.where(EWasteListing.product_name.ilike(term))
        count_query = count_query.where(EWasteListing.product_name.ilike(term))
    if listing_status is not None:
        base_query = base_query.where(EWasteListing.status == listing_status)
        count_query = count_query.where(EWasteListing.status == listing_status)
    if category_id is not None:
        base_query = base_query.where(EWasteListing.category_id == category_id)
        count_query = count_query.where(EWasteListing.category_id == category_id)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.options(
            selectinload(EWasteListing.category),
            selectinload(EWasteListing.user),
        )
        .order_by(EWasteListing.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    items = [
        AdminListingSummary(
            id=item.id,
            product_name=item.product_name,
            category_name=item.category.category_name if item.category else None,
            brand=item.brand,
            condition=item.condition,
            quantity=item.quantity,
            weight=item.weight,
            estimated_price=item.estimated_price,
            city=item.city,
            pincode=item.pincode,
            status=item.status,
            seller_id=item.user_id,
            seller_display_name=mask_seller_display_name(item.user) if item.user else "Seller",
            created_at=item.created_at,
            updated_at=item.updated_at,
        )
        for item in rows
    ]
    return items, total, total_pages


def moderate_listing(
    db: Session,
    *,
    listing_id: uuid.UUID,
    payload: AdminListingModerationRequest,
    admin_user: User,
    ip_address: Optional[str] = None,
) -> AdminListingSummary:
    listing = db.scalar(
        select(EWasteListing)
        .options(selectinload(EWasteListing.category), selectinload(EWasteListing.user))
        .where(EWasteListing.id == listing_id)
    )
    if listing is None:
        raise NotFoundException("Listing not found.")

    if listing.status in {ListingStatus.SOLD, ListingStatus.COMPLETED}:
        raise BadRequestException(
            f"Cannot moderate a listing already marked '{listing.status.value}'."
        )

    active_order = db.scalar(
        select(Order.id).where(
            Order.listing_id == listing.id,
            Order.order_status != OrderStatus.CANCELLED,
        )
    )
    if active_order is not None and payload.status in {
        ListingStatus.REJECTED,
        ListingStatus.CANCELLED,
    }:
        raise ConflictException(
            "Cannot reject or cancel a listing with an active ongoing order."
        )

    previous_status = listing.status.value
    listing.status = payload.status

    notification_service.notify_user(
        db,
        user_id=listing.user_id,
        notification_type="listing_moderation",
        reference_id=listing.id,
        title=f"Listing Moderation Update: {payload.status.value.title()}",
        message=(
            f"Your listing '{listing.product_name}' status was updated to '{payload.status.value}'"
            + (f" ({payload.reason})." if payload.reason else ".")
        ),
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="LISTING_MODERATED",
        entity_type="listing",
        entity_id=listing.id,
        summary=f"Moderated listing '{listing.product_name}' from '{previous_status}' to '{payload.status.value}'.",
        details={
            "previous_status": previous_status,
            "new_status": payload.status.value,
            "reason": payload.reason,
        },
        ip_address=ip_address,
    )
    db.commit()
    db.refresh(listing)

    return AdminListingSummary(
        id=listing.id,
        product_name=listing.product_name,
        category_name=listing.category.category_name if listing.category else None,
        brand=listing.brand,
        condition=listing.condition,
        quantity=listing.quantity,
        weight=listing.weight,
        estimated_price=listing.estimated_price,
        city=listing.city,
        pincode=listing.pincode,
        status=listing.status,
        seller_id=listing.user_id,
        seller_display_name=mask_seller_display_name(listing.user) if listing.user else "Seller",
        created_at=listing.created_at,
        updated_at=listing.updated_at,
    )


def list_admin_orders(
    db: Session,
    *,
    order_status: Optional[OrderStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[AdminOrderSummary], int, int]:
    base_query = select(Order)
    count_query = select(func.count()).select_from(Order)

    if order_status is not None:
        base_query = base_query.where(Order.order_status == order_status)
        count_query = count_query.where(Order.order_status == order_status)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.options(
            selectinload(Order.listing),
            selectinload(Order.seller),
            selectinload(Order.buyer),
        )
        .order_by(Order.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    items = [
        AdminOrderSummary(
            id=o.id,
            listing_id=o.listing_id,
            product_name=o.listing.product_name if o.listing else None,
            seller_id=o.seller_id,
            seller_display_name=mask_seller_display_name(o.seller) if o.seller else "Seller",
            buyer_id=o.buyer_id,
            buyer_display_name=o.buyer.full_name if o.buyer else "Buyer",
            agreed_price=o.agreed_price,
            order_status=o.order_status,
            payment_status=o.payment_status,
            created_at=o.created_at,
            completed_at=o.completed_at,
        )
        for o in rows
    ]
    return items, total, total_pages


def list_admin_pickups(
    db: Session,
    *,
    pickup_status: Optional[PickupStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[AdminPickupSummary], int, int]:
    base_query = select(Pickup)
    count_query = select(func.count()).select_from(Pickup)

    if pickup_status is not None:
        base_query = base_query.where(Pickup.pickup_status == pickup_status)
        count_query = count_query.where(Pickup.pickup_status == pickup_status)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.options(
            selectinload(Pickup.order).selectinload(Order.listing),
            selectinload(Pickup.collector),
        )
        .order_by(Pickup.pickup_date.desc(), Pickup.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    items = [
        AdminPickupSummary(
            id=p.id,
            order_id=p.order_id,
            product_name=p.order.listing.product_name if (p.order and p.order.listing) else None,
            collector_id=p.collector_id,
            collector_name=p.collector.full_name if p.collector else None,
            city=p.city,
            pincode=p.pincode,
            pickup_date=p.pickup_date,
            pickup_status=p.pickup_status,
            item_verified=p.item_verified,
            gps_location_verified=p.gps_location_verified,
            created_at=p.created_at,
            completed_at=p.completed_at,
        )
        for p in rows
    ]
    return items, total, total_pages


def create_complaint(db: Session, *, reporter: User, payload: ComplaintCreate) -> Complaint:
    if payload.order_id is not None:
        order = db.scalar(select(Order).where(Order.id == payload.order_id))
        if order is None:
            raise NotFoundException("Referenced order not found.")
    if payload.listing_id is not None:
        listing = db.scalar(select(EWasteListing).where(EWasteListing.id == payload.listing_id))
        if listing is None:
            raise NotFoundException("Referenced listing not found.")

    complaint = Complaint(
        reporter_id=reporter.id,
        order_id=payload.order_id,
        listing_id=payload.listing_id,
        subject=payload.subject,
        category=payload.category,
        description=payload.description,
        priority=payload.priority,
        status=ComplaintStatus.OPEN,
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)
    return complaint


def list_complaints(
    db: Session,
    *,
    complaint_status: Optional[ComplaintStatus] = None,
    priority: Optional[ComplaintPriority] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[Complaint], int, int]:
    base_query = select(Complaint)
    count_query = select(func.count()).select_from(Complaint)

    if complaint_status is not None:
        base_query = base_query.where(Complaint.status == complaint_status)
        count_query = count_query.where(Complaint.status == complaint_status)
    if priority is not None:
        base_query = base_query.where(Complaint.priority == priority)
        count_query = count_query.where(Complaint.priority == priority)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            base_query.order_by(Complaint.created_at.desc()).offset(offset).limit(page_size)
        ).all()
    )
    return items, total, total_pages


def update_complaint_status(
    db: Session,
    *,
    complaint_id: uuid.UUID,
    payload: AdminComplaintStatusUpdateRequest,
    admin_user: User,
    ip_address: Optional[str] = None,
) -> Complaint:
    complaint = db.scalar(select(Complaint).where(Complaint.id == complaint_id))
    if complaint is None:
        raise NotFoundException("Complaint ticket not found.")

    previous_status = complaint.status.value
    complaint.status = payload.status
    if payload.resolution_notes is not None:
        complaint.resolution_notes = payload.resolution_notes

    if payload.status in {ComplaintStatus.RESOLVED, ComplaintStatus.DISMISSED}:
        complaint.resolved_by_admin_id = admin_user.id
        complaint.resolved_at = _utc_now()

    notification_service.notify_user(
        db,
        user_id=complaint.reporter_id,
        notification_type="complaint",
        reference_id=complaint.id,
        title=f"Support Ticket Update: {payload.status.value.replace('_', ' ').title()}",
        message=(
            f"Your complaint '{complaint.subject}' is now '{payload.status.value}'."
            + (f" Note: {payload.resolution_notes}" if payload.resolution_notes else "")
        ),
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="COMPLAINT_UPDATED",
        entity_type="complaint",
        entity_id=complaint.id,
        summary=f"Updated complaint '{complaint.subject}' from '{previous_status}' to '{payload.status.value}'.",
        details={
            "previous_status": previous_status,
            "new_status": payload.status.value,
            "resolution_notes": payload.resolution_notes,
        },
        ip_address=ip_address,
    )
    db.commit()
    db.refresh(complaint)
    return complaint
