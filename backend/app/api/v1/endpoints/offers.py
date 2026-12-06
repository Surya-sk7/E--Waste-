"""Offer management endpoints for buyers and sellers."""

from typing import Optional
import uuid

from fastapi import APIRouter, Body, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user, require_roles
from app.database.session import get_db
from app.models.enums import OfferStatus, UserRole
from app.models.user import User
from app.schemas.offer import (
    OfferCreate,
    OfferDecisionNote,
    OfferListResponse,
    OfferPublic,
)
from app.services import offer_service

router = APIRouter(prefix="/offers", tags=["Offers"])

require_buyer_role = require_roles(UserRole.BUSINESS, UserRole.RECYCLER)
require_buyer_or_admin = require_roles(UserRole.BUSINESS, UserRole.RECYCLER, UserRole.ADMIN)


@router.post(
    "",
    response_model=OfferPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Submit an offer on an active listing",
    description=(
        "Allow verified business or recycler buyers to submit an offer. Prevents self-bidding, "
        "duplicate pending offers, and bids on closed/ordered listings."
    ),
)
def submit_offer(
    payload: OfferCreate,
    buyer: User = Depends(require_buyer_role),
    db: Session = Depends(get_db),
) -> OfferPublic:
    offer = offer_service.submit_offer(db, buyer=buyer, payload=payload)
    return OfferPublic.model_validate(offer)


@router.get(
    "/received",
    response_model=OfferListResponse,
    status_code=status.HTTP_200_OK,
    summary="View offers received by the seller",
    description="Return full offer history across all listings owned by the authenticated seller.",
)
def get_received_offers(
    offer_status: Optional[OfferStatus] = Query(default=None, alias="status"),
    listing_id: Optional[uuid.UUID] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    seller: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OfferListResponse:
    items, total, total_pages = offer_service.list_received_offers(
        db,
        seller=seller,
        offer_status=offer_status,
        listing_id=listing_id,
        page=page,
        page_size=page_size,
    )
    return OfferListResponse(
        items=[OfferPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/sent",
    response_model=OfferListResponse,
    status_code=status.HTTP_200_OK,
    summary="View offers submitted by the buyer",
    description="Return full offer history submitted by the authenticated buyer.",
)
def get_sent_offers(
    offer_status: Optional[OfferStatus] = Query(default=None, alias="status"),
    listing_id: Optional[uuid.UUID] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    buyer: User = Depends(require_buyer_or_admin),
    db: Session = Depends(get_db),
) -> OfferListResponse:
    items, total, total_pages = offer_service.list_sent_offers(
        db,
        buyer=buyer,
        offer_status=offer_status,
        listing_id=listing_id,
        page=page,
        page_size=page_size,
    )
    return OfferListResponse(
        items=[OfferPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/{offer_id}/accept",
    response_model=OfferPublic,
    status_code=status.HTTP_200_OK,
    summary="Accept a pending offer",
    description=(
        "Seller accepts a pending offer atomically inside a DB transaction, rejecting all "
        "competing pending offers and updating listing status to 'accepted'."
    ),
)
def accept_offer(
    offer_id: uuid.UUID,
    seller: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OfferPublic:
    offer = offer_service.accept_offer(db, offer_id=offer_id, seller=seller)
    return OfferPublic.model_validate(offer)


@router.put(
    "/{offer_id}/reject",
    response_model=OfferPublic,
    status_code=status.HTTP_200_OK,
    summary="Reject a pending offer",
    description="Seller rejects a pending offer and reverts listing to 'active' if no pending bids remain.",
)
def reject_offer(
    offer_id: uuid.UUID,
    payload: Optional[OfferDecisionNote] = Body(default=None),
    seller: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OfferPublic:
    offer = offer_service.reject_offer(
        db,
        offer_id=offer_id,
        seller=seller,
        reason=payload.reason if payload else None,
    )
    return OfferPublic.model_validate(offer)


@router.put(
    "/{offer_id}/withdraw",
    response_model=OfferPublic,
    status_code=status.HTTP_200_OK,
    summary="Withdraw a pending offer",
    description="Buyer withdraws their own pending offer and restores listing status if needed.",
)
def withdraw_offer(
    offer_id: uuid.UUID,
    payload: Optional[OfferDecisionNote] = Body(default=None),
    buyer: User = Depends(require_buyer_or_admin),
    db: Session = Depends(get_db),
) -> OfferPublic:
    offer = offer_service.withdraw_offer(
        db,
        offer_id=offer_id,
        buyer=buyer,
        reason=payload.reason if payload else None,
    )
    return OfferPublic.model_validate(offer)
