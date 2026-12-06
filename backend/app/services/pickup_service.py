"""Service layer for pickup requests, collector assignment, proof upload, and order sync."""

from datetime import date, datetime, timezone
from decimal import Decimal
import math
from typing import Any, Dict, List, Optional, Set, Tuple
import uuid

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.collector_profile import CollectorProfile
from app.models.enums import (
    AccountStatus,
    CollectorVerificationStatus,
    ListingStatus,
    OrderStatus,
    PickupStatus,
    UserRole,
)
from app.models.listing import EWasteListing
from app.models.order import Order
from app.models.pickup import Pickup
from app.models.user import User
from app.schemas.pickup import (
    PickupAssignRequest,
    PickupCollectorSummary,
    PickupCreate,
    PickupCustomerContact,
    PickupPublic,
    PickupStatusUpdateRequest,
)
from app.services import audit_service, certificate_service, notification_service, reward_service
from app.services.storage_service import get_storage_service

_TERMINAL_PICKUP_STATUSES = {PickupStatus.COMPLETED, PickupStatus.CANCELLED}
_HISTORY_PICKUP_STATUSES = {
    PickupStatus.COMPLETED,
    PickupStatus.CANCELLED,
    PickupStatus.FAILED,
}
_ACTIVE_ASSIGNMENT_STATUSES = {
    PickupStatus.ASSIGNED,
    PickupStatus.RESCHEDULED,
    PickupStatus.EN_ROUTE,
    PickupStatus.ARRIVED,
    PickupStatus.ITEM_VERIFIED,
    PickupStatus.COLLECTED,
}
_FIELD_ONLY_TARGET_STATUSES = {
    PickupStatus.EN_ROUTE,
    PickupStatus.ARRIVED,
    PickupStatus.ITEM_VERIFIED,
    PickupStatus.COLLECTED,
    PickupStatus.COMPLETED,
    PickupStatus.FAILED,
}

_ALLOWED_PICKUP_TRANSITIONS: Dict[PickupStatus, Set[PickupStatus]] = {
    PickupStatus.SCHEDULED: {
        PickupStatus.ASSIGNED,
        PickupStatus.RESCHEDULED,
        PickupStatus.CANCELLED,
    },
    PickupStatus.RESCHEDULED: {
        PickupStatus.ASSIGNED,
        PickupStatus.EN_ROUTE,
        PickupStatus.CANCELLED,
    },
    PickupStatus.ASSIGNED: {
        PickupStatus.EN_ROUTE,
        PickupStatus.ARRIVED,
        PickupStatus.RESCHEDULED,
        PickupStatus.FAILED,
        PickupStatus.CANCELLED,
    },
    PickupStatus.EN_ROUTE: {
        PickupStatus.ARRIVED,
        PickupStatus.ITEM_VERIFIED,
        PickupStatus.RESCHEDULED,
        PickupStatus.FAILED,
        PickupStatus.CANCELLED,
    },
    PickupStatus.ARRIVED: {
        PickupStatus.ITEM_VERIFIED,
        PickupStatus.COLLECTED,
        PickupStatus.RESCHEDULED,
        PickupStatus.FAILED,
        PickupStatus.CANCELLED,
    },
    PickupStatus.ITEM_VERIFIED: {
        PickupStatus.COLLECTED,
        PickupStatus.COMPLETED,
        PickupStatus.FAILED,
    },
    PickupStatus.COLLECTED: {
        PickupStatus.COMPLETED,
    },
    PickupStatus.FAILED: {
        PickupStatus.RESCHEDULED,
        PickupStatus.CANCELLED,
    },
    PickupStatus.COMPLETED: set(),
    PickupStatus.CANCELLED: set(),
}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _with_row_lock(stmt, db: Session):
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        return stmt.with_for_update()
    return stmt


def _append_history(
    pickup: Pickup,
    *,
    status_val: PickupStatus,
    actor: User,
    note: Optional[str] = None,
) -> None:
    history = list(pickup.status_history or [])
    history.append(
        {
            "status": status_val.value,
            "changed_at": _utc_now().isoformat(),
            "actor_id": str(actor.id),
            "actor_role": actor.role.value,
            "note": note,
        }
    )
    pickup.status_history = history


