"""Service layer for recycler ratings and customer reviews."""

from decimal import Decimal, ROUND_HALF_UP
import math
from typing import List, Tuple
import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.models.recycler_profile import RecyclerProfile
from app.models.review import Review
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewPublic
from app.services.marketplace_service import mask_seller_display_name


def submit_review(db: Session, *, reviewer: User, payload: ReviewCreate) -> ReviewPublic:
    """Submit a rating/review for a recycler and update aggregate rating metrics atomically."""
    recycler = db.scalar(
        select(RecyclerProfile).where(RecyclerProfile.id == payload.recycler_id)
    )
    if recycler is None:
        raise NotFoundException("Recycler profile not found.")

    if recycler.user_id == reviewer.id:
        raise BadRequestException("Recyclers cannot review their own business profile.")

    existing = db.scalar(
        select(Review.id).where(
            Review.reviewer_id == reviewer.id,
            Review.recycler_id == recycler.id,
        )
    )
    if existing is not None:
        raise ConflictException("You have already submitted a review for this recycler.")

    try:
        review = Review(
            reviewer_id=reviewer.id,
            recycler_id=recycler.id,
            rating=payload.rating,
            comments=payload.comments,
        )
        db.add(review)
        db.flush()

        avg_val, total_count = db.execute(
            select(func.avg(Review.rating), func.count(Review.id)).where(
                Review.recycler_id == recycler.id
            )
        ).one()

        recycler.review_count = int(total_count or 0)
        recycler.rating = (
            Decimal(str(avg_val)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            if avg_val is not None
            else Decimal("0.00")
        )
        db.commit()
        db.refresh(review)

        return ReviewPublic(
            id=review.id,
            recycler_id=review.recycler_id,
            reviewer_id=review.reviewer_id,
            reviewer_name=mask_seller_display_name(reviewer),
            rating=review.rating,
            comments=review.comments,
            created_at=review.created_at,
            updated_at=review.updated_at,
        )
    except IntegrityError as exc:
        db.rollback()
        raise ConflictException("You have already submitted a review for this recycler.") from exc
    except Exception:
        db.rollback()
        raise


def list_recycler_reviews(
    db: Session,
    *,
    recycler_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[RecyclerProfile, List[ReviewPublic], int, int]:
    """List reviews for a recycler profile with aggregate rating summary."""
    recycler = db.scalar(select(RecyclerProfile).where(RecyclerProfile.id == recycler_id))
    if recycler is None:
        raise NotFoundException("Recycler profile not found.")

    total = int(
        db.scalar(
            select(func.count()).select_from(Review).where(Review.recycler_id == recycler_id)
        )
        or 0
    )
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = list(
        db.scalars(
            select(Review)
            .options(selectinload(Review.reviewer))
            .where(Review.recycler_id == recycler_id)
            .order_by(Review.created_at.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )

    items = [
        ReviewPublic(
            id=rev.id,
            recycler_id=rev.recycler_id,
            reviewer_id=rev.reviewer_id,
            reviewer_name=mask_seller_display_name(rev.reviewer),
            rating=rev.rating,
            comments=rev.comments,
            created_at=rev.created_at,
            updated_at=rev.updated_at,
        )
        for rev in rows
    ]
    return recycler, items, total, total_pages
