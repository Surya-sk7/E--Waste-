"""Administrator endpoints for approving or rejecting recycler verification requests."""

import math
from typing import Optional
import uuid

from fastapi import APIRouter, Body, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_admin
from app.database.session import get_db
from app.models.enums import RecyclerVerificationStatus
from app.models.recycler_profile import RecyclerProfile
from app.models.user import User
from app.schemas.admin import AdminPendingRecyclerListResponse
from app.schemas.recycler import (
    AdminRecyclerApprovalRequest,
    AdminRecyclerRejectionRequest,
    RecyclerConfidentialDetail,
)
from app.services import recycler_service

router = APIRouter(prefix="/admin/recyclers", tags=["Admin Recycler Verification"])


@router.get(
    "/pending",
    response_model=AdminPendingRecyclerListResponse,
    status_code=status.HTTP_200_OK,
    summary="List recyclers awaiting verification (Admin only)",
    description="Return paginated confidential compliance profiles awaiting admin review.",
)
def list_pending_verifications(
    verification_status: RecyclerVerificationStatus = Query(
        default=RecyclerVerificationStatus.UNDER_REVIEW,
        alias="status",
    ),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminPendingRecyclerListResponse:
    total = int(
        db.scalar(
            select(func.count())
            .select_from(RecyclerProfile)
            .where(RecyclerProfile.verification_status == verification_status)
        )
        or 0
    )
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    profiles = db.scalars(
        select(RecyclerProfile)
        .where(RecyclerProfile.verification_status == verification_status)
        .order_by(RecyclerProfile.updated_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()
    return AdminPendingRecyclerListResponse(
        items=[recycler_service.serialize_recycler_confidential(p) for p in profiles],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/{recycler_id}/approve",
    response_model=RecyclerConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Approve recycler verification (Admin only)",
    description=(
        "Verify a recycler after confirming supporting registration document evidence exists."
    ),
)
def approve_recycler(
    recycler_id: uuid.UUID,
    payload: Optional[AdminRecyclerApprovalRequest] = Body(default=None),
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> RecyclerConfidentialDetail:
    profile = recycler_service.admin_approve_recycler(
        db,
        recycler_id=recycler_id,
        admin_user=admin_user,
        notes=payload.notes if payload else None,
    )
    return recycler_service.serialize_recycler_confidential(profile)


@router.put(
    "/{recycler_id}/reject",
    response_model=RecyclerConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Reject recycler verification (Admin only)",
    description="Reject a recycler verification request with an explicit compliance reason.",
)
def reject_recycler(
    recycler_id: uuid.UUID,
    payload: AdminRecyclerRejectionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> RecyclerConfidentialDetail:
    profile = recycler_service.admin_reject_recycler(
        db,
        recycler_id=recycler_id,
        admin_user=admin_user,
        reason=payload.reason,
    )
    return recycler_service.serialize_recycler_confidential(profile)