def _record_client_coordinates(
    pickup: Pickup,
    *,
    reported_latitude: Optional[Decimal],
    reported_longitude: Optional[Decimal],
) -> None:
    """
    Record client-submitted coordinates while explicitly marking GPS as unverified.
    Never trust raw browser/client coordinates as cryptographic proof of physical location.
    """
    if reported_latitude is None or reported_longitude is None:
        return
    pickup.reported_latitude = reported_latitude
    pickup.reported_longitude = reported_longitude
    pickup.gps_location_verified = False

    details = dict(pickup.verification_details or {})
    details["location_claim"] = {
        "reported_latitude": str(reported_latitude),
        "reported_longitude": str(reported_longitude),
        "gps_location_verified": False,
        "location_source": "unverified_client_reported",
        "recorded_at": _utc_now().isoformat(),
    }
    pickup.verification_details = details


def serialize_pickup(pickup: Pickup, *, viewer: User) -> PickupPublic:
    """Serialize pickup while enforcing strict access control on customer contact details."""
    order = pickup.order
    seller = order.seller if order is not None else None
    listing = order.listing if order is not None else None

    is_admin = viewer.role == UserRole.ADMIN
    is_order_party = order is not None and viewer.id in {order.seller_id, order.buyer_id}
    is_active_assigned_collector = (
        pickup.collector_id == viewer.id
        and pickup.pickup_status not in _TERMINAL_PICKUP_STATUSES
    )

    customer_contact: Optional[PickupCustomerContact] = None
    if seller is not None and (is_admin or is_order_party or is_active_assigned_collector):
        customer_contact = PickupCustomerContact(
            customer_id=seller.id,
            full_name=seller.full_name,
            phone_number=seller.phone_number,
            email=seller.email if (is_admin or is_order_party) else None,
        )

    collector_summary: Optional[PickupCollectorSummary] = None
    if pickup.collector is not None:
        vehicle_type = (
            pickup.collector.collector_profile.vehicle_type
            if pickup.collector.collector_profile is not None
            else None
        )
        collector_summary = PickupCollectorSummary(
            collector_id=pickup.collector.id,
            full_name=pickup.collector.full_name,
            phone_number=(
                pickup.collector.phone_number
                if (is_admin or is_order_party or pickup.collector_id == viewer.id)
                else None
            ),
            vehicle_type=vehicle_type,
        )

    return PickupPublic(
        id=pickup.id,
        order_id=pickup.order_id,
        collector_id=pickup.collector_id,
        pickup_date=pickup.pickup_date,
        time_slot=pickup.time_slot,
        pickup_address=pickup.pickup_address,
        city=pickup.city,
        pincode=pickup.pincode,
        pickup_latitude=pickup.pickup_latitude,
        pickup_longitude=pickup.pickup_longitude,
        reported_latitude=pickup.reported_latitude,
        reported_longitude=pickup.reported_longitude,
        gps_location_verified=pickup.gps_location_verified,
        pickup_status=pickup.pickup_status,
        item_verified=pickup.item_verified,
        item_verification_notes=pickup.item_verification_notes,
        proof_image_urls=list(pickup.proof_image_urls or []),
        verification_details=pickup.verification_details,
        status_history=list(pickup.status_history or []),
        assigned_at=pickup.assigned_at,
        arrived_at=pickup.arrived_at,
        completed_at=pickup.completed_at,
        created_at=pickup.created_at,
        updated_at=pickup.updated_at,
        order_status=order.order_status if order is not None else None,
        product_name=listing.product_name if listing is not None else None,
        customer_contact=customer_contact,
        collector=collector_summary,
    )


def _get_pickup_with_relations(db: Session, pickup_id: uuid.UUID) -> Pickup:
    pickup = db.scalar(
        select(Pickup)
        .options(
            selectinload(Pickup.order).selectinload(Order.listing),
            selectinload(Pickup.order).selectinload(Order.seller),
            selectinload(Pickup.collector).selectinload(User.collector_profile),
        )
        .where(Pickup.id == pickup_id)
    )
    if pickup is None:
        raise NotFoundException("Pickup record not found.")
    return pickup


