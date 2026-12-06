"""Transactional offer management service for marketplace bidding and seller decisions."""

from datetime import datetime, timezone
import math
from typing import List, Optional, Tuple
import uuid

from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.models.enums import ListingStatus, OfferStatus, OrderStatus, UserRole
from app.models.listing import EWasteListing
from app.models.offer import Offer
from app.models.order import Order
from app.models.user import User
from app.schemas.offer import OfferCreate
from app.services import notification_service

_BIDDABLE_LISTING_STATUSES = {ListingStatus.ACTIVE, ListingStatus.UNDER_OFFER}


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _with_row_lock(stmt, db: Session):
    """Apply SELECT ... FOR UPDATE on PostgreSQL; SQLite relies on transaction + constraints."""
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        return stmt.with_for_update()
    return stmt


def _get_offer_with_relations(db: Session, offer_id: uuid.UUID) -> Offer:
    offer = db.scalar(
        select(Offer)
        .options(
            selectinload(Offer.listing),
            selectinload(Offer.buyer),
        )
        .where(Offer.id == offer_id)
    )
    if offer is None:
        raise NotFoundException("Offer not found.")
    return offer


def _has_active_order(db: Session, listing_id: uuid.UUID) -> bool:
    existing = db.scalar(
        select(Order.id).where(
            Order.listing_id == listing_id,
            Order.order_status != OrderStatus.CANCELLED,
        )
    )
    return existing is not None


def submit_offer(db: Session, *, buyer: User, payload: OfferCreate) -> Offer:
    """Create a pending offer for an active listing inside an atomic DB transaction."""
    try:
        listing = db.scalar(
            _with_row_lock(
                select(EWasteListing).where(EWasteListing.id == payload.listing_id),
                db,
            )
        )
        if listing is None:
            raise NotFoundException("Target e-waste listing not found.")

        if listing.user_id == buyer.id:
            raise BadRequestException("You cannot submit an offer on your own listing.")

        if listing.status not in _BIDDABLE_LISTING_STATUSES:
            raise BadRequestException(
                f"Cannot submit offers on a listing with status '{listing.status.value}'."
            )

        if _has_active_order(db, listing.id):
            raise ConflictException("An active order already exists for this listing.")

        duplicate_pending = db.scalar(
            select(Offer.id).where(
                Offer.listing_id == listing.id,
                Offer.buyer_id == buyer.id,
                Offer.offer_status == OfferStatus.PENDING,
            )
        )
        if duplicate_pending is not None:
            raise ConflictException(
                "You already have a pending offer for this listing. "
                "Withdraw your existing offer before submitting another."
            )

        offer = Offer(
            listing_id=listing.id,
            buyer_id=buyer.id,
            offered_price=payload.offered_price,
            message=payload.message,
            offer_status=OfferStatus.PENDING,
        )
        db.add(offer)

        if listing.status == ListingStatus.ACTIVE:
            listing.status = ListingStatus.UNDER_OFFER

        db.flush()
        notification_service.notify_user(
            db,
            user_id=listing.user_id,
            notification_type="offer",
            reference_id=offer.id,
            title="New Offer Received",
            message=(
                f"{buyer.full_name} submitted an offer of INR {payload.offered_price} "
                f"for '{listing.product_name}'."
            ),
        )
        db.commit()
        return _get_offer_with_relations(db, offer.id)
    except IntegrityError as exc:
        db.rollback()
        raise ConflictException(
            "You already have a pending offer for this listing."
        ) from exc
    except Exception:
        db.rollback()
        raise


