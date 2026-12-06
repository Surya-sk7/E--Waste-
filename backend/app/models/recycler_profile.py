"""SQLAlchemy ORM model for recycler business profiles and verification status."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
import uuid
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import RecyclerVerificationStatus

if TYPE_CHECKING:
    from app.models.review import Review
    from app.models.user import User


class RecyclerProfile(Base, TimestampMixin):
    """Business profile, service locations, and admin verification for a recycler account."""

    __tablename__ = "recycler_profiles"
    __table_args__ = (
        CheckConstraint("rating >= 0 AND rating <= 5", name="recycler_rating_range"),
        CheckConstraint("review_count >= 0", name="recycler_review_count_non_negative"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    business_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    registration_number: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
        unique=True,
    )
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    location: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    state: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    pincode: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6), nullable=True)
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6), nullable=True)
    service_categories: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    service_pincodes: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    operating_hours: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    contact_phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)

    # Compliance & Verification Evidence (confidential fields never exposed to public)
    certification_authority: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    registration_document_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    additional_document_urls: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    verification_status: Mapped[RecyclerVerificationStatus] = mapped_column(
        enum_column(RecyclerVerificationStatus, "recycler_verification_status_enum"),
        nullable=False,
        default=RecyclerVerificationStatus.NOT_SUBMITTED,
        index=True,
    )
    verification_submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    verified_by_admin_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    verification_notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Reputation Metrics
    rating: Mapped[Decimal] = mapped_column(
        Numeric(3, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    review_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Relationships
    user: Mapped["User"] = relationship(
        back_populates="recycler_profile",
        foreign_keys=[user_id],
    )
    verified_by_admin: Mapped[Optional["User"]] = relationship(
        foreign_keys=[verified_by_admin_id],
    )
    reviews: Mapped[List["Review"]] = relationship(
        back_populates="recycler",
        cascade="all, delete-orphan",
    )