def create_pickup_request(
    db: Session,
    *,
    actor: User,
    payload: PickupCreate,
) -> Pickup:
    """Create a pickup request for a confirmed order and update order/listing statuses atomically."""
    try:
        order = db.scalar(
            _with_row_lock(
                select(Order)
                .options(selectinload(Order.listing))
                .where(Order.id == payload.order_id),
                db,
            )
        )
        if order is None:
            raise NotFoundException("Order not found.")

        is_participant = actor.id in {order.seller_id, order.buyer_id}
        if actor.role != UserRole.ADMIN and not is_participant:
            raise ForbiddenException(
                "Only the order seller, buyer, or an administrator can request a pickup."
            )

        if order.order_status != OrderStatus.CONFIRMED:
            raise BadRequestException(
                f"Pickup can only be requested when order status is 'confirmed' "
                f"(current status: '{order.order_status.value}')."
            )

        existing_active = db.scalar(
            select(Pickup.id).where(
                Pickup.order_id == order.id,
                Pickup.pickup_status != PickupStatus.CANCELLED,
            )
        )
        if existing_active is not None:
            raise ConflictException("An active pickup request already exists for this order.")

        listing = order.listing
        resolved_address = payload.pickup_address or (
            listing.pickup_address if listing is not None else None
        )
        if not resolved_address:
            raise BadRequestException("Pickup address is required.")

        pickup = Pickup(
            order_id=order.id,
            pickup_date=payload.pickup_date,
            time_slot=payload.time_slot,
            pickup_address=resolved_address,
            city=payload.city or (listing.city if listing else None),
            pincode=payload.pincode or (listing.pincode if listing else None),
            pickup_latitude=payload.pickup_latitude,
            pickup_longitude=payload.pickup_longitude,
            gps_location_verified=False,
            pickup_status=PickupStatus.SCHEDULED,
            item_verified=False,
        )
        _append_history(
            pickup,
            status_val=PickupStatus.SCHEDULED,
            actor=actor,
            note=payload.notes or "Pickup requested for confirmed order.",
        )
        db.add(pickup)

        order.order_status = OrderStatus.PICKUP_SCHEDULED
        if listing is not None:
            listing.status = ListingStatus.PICKUP_SCHEDULED

        db.flush()
        for party_id in {order.seller_id, order.buyer_id}:
            notification_service.notify_user(
                db,
                user_id=party_id,
                notification_type="pickup",
                reference_id=pickup.id,
                title="Pickup Scheduled",
                message=f"A pickup appointment was scheduled for order {order.id}.",
            )
        audit_service.record_admin_action(
            db,
            admin_user=admin_user,
            action="COLLECTOR_ASSIGNED",
            entity_type="pickup",
            entity_id=pickup.id,
            summary=f"Assigned collector '{collector_user.full_name}' to pickup {pickup.id}.",
            details={"collector_id": str(collector_user.id), "order_id": str(pickup.order_id)},
        )

        db.commit()
        return _get_pickup_with_relations(db, pickup.id)
    except IntegrityError as exc:
        db.rollback()
        raise ConflictException("An active pickup already exists for this order.") from exc
    except Exception:
        db.rollback()
        raise


