"""Recycler ratings and customer reviews endpoints."""

import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewListResponse, ReviewPublic
from app.services import review_service

router = APIRouter(prefix="/reviews", tags=["Recycler Reviews"])


@router.post(
    "",
    response_model=ReviewPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a recycler rating and review",
    description="Allow an authenticated user to rate (1-5) and review a recycler once.",
)
def submit_review(
    payload: ReviewCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> ReviewPublic:
    return review_service.submit_review(
        db,
        reviewer=current_user,
        payload=payload,
    )


@router.get(
    "/{recycler_id}",
    response_model=ReviewListResponse,
    status_code=status.HTTP_200_OK,
    summary="Get reviews and rating summary for a recycler",
    description="Return paginated customer reviews and aggregate average rating for a recycler.",
)
def get_recycler_reviews(
    recycler_id: uuid.UUID,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> ReviewListResponse:
    recycler, items, total, total_pages = review_service.list_recycler_reviews(
        db,
        recycler_id=recycler_id,
        page=page,
        page_size=page_size,
    )
    return ReviewListResponse(
        recycler_id=recycler.id,
        business_name=recycler.business_name,
        average_rating=recycler.rating,
        review_count=recycler.review_count,
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