def list_received_offers(
    db: Session,
    *,
    seller: User,
    offer_status: Optional[OfferStatus] = None,
    listing_id: Optional[uuid.UUID] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[Offer], int, int]:
    """List full offer history received on listings owned by the seller."""
    base_query = (
        select(Offer)
        .join(Offer.listing)
        .where(EWasteListing.user_id == seller.id)
    )
    count_query = (
        select(func.count())
        .select_from(Offer)
        .join(Offer.listing)
        .where(EWasteListing.user_id == seller.id)
    )

    if offer_status is not None:
        base_query = base_query.where(Offer.offer_status == offer_status)
        count_query = count_query.where(Offer.offer_status == offer_status)
    if listing_id is not None:
        base_query = base_query.where(Offer.listing_id == listing_id)
        count_query = count_query.where(Offer.listing_id == listing_id)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            base_query.options(
                selectinload(Offer.listing),
                selectinload(Offer.buyer),
            )
            .order_by(Offer.created_at.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )
    return items, total, total_pages


def list_sent_offers(
    db: Session,
    *,
    buyer: User,
    offer_status: Optional[OfferStatus] = None,
    listing_id: Optional[uuid.UUID] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[Offer], int, int]:
    """List full offer history submitted by the authenticated buyer."""
    base_query = select(Offer).where(Offer.buyer_id == buyer.id)
    count_query = select(func.count()).select_from(Offer).where(Offer.buyer_id == buyer.id)

    if offer_status is not None:
        base_query = base_query.where(Offer.offer_status == offer_status)
        count_query = count_query.where(Offer.offer_status == offer_status)
    if listing_id is not None:
        base_query = base_query.where(Offer.listing_id == listing_id)
        count_query = count_query.where(Offer.listing_id == listing_id)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            base_query.options(
                selectinload(Offer.listing),
                selectinload(Offer.buyer),
            )
            .order_by(Offer.created_at.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )
    return items, total, total_pages


def accept_offer(db: Session, *, offer_id: uuid.UUID, seller: User) -> Offer:
    """
    Atomically accept one pending offer on a listing, reject competing pending offers,
    and update listing status to 'accepted' inside a single database transaction.
    """
    try:
        offer = db.scalar(_with_row_lock(select(Offer).where(Offer.id == offer_id), db))
        if offer is None:
            raise NotFoundException("Offer not found.")

        listing = db.scalar(
            _with_row_lock(
                select(EWasteListing).where(EWasteListing.id == offer.listing_id),
                db,
            )
        )
        if listing is None:
            raise NotFoundException("Associated listing not found.")

        if seller.role != UserRole.ADMIN and listing.user_id != seller.id:
            raise ForbiddenException("Only the listing owner can accept offers for this listing.")

        if offer.offer_status != OfferStatus.PENDING:
            raise BadRequestException(
                f"Only pending offers can be accepted (current status: '{offer.offer_status.value}')."
            )

        if listing.status not in _BIDDABLE_LISTING_STATUSES:
            raise ConflictException(
                f"Listing is no longer open for offer acceptance (status: '{listing.status.value}')."
            )

        if _has_active_order(db, listing.id):
            raise ConflictException("An active order already exists for this listing.")

        already_accepted = db.scalar(
            select(Offer.id).where(
                Offer.listing_id == listing.id,
                Offer.offer_status == OfferStatus.ACCEPTED,
                Offer.id != offer.id,
            )
        )
        if already_accepted is not None:
            raise ConflictException("Another offer has already been accepted for this listing.")

        now = _utc_now()
        offer.offer_status = OfferStatus.ACCEPTED
        offer.responded_at = now

        # Auto-reject competing pending offers on the same listing
        competing_buyer_ids = list(
            db.scalars(
                select(Offer.buyer_id).where(
                    Offer.listing_id == listing.id,
                    Offer.id != offer.id,
                    Offer.offer_status == OfferStatus.PENDING,
                )
            ).all()
        )
        db.execute(
            update(Offer)
            .where(
                Offer.listing_id == listing.id,
                Offer.id != offer.id,
                Offer.offer_status == OfferStatus.PENDING,
            )
            .values(
                offer_status=OfferStatus.REJECTED,
                responded_at=now,
                response_note="Seller accepted another offer for this listing.",
            )
        )

        listing.status = ListingStatus.ACCEPTED
        notification_service.notify_user(
            db,
            user_id=offer.buyer_id,
            notification_type="offer",
            reference_id=offer.id,
            title="Offer Accepted",
            message=f"Your offer of INR {offer.offered_price} for '{listing.product_name}' was accepted.",
        )
        for comp_buyer_id in competing_buyer_ids:
            notification_service.notify_user(
                db,
                user_id=comp_buyer_id,
                notification_type="offer",
                reference_id=offer.id,
                title="Offer Update",
                message=f"Seller accepted another offer for '{listing.product_name}'.",
            )
        db.commit()
        return _get_offer_with_relations(db, offer.id)
    except Exception:
        db.rollback()
        raise