def assign_collector(
    db: Session,
    *,
    pickup_id: uuid.UUID,
    admin_user: User,
    payload: PickupAssignRequest,
) -> Pickup:
    """Assign an active, verified collector to a scheduled pickup (Admin only)."""
    if admin_user.role != UserRole.ADMIN:
        raise ForbiddenException("Only platform administrators can assign collectors.")

    try:
        pickup = db.scalar(_with_row_lock(select(Pickup).where(Pickup.id == pickup_id), db))
        if pickup is None:
            raise NotFoundException("Pickup record not found.")

        if pickup.pickup_status not in {
            PickupStatus.SCHEDULED,
            PickupStatus.RESCHEDULED,
            PickupStatus.ASSIGNED,
        }:
            raise BadRequestException(
                f"Cannot assign collector when pickup is '{pickup.pickup_status.value}'."
            )

        collector_user = db.scalar(
            select(User)
            .options(selectinload(User.collector_profile))
            .where(User.id == payload.collector_id)
        )
        if collector_user is None:
            profile_lookup = db.scalar(
                select(CollectorProfile)
                .options(selectinload(CollectorProfile.user))
                .where(CollectorProfile.id == payload.collector_id)
            )
            if profile_lookup is not None:
                collector_user = profile_lookup.user

        if collector_user is None:
            raise NotFoundException("Target collector account not found.")
        if collector_user.role != UserRole.COLLECTOR:
            raise BadRequestException("Assigned user must have the 'collector' role.")
        if collector_user.account_status != AccountStatus.ACTIVE:
            raise BadRequestException("Assigned collector account is not active.")
        if (
            collector_user.collector_profile is None
            or collector_user.collector_profile.verification_status
            != CollectorVerificationStatus.VERIFIED
        ):
            raise BadRequestException(
                "Collector must be admin-verified before receiving pickup assignments."
            )

        pickup.collector_id = collector_user.id
        pickup.pickup_status = PickupStatus.ASSIGNED
        pickup.assigned_at = _utc_now()
        _append_history(
            pickup,
            status_val=PickupStatus.ASSIGNED,
            actor=admin_user,
            note=payload.notes or f"Assigned to collector {collector_user.full_name}.",
        )

        notification_service.notify_user(
            db,
            user_id=collector_user.id,
            notification_type="pickup",
            reference_id=pickup.id,
            title="New Pickup Assignment",
            message=f"You have been assigned pickup {pickup.id} at {pickup.pickup_address}.",
        )
        linked_order = db.scalar(select(Order).where(Order.id == pickup.order_id))
        if linked_order is not None:
            notification_service.notify_user(
                db,
                user_id=linked_order.seller_id,
                notification_type="pickup",
                reference_id=pickup.id,
                title="Collector Assigned",
                message=f"Collector {collector_user.full_name} has been assigned to your pickup.",
            )

        audit_service.record_admin_action(
            db,
            admin_user=admin_user,
            action="COLLECTOR_ASSIGNED",
            entity_type="pickup",
            entity_id=pickup.id,
            summary=f"Assigned collector '{collector_user.full_name}' to pickup {pickup.id}.",
            details={"collector_id": str(collector_user.id), "order_id": str(pickup.order_id)},
        )

        db.commit()
        return _get_pickup_with_relations(db, pickup.id)
    except Exception:
        db.rollback()
        raise


