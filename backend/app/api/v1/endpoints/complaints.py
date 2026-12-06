"""User complaint submission and tracking endpoints."""

import math

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user
from app.database.session import get_db
from app.models.complaint import Complaint
from app.models.user import User
from app.schemas.admin import ComplaintCreate, ComplaintListResponse, ComplaintPublic
from app.services import admin_service

router = APIRouter(prefix="/complaints", tags=["Complaints & Support"])


@router.post(
    "",
    response_model=ComplaintPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a complaint or transaction dispute",
    description="Allow an authenticated user to open a support or dispute ticket for admin review.",
)
def submit_complaint(
    payload: ComplaintCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ComplaintPublic:
    complaint = admin_service.create_complaint(
        db,
        reporter=current_user,
        payload=payload,
    )
    return ComplaintPublic.model_validate(complaint)


@router.get(
    "/my-complaints",
    response_model=ComplaintListResponse,
    status_code=status.HTTP_200_OK,
    summary="View my submitted complaints",
    description="Return paginated complaints filed by the authenticated user.",
)
def list_my_complaints(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ComplaintListResponse:
    total = int(
        db.scalar(
            select(func.count())
            .select_from(Complaint)
            .where(Complaint.reporter_id == current_user.id)
        )
        or 0
    )
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size
    rows = db.scalars(
        select(Complaint)
        .where(Complaint.reporter_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).all()
    return ComplaintListResponse(
        items=[ComplaintPublic.model_validate(c) for c in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
