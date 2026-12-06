"""Transactional order management service enforcing single active order per listing."""

from datetime import datetime, timezone
import math
from typing import Dict, List, Optional, Set, Tuple
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.enums import ListingStatus, OfferStatus, OrderStatus, PaymentStatus, UserRole
from app.models.listing import EWasteListing
from app.models.offer import Offer
from app.models.order import Order
from app.models.user import User
from app.schemas.order import OrderCreate, OrderStatusUpdateRequest
from app.services import certificate_service, notification_service, reward_service

_CANCELLABLE_STATUSES: Set[OrderStatus] = {
    OrderStatus.PENDING,
    OrderStatus.CONFIRMED,
    OrderStatus.PICKUP_SCHEDULED,
}

_ALLOWED_TRANSITIONS: Dict[OrderStatus, Set[OrderStatus]] = {
    OrderStatus.PENDING: {
        OrderStatus.CONFIRMED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.CONFIRMED: {
        OrderStatus.PICKUP_SCHEDULED,
        OrderStatus.CANCELLED,
    },
    OrderStatus.PICKUP_SCHEDULED: {
        OrderStatus.IN_TRANSIT,
        OrderStatus.CANCELLED,
    },
    OrderStatus.IN_TRANSIT: {
        OrderStatus.COMPLETED,
    },
    OrderStatus.COMPLETED: set(),
    OrderStatus.CANCELLED: set(),
}

_ORDER_TO_LISTING_STATUS: Dict[OrderStatus, ListingStatus] = {
    OrderStatus.PENDING: ListingStatus.SOLD,
    OrderStatus.CONFIRMED: ListingStatus.SOLD,
    OrderStatus.PICKUP_SCHEDULED: ListingStatus.PICKUP_SCHEDULED,
    OrderStatus.IN_TRANSIT: ListingStatus.IN_TRANSIT,
    OrderStatus.COMPLETED: ListingStatus.COMPLETED,
    OrderStatus.CANCELLED: ListingStatus.ACTIVE,
}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _with_row_lock(stmt, db: Session):
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        return stmt.with_for_update()
    return stmt


def _get_order_with_relations(db: Session, order_id: uuid.UUID) -> Order:
    order = db.scalar(
        select(Order)
        .options(
            selectinload(Order.listing),
            selectinload(Order.seller),
            selectinload(Order.buyer),
        )
        .where(Order.id == order_id)
    )
    if order is None:
        raise NotFoundException("Order not found.")
    return order


def create_order_from_offer(db: Session, *, actor: User, payload: OrderCreate) -> Order:
    """
    Create an order atomically from an accepted offer, guarding against duplicate
    accepted orders for the same listing and syncing listing status to 'sold'.
    """
    try:
        offer = db.scalar(
            _with_row_lock(select(Offer).where(Offer.id == payload.offer_id), db)
        )
        if offer is None:
            raise NotFoundException("Accepted offer not found.")

        listing = db.scalar(
            _with_row_lock(
                select(EWasteListing).where(EWasteListing.id == offer.listing_id),
                db,
            )
        )
        if listing is None:
            raise NotFoundException("Associated e-waste listing not found.")

        is_participant = actor.id in {listing.user_id, offer.buyer_id}
        if actor.role != UserRole.ADMIN and not is_participant:
            raise ForbiddenException(
                "Only the buyer, seller, or an admin can create an order for this offer."
            )

        if offer.offer_status != OfferStatus.ACCEPTED:
            raise BadRequestException(
                "An order can only be created after the offer has been accepted."
            )

        existing_order = db.scalar(
            select(Order.id).where(
                Order.listing_id == listing.id,
                Order.order_status != OrderStatus.CANCELLED,
            )
        )
        if existing_order is not None:
            raise ConflictException("An active order already exists for this listing.")

        duplicate_offer_order = db.scalar(
            select(Order.id).where(Order.offer_id == offer.id)
        )
        if duplicate_offer_order is not None:
            raise ConflictException("An order has already been created for this offer.")

        order = Order(
            listing_id=listing.id,
            offer_id=offer.id,
            seller_id=listing.user_id,
            buyer_id=offer.buyer_id,
            agreed_price=offer.offered_price,
            order_status=OrderStatus.PENDING,
            payment_status=PaymentStatus.PENDING,
            notes=payload.notes,
        )
        db.add(order)
        listing.status = ListingStatus.SOLD
        db.flush()
        for party_id in {order.seller_id, order.buyer_id}:
            notification_service.notify_user(
                db,
                user_id=party_id,
                notification_type="order_status",
                reference_id=order.id,
                title="Order Created",
                message=(
                    f"Order {order.id} created for '{listing.product_name}' "
                    f"at agreed price INR {order.agreed_price}."
                ),
            )
        db.commit()
        return _get_order_with_relations(db, order.id)
    except IntegrityError as exc:
        db.rollback()
        raise ConflictException(
            "Duplicate transaction prevented: an active order already exists for this listing."
        ) from exc
    except Exception:
        db.rollback()
        raise


def list_orders(
    db: Session,
    *,
    actor: User,
    order_status: Optional[OrderStatus] = None,
    role_view: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[Order], int, int]:
    """Return transaction history scoped to the caller's orders (or all for Admin)."""
    base_query = select(Order)
    count_query = select(func.count()).select_from(Order)

    if actor.role != UserRole.ADMIN:
        if role_view == "seller":
            scope = Order.seller_id == actor.id
        elif role_view == "buyer":
            scope = Order.buyer_id == actor.id
        else:
            scope = or_(Order.seller_id == actor.id, Order.buyer_id == actor.id)
        base_query = base_query.where(scope)
        count_query = count_query.where(scope)
    elif role_view == "seller":
        pass

    if order_status is not None:
        base_query = base_query.where(Order.order_status == order_status)
        count_query = count_query.where(Order.order_status == order_status)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            base_query.options(
                selectinload(Order.listing),
                selectinload(Order.seller),
                selectinload(Order.buyer),
            )
            .order_by(Order.created_at.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )
    return items, total, total_pages


def get_order_for_participant(
    db: Session,
    *,
    order_id: uuid.UUID,
    actor: User,
) -> Order:
    """Return full order details only to the buyer, seller, or an admin."""
    order = _get_order_with_relations(db, order_id)
    if actor.role != UserRole.ADMIN and actor.id not in {order.seller_id, order.buyer_id}:
        raise ForbiddenException("You do not have permission to view this order.")
    return order


def update_order_status(
    db: Session,
    *,
    order_id: uuid.UUID,
    actor: User,
    payload: OrderStatusUpdateRequest,
) -> Order:
    """Advance order lifecycle or enforce cancellation rules inside an atomic transaction."""
    try:
        order = db.scalar(_with_row_lock(select(Order).where(Order.id == order_id), db))
        if order is None:
            raise NotFoundException("Order not found.")

        if actor.role != UserRole.ADMIN and actor.id not in {order.seller_id, order.buyer_id}:
            raise ForbiddenException("You do not have permission to update this order.")

        target_status = payload.order_status
        current_status = order.order_status

        if target_status == OrderStatus.CANCELLED:
            if current_status not in _CANCELLABLE_STATUSES:
                raise BadRequestException(
                    f"Order cannot be cancelled once in '{current_status.value}' status."
                )
        elif target_status != current_status:
            allowed_next = _ALLOWED_TRANSITIONS.get(current_status, set())
            if target_status not in allowed_next:
                raise BadRequestException(
                    f"Invalid order transition from '{current_status.value}' "
                    f"to '{target_status.value}'."
                )

        listing = db.scalar(
            _with_row_lock(
                select(EWasteListing).where(EWasteListing.id == order.listing_id),
                db,
            )
        )

        now = _utc_now()
        order.order_status = target_status
        if payload.payment_status is not None:
            order.payment_status = payload.payment_status

        if target_status == OrderStatus.CANCELLED:
            order.cancelled_at = now
            order.cancellation_reason = payload.reason or "Cancelled by transaction participant."
            if order.offer_id is not None:
                linked_offer = db.scalar(select(Offer).where(Offer.id == order.offer_id))
                if linked_offer is not None and linked_offer.offer_status == OfferStatus.ACCEPTED:
                    linked_offer.offer_status = OfferStatus.EXPIRED
                    linked_offer.response_note = "Associated order was cancelled."
        elif target_status == OrderStatus.COMPLETED:
            order.completed_at = now

        if listing is not None and target_status in _ORDER_TO_LISTING_STATUS:
            listing.status = _ORDER_TO_LISTING_STATUS[target_status]

        if target_status != current_status:
            item_label = listing.product_name if listing is not None else "e-waste item"
            for party_id in {order.seller_id, order.buyer_id}:
                notification_service.notify_user(
                    db,
                    user_id=party_id,
                    notification_type="order_status",
                    reference_id=order.id,
                    title=f"Order Status: {target_status.value.replace('_', ' ').title()}",
                    message=f"Order for '{item_label}' is now '{target_status.value}'.",
                )

        if target_status == OrderStatus.COMPLETED and current_status != OrderStatus.COMPLETED:
            db.flush()
            reward_service.award_points_for_completed_order(db, order=order)
            certificate_service.issue_certificate_for_completed_order(db, order=order)

        db.commit()
        return _get_order_with_relations(db, order.id)
    except Exception:
        db.rollback()
        raise