def list_pickups(
    db: Session,
    *,
    actor: User,
    pickup_status: Optional[PickupStatus] = None,
    scheduled_date: Optional[date] = None,
    history_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[PickupPublic], int, int]:
    """List pickups scoped strictly by caller role and participation."""
    base_query = select(Pickup).join(Pickup.order)
    count_query = select(func.count()).select_from(Pickup).join(Pickup.order)

    if actor.role == UserRole.ADMIN:
        pass
    elif actor.role == UserRole.COLLECTOR:
        base_query = base_query.where(Pickup.collector_id == actor.id)
        count_query = count_query.where(Pickup.collector_id == actor.id)
    else:
        scope = or_(Order.seller_id == actor.id, Order.buyer_id == actor.id)
        base_query = base_query.where(scope)
        count_query = count_query.where(scope)

    if pickup_status is not None:
        base_query = base_query.where(Pickup.pickup_status == pickup_status)
        count_query = count_query.where(Pickup.pickup_status == pickup_status)
    elif history_only:
        base_query = base_query.where(Pickup.pickup_status.in_(_HISTORY_PICKUP_STATUSES))
        count_query = count_query.where(Pickup.pickup_status.in_(_HISTORY_PICKUP_STATUSES))

    if scheduled_date is not None:
        start_dt = datetime.combine(scheduled_date, datetime.min.time(), tzinfo=timezone.utc)
        end_dt = datetime.combine(scheduled_date, datetime.max.time(), tzinfo=timezone.utc)
        base_query = base_query.where(
            Pickup.pickup_date >= start_dt, Pickup.pickup_date <= end_dt
        )
        count_query = count_query.where(
            Pickup.pickup_date >= start_dt, Pickup.pickup_date <= end_dt
        )

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.options(
            selectinload(Pickup.order).selectinload(Order.listing),
            selectinload(Pickup.order).selectinload(Order.seller),
            selectinload(Pickup.collector).selectinload(User.collector_profile),
        )
        .order_by(Pickup.pickup_date.asc(), Pickup.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    return [serialize_pickup(row, viewer=actor) for row in rows], total, total_pages


def list_collector_assignments(
    db: Session,
    *,
    collector_user: User,
    pickup_status: Optional[PickupStatus] = None,
    include_history: bool = True,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[PickupPublic], int, int]:
    """Return scheduled/assigned or historical pickups assigned to the logged-in collector."""
    if collector_user.role != UserRole.COLLECTOR:
        raise ForbiddenException("Only collection partners can access collector assignments.")

    base_query = select(Pickup).where(Pickup.collector_id == collector_user.id)
    count_query = (
        select(func.count())
        .select_from(Pickup)
        .where(Pickup.collector_id == collector_user.id)
    )

    if pickup_status is not None:
        base_query = base_query.where(Pickup.pickup_status == pickup_status)
        count_query = count_query.where(Pickup.pickup_status == pickup_status)
    elif not include_history:
        base_query = base_query.where(Pickup.pickup_status.in_(_ACTIVE_ASSIGNMENT_STATUSES))
        count_query = count_query.where(Pickup.pickup_status.in_(_ACTIVE_ASSIGNMENT_STATUSES))

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.options(
            selectinload(Pickup.order).selectinload(Order.listing),
            selectinload(Pickup.order).selectinload(Order.seller),
            selectinload(Pickup.collector).selectinload(User.collector_profile),
        )
        .order_by(Pickup.pickup_date.asc(), Pickup.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()

    return [serialize_pickup(row, viewer=collector_user) for row in rows], total, total_pages


async def upload_pickup_proof(
    db: Session,
    *,
    pickup_id: uuid.UUID,
    actor: User,
    file: UploadFile,
    item_verified: bool = True,
    notes: Optional[str] = None,
    reported_latitude: Optional[Decimal] = None,
    reported_longitude: Optional[Decimal] = None,
) -> Tuple[str, Pickup]:
    """Upload validated pickup proof image and record optional client GPS claim safely."""
    pickup = db.scalar(_with_row_lock(select(Pickup).where(Pickup.id == pickup_id), db))
    if pickup is None:
        raise NotFoundException("Pickup record not found.")

    if actor.role != UserRole.ADMIN and pickup.collector_id != actor.id:
        raise ForbiddenException(
            "Only the assigned collector or an administrator can upload pickup proof."
        )

    if pickup.pickup_status not in {
        PickupStatus.ASSIGNED,
        PickupStatus.EN_ROUTE,
        PickupStatus.ARRIVED,
        PickupStatus.ITEM_VERIFIED,
        PickupStatus.COLLECTED,
    }:
        raise BadRequestException(
            f"Cannot upload pickup proof when pickup status is '{pickup.pickup_status.value}'."
        )

    storage = get_storage_service()
    uploaded_url = await storage.save_pickup_proof(pickup.id, file)

    proof_list = list(pickup.proof_image_urls or [])
    proof_list.append(uploaded_url)
    pickup.proof_image_urls = proof_list

    if item_verified:
        pickup.item_verified = True
    if notes is not None:
        pickup.item_verification_notes = notes.strip() or None

    _record_client_coordinates(
        pickup,
        reported_latitude=reported_latitude,
        reported_longitude=reported_longitude,
    )

    details = dict(pickup.verification_details or {})
    details["proof_uploaded_at"] = _utc_now().isoformat()
    details["proof_count"] = len(proof_list)
    pickup.verification_details = details

    if item_verified and pickup.pickup_status == PickupStatus.ARRIVED:
        pickup.pickup_status = PickupStatus.ITEM_VERIFIED
        _append_history(
            pickup,
            status_val=PickupStatus.ITEM_VERIFIED,
            actor=actor,
            note=notes or "Collector uploaded proof and verified item.",
        )

    db.commit()
    return uploaded_url, _get_pickup_with_relations(db, pickup.id)


def update_pickup_status(
    db: Session,
    *,
    pickup_id: uuid.UUID,
    actor: User,
    payload: PickupStatusUpdateRequest,
) -> Pickup:
    """Advance pickup workflow with role checks, proof preconditions, and automatic order sync."""
    try:
        pickup = db.scalar(_with_row_lock(select(Pickup).where(Pickup.id == pickup_id), db))
        if pickup is None:
            raise NotFoundException("Pickup record not found.")

        order = db.scalar(
            _with_row_lock(
                select(Order)
                .options(selectinload(Order.listing))
                .where(Order.id == pickup.order_id),
                db,
            )
        )
        if order is None:
            raise NotFoundException("Associated order not found.")

        is_admin = actor.role == UserRole.ADMIN
        is_assigned_collector = (
            actor.role == UserRole.COLLECTOR and pickup.collector_id == actor.id
        )
        is_order_party = actor.id in {order.seller_id, order.buyer_id}

        target = payload.pickup_status

        if target in _FIELD_ONLY_TARGET_STATUSES:
            if not (is_admin or is_assigned_collector):
                raise ForbiddenException(
                    "Only the assigned collector or an administrator can update field pickup progress."
                )
        else:
            if not (is_admin or is_assigned_collector or is_order_party):
                raise ForbiddenException("You do not have permission to update this pickup.")

        if target != pickup.pickup_status:
            allowed = _ALLOWED_PICKUP_TRANSITIONS.get(pickup.pickup_status, set())
            if target not in allowed:
                raise BadRequestException(
                    f"Invalid pickup status transition from '{pickup.pickup_status.value}' "
                    f"to '{target.value}'."
                )

        if payload.item_verified is True:
            pickup.item_verified = True
        if payload.notes is not None and target in {
            PickupStatus.ITEM_VERIFIED,
            PickupStatus.COMPLETED,
            PickupStatus.FAILED,
        }:
            pickup.item_verification_notes = payload.notes

        _record_client_coordinates(
            pickup,
            reported_latitude=payload.reported_latitude,
            reported_longitude=payload.reported_longitude,
        )

        if target == PickupStatus.COMPLETED:
            if not pickup.item_verified:
                raise BadRequestException(
                    "Collector must verify the collected item before completing pickup."
                )
            if not (pickup.proof_image_urls and len(pickup.proof_image_urls) > 0):
                raise BadRequestException(
                    "Collector must upload at least one pickup proof image before completing pickup."
                )

        now = _utc_now()
        pickup.pickup_status = target
        _append_history(pickup, status_val=target, actor=actor, note=payload.notes)

        listing = order.listing
        if target == PickupStatus.ARRIVED:
            pickup.arrived_at = now
            if order.order_status == OrderStatus.PICKUP_SCHEDULED:
                order.order_status = OrderStatus.IN_TRANSIT
                if listing is not None:
                    listing.status = ListingStatus.IN_TRANSIT
        elif target in {PickupStatus.EN_ROUTE, PickupStatus.ITEM_VERIFIED}:
            if order.order_status == OrderStatus.PICKUP_SCHEDULED and target == PickupStatus.ITEM_VERIFIED:
                order.order_status = OrderStatus.IN_TRANSIT
                if listing is not None:
                    listing.status = ListingStatus.IN_TRANSIT
        elif target == PickupStatus.COLLECTED:
            order.order_status = OrderStatus.COLLECTED
            if listing is not None:
                listing.status = ListingStatus.IN_TRANSIT
        elif target == PickupStatus.COMPLETED:
            was_completed_order = order.order_status == OrderStatus.COMPLETED
            pickup.completed_at = now
            order.order_status = OrderStatus.COMPLETED
            order.completed_at = now
            if listing is not None:
                listing.status = ListingStatus.COMPLETED
            if pickup.collector_id is not None:
                collector_profile = db.scalar(
                    select(CollectorProfile).where(
                        CollectorProfile.user_id == pickup.collector_id
                    )
                )
                if collector_profile is not None:
                    collector_profile.completed_pickups_count += 1
            if not was_completed_order:
                db.flush()
                reward_service.award_points_for_completed_order(db, order=order)
                certificate_service.issue_certificate_for_completed_order(db, order=order)
        elif target == PickupStatus.CANCELLED:
            if order.order_status not in {OrderStatus.COMPLETED, OrderStatus.CANCELLED}:
                order.order_status = OrderStatus.CONFIRMED
                if listing is not None:
                    listing.status = ListingStatus.SOLD

        for party_id in {order.seller_id, order.buyer_id}:
            notification_service.notify_user(
                db,
                user_id=party_id,
                notification_type="pickup",
                reference_id=pickup.id,
                title=f"Pickup Update: {target.value.replace('_', ' ').title()}",
                message=f"Pickup status for order {order.id} updated to '{target.value}'.",
            )

        audit_service.record_admin_action(
            db,
            admin_user=admin_user,
            action="COLLECTOR_ASSIGNED",
            entity_type="pickup",
            entity_id=pickup.id,
            summary=f"Assigned collector '{collector_user.full_name}' to pickup {pickup.id}.",
            details={"collector_id": str(collector_user.id), "order_id": str(pickup.order_id)},
        )

        db.commit()
        return _get_pickup_with_relations(db, pickup.id)
    except Exception:
        db.rollback()
        raise