def reject_offer(
    db: Session,
    *,
    offer_id: uuid.UUID,
    seller: User,
    reason: Optional[str] = None,
) -> Offer:
    """Reject a pending offer and revert listing status to 'active' if no pending offers remain."""
    try:
        offer = db.scalar(_with_row_lock(select(Offer).where(Offer.id == offer_id), db))
        if offer is None:
            raise NotFoundException("Offer not found.")

        listing = db.scalar(
            _with_row_lock(
                select(EWasteListing).where(EWasteListing.id == offer.listing_id),
                db,
            )
        )
        if listing is None:
            raise NotFoundException("Associated listing not found.")

        if seller.role != UserRole.ADMIN and listing.user_id != seller.id:
            raise ForbiddenException("Only the listing owner can reject offers for this listing.")

        if offer.offer_status != OfferStatus.PENDING:
            raise BadRequestException(
                f"Only pending offers can be rejected (current status: '{offer.offer_status.value}')."
            )

        offer.offer_status = OfferStatus.REJECTED
        offer.responded_at = _utc_now()
        offer.response_note = reason

        remaining_pending = db.scalar(
            select(Offer.id).where(
                Offer.listing_id == listing.id,
                Offer.id != offer.id,
                Offer.offer_status == OfferStatus.PENDING,
            )
        )
        if remaining_pending is None and listing.status == ListingStatus.UNDER_OFFER:
            listing.status = ListingStatus.ACTIVE

        notification_service.notify_user(
            db,
            user_id=offer.buyer_id,
            notification_type="offer",
            reference_id=offer.id,
            title="Offer Rejected",
            message=f"Your offer for '{listing.product_name}' was declined by the seller.",
        )
        db.commit()
        return _get_offer_with_relations(db, offer.id)
    except Exception:
        db.rollback()
        raise


def withdraw_offer(
    db: Session,
    *,
    offer_id: uuid.UUID,
    buyer: User,
    reason: Optional[str] = None,
) -> Offer:
    """Allow a buyer to withdraw their own pending offer and sync listing status."""
    try:
        offer = db.scalar(_with_row_lock(select(Offer).where(Offer.id == offer_id), db))
        if offer is None:
            raise NotFoundException("Offer not found.")

        if buyer.role != UserRole.ADMIN and offer.buyer_id != buyer.id:
            raise ForbiddenException("You can only withdraw your own offers.")

        if offer.offer_status != OfferStatus.PENDING:
            raise BadRequestException(
                f"Only pending offers can be withdrawn (current status: '{offer.offer_status.value}')."
            )

        listing = db.scalar(
            _with_row_lock(
                select(EWasteListing).where(EWasteListing.id == offer.listing_id),
                db,
            )
        )
        offer.offer_status = OfferStatus.WITHDRAWN
        offer.responded_at = _utc_now()
        offer.response_note = reason or "Withdrawn by buyer."

        if listing is not None and listing.status == ListingStatus.UNDER_OFFER:
            remaining_pending = db.scalar(
                select(Offer.id).where(
                    Offer.listing_id == listing.id,
                    Offer.id != offer.id,
                    Offer.offer_status == OfferStatus.PENDING,
                )
            )
            if remaining_pending is None:
                listing.status = ListingStatus.ACTIVE

        db.commit()
        return _get_offer_with_relations(db, offer.id)
    except Exception:
        db.rollback()
        raise
