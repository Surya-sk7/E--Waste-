"""Order creation, transaction history, status tracking, and cancellation endpoints."""

from typing import Literal, Optional
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user
from app.database.session import get_db
from app.models.enums import OrderStatus
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderListResponse,
    OrderPublic,
    OrderStatusUpdateRequest,
)
from app.services import order_service

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post(
    "",
    response_model=OrderPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create an order from an accepted offer",
    description=(
        "Create a confirmed transaction order after an offer has been accepted, enforcing "
        "single-active-order uniqueness per listing inside a database transaction."
    ),
)
def create_order(
    payload: OrderCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OrderPublic:
    order = order_service.create_order_from_offer(
        db,
        actor=current_user,
        payload=payload,
    )
    return OrderPublic.model_validate(order)


@router.get(
    "",
    response_model=OrderListResponse,
    status_code=status.HTTP_200_OK,
    summary="List transaction orders",
    description="Retrieve order history scoped to orders where the user is buyer or seller (or all for Admin).",
)
def list_orders(
    order_status: Optional[OrderStatus] = Query(default=None, alias="status"),
    role_view: Optional[Literal["all", "seller", "buyer"]] = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OrderListResponse:
    items, total, total_pages = order_service.list_orders(
        db,
        actor=current_user,
        order_status=order_status,
        role_view=None if role_view == "all" else role_view,
        page=page,
        page_size=page_size,
    )
    return OrderListResponse(
        items=[OrderPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/{order_id}",
    response_model=OrderPublic,
    status_code=status.HTTP_200_OK,
    summary="Get order details",
    description="Return full transaction and fulfillment details to order buyer, seller, or Admin.",
)
def get_order_detail(
    order_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OrderPublic:
    order = order_service.get_order_for_participant(
        db,
        order_id=order_id,
        actor=current_user,
    )
    return OrderPublic.model_validate(order)


@router.put(
    "/{order_id}/status",
    response_model=OrderPublic,
    status_code=status.HTTP_200_OK,
    summary="Update or cancel order status",
    description=(
        "Advance order status (pending -> confirmed -> pickup_scheduled -> in_transit -> completed) "
        "or cancel prior to transit while keeping listing status synchronized."
    ),
)
def update_order_status(
    order_id: uuid.UUID,
    payload: OrderStatusUpdateRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> OrderPublic:
    order = order_service.update_order_status(
        db,
        order_id=order_id,
        actor=current_user,
        payload=payload,
    )
    return OrderPublic.model_validate(order)
