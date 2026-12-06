"""Pydantic schemas for recycler ratings and customer reviews."""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, Field, field_validator


class ReviewCreate(BaseModel):
    """Payload to submit a rating and review for a recycler profile."""

    recycler_id: uuid.UUID
    rating: int = Field(..., ge=1, le=5)
    comments: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("comments", mode="before")
    @classmethod
    def trim_comments(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None


class ReviewPublic(BaseModel):
    """Public review entry with privacy-masked reviewer display name."""

    id: uuid.UUID
    recycler_id: uuid.UUID
    reviewer_id: uuid.UUID
    reviewer_name: str
    rating: int
    comments: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ReviewListResponse(BaseModel):
    """Paginated recycler reviews with aggregate rating metrics."""

    recycler_id: uuid.UUID
    business_name: str
    average_rating: Decimal
    review_count: int
    items: List[ReviewPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
