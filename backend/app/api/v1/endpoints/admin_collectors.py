"""Administrator endpoints for reviewing and verifying collection partners."""

from typing import List, Optional
import uuid

from fastapi import APIRouter, Body, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_admin
from app.database.session import get_db
from app.models.enums import CollectorVerificationStatus
from app.models.user import User
from app.schemas.collector import (
    AdminCollectorApprovalRequest,
    AdminCollectorRejectionRequest,
    CollectorConfidentialDetail,
)
from app.services import collector_service

router = APIRouter(prefix="/admin/collectors", tags=["Admin Collector Verification"])


@router.get(
    "",
    response_model=List[CollectorConfidentialDetail],
    status_code=status.HTTP_200_OK,
    summary="List collectors (Admin only)",
    description="List registered collection partners filtered by verification status or city.",
)
def list_collectors(
    verification_status: Optional[CollectorVerificationStatus] = Query(
        default=None, alias="status"
    ),
    city: Optional[str] = Query(default=None),
    _admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> List[CollectorConfidentialDetail]:
    profiles = collector_service.list_collectors(
        db,
        verification_status=verification_status,
        city=city,
    )
    return [collector_service.serialize_collector_confidential(p) for p in profiles]


@router.put(
    "/{collector_id}/approve",
    response_model=CollectorConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Approve collector verification (Admin only)",
    description="Verify a collector after confirming uploaded ID/license document evidence exists.",
)
def approve_collector(
    collector_id: uuid.UUID,
    payload: Optional[AdminCollectorApprovalRequest] = Body(default=None),
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CollectorConfidentialDetail:
    profile = collector_service.admin_approve_collector(
        db,
        collector_id=collector_id,
        admin_user=admin_user,
        notes=payload.notes if payload else None,
    )
    return collector_service.serialize_collector_confidential(profile)


@router.put(
    "/{collector_id}/reject",
    response_model=CollectorConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Reject collector verification (Admin only)",
    description="Reject a collector verification submission with an audit reason.",
)
def reject_collector(
    collector_id: uuid.UUID,
    payload: AdminCollectorRejectionRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CollectorConfidentialDetail:
    profile = collector_service.admin_reject_collector(
        db,
        collector_id=collector_id,
        admin_user=admin_user,
        reason=payload.reason,
    )
    return collector_service.serialize_collector_confidential(profile)
