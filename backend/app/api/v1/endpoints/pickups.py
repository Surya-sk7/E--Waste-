"""Pickup scheduling, collector assignment, proof upload, and status synchronization endpoints."""

from datetime import date
from decimal import Decimal
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import (
    get_current_active_user,
    require_admin,
    require_collector,
)
from app.database.session import get_db
from app.models.enums import PickupStatus
from app.models.user import User
from app.schemas.pickup import (
    PickupAssignRequest,
    PickupCreate,
    PickupListResponse,
    PickupProofUploadResponse,
    PickupPublic,
    PickupStatusUpdateRequest,
)
from app.services import pickup_service

router = APIRouter(prefix="/pickups", tags=["Pickups & Logistics"])


@router.get(
    "/my-assignments",
    response_model=PickupListResponse,
    status_code=status.HTTP_200_OK,
    summary="Get collector's assigned pickups",
    description="List active pickup assignments and completed/cancelled history for the logged-in collector.",
)
def get_my_assignments(
    pickup_status: Optional[PickupStatus] = Query(default=None, alias="status"),
    include_history: bool = Query(default=True),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    collector_user: User = Depends(require_collector),
    db: Session = Depends(get_db),
) -> PickupListResponse:
    items, total, total_pages = pickup_service.list_collector_assignments(
        db,
        collector_user=collector_user,
        pickup_status=pickup_status,
        include_history=include_history,
        page=page,
        page_size=page_size,
    )
    return PickupListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post(
    "",
    response_model=PickupPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Request pickup for a confirmed order",
    description=(
        "Seller, buyer, or Admin schedules a pickup for a confirmed order and automatically "
        "updates order and listing statuses to 'pickup_scheduled'."
    ),
)
def create_pickup(
    payload: PickupCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> PickupPublic:
    pickup = pickup_service.create_pickup_request(
        db,
        actor=current_user,
        payload=payload,
    )
    return pickup_service.serialize_pickup(pickup, viewer=current_user)


@router.get(
    "",
    response_model=PickupListResponse,
    status_code=status.HTTP_200_OK,
    summary="List pickups and pickup history",
    description=(
        "Role-scoped pickup schedule and history. Sellers/buyers see their order pickups, "
        "collectors see assigned pickups, and Admins see all pickups."
    ),
)
def list_pickups(
    pickup_status: Optional[PickupStatus] = Query(default=None, alias="status"),
    scheduled_date: Optional[date] = Query(default=None),
    history_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> PickupListResponse:
    items, total, total_pages = pickup_service.list_pickups(
        db,
        actor=current_user,
        pickup_status=pickup_status,
        scheduled_date=scheduled_date,
        history_only=history_only,
        page=page,
        page_size=page_size,
    )
    return PickupListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/{pickup_id}/assign",
    response_model=PickupPublic,
    status_code=status.HTTP_200_OK,
    summary="Assign a verified collector to a pickup (Admin only)",
    description="Assign an active, admin-verified collector to a scheduled or rescheduled pickup.",
)
def assign_collector(
    pickup_id: uuid.UUID,
    payload: PickupAssignRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> PickupPublic:
    pickup = pickup_service.assign_collector(
        db,
        pickup_id=pickup_id,
        admin_user=admin_user,
        payload=payload,
    )
    return pickup_service.serialize_pickup(pickup, viewer=admin_user)


@router.put(
    "/{pickup_id}/status",
    response_model=PickupPublic,
    status_code=status.HTTP_200_OK,
    summary="Update pickup status & synchronize order",
    description=(
        "Advance field pickup workflow with strict role and precondition checks, record optional "
        "client-reported coordinates (marked gps_location_verified=false), and sync order status."
    ),
)
def update_pickup_status(
    pickup_id: uuid.UUID,
    payload: PickupStatusUpdateRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> PickupPublic:
    pickup = pickup_service.update_pickup_status(
        db,
        pickup_id=pickup_id,
        actor=current_user,
        payload=payload,
    )
    return pickup_service.serialize_pickup(pickup, viewer=current_user)


@router.post(
    "/{pickup_id}/proof",
    response_model=PickupProofUploadResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload pickup proof image & verify item",
    description=(
        "Validate JPEG/PNG/WebP proof photo, save in private storage, optionally record "
        "client GPS coordinates (marked unverified), and confirm collected item verification."
    ),
)
async def upload_pickup_proof(
    pickup_id: uuid.UUID,
    file: UploadFile = File(...),
    item_verified: bool = Form(default=True),
    notes: Optional[str] = Form(default=None),
    reported_latitude: Optional[Decimal] = Form(default=None),
    reported_longitude: Optional[Decimal] = Form(default=None),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> PickupProofUploadResponse:
    uploaded_url, pickup = await pickup_service.upload_pickup_proof(
        db,
        pickup_id=pickup_id,
        actor=current_user,
        file=file,
        item_verified=item_verified,
        notes=notes,
        reported_latitude=reported_latitude,
        reported_longitude=reported_longitude,
    )
    return PickupProofUploadResponse(
        pickup_id=pickup.id,
        uploaded_url=uploaded_url,
        proof_image_urls=list(pickup.proof_image_urls or []),
        pickup_status=pickup.pickup_status,
        item_verified=pickup.item_verified,
        gps_location_verified=pickup.gps_location_verified,
    )
