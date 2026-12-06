"""SQLAlchemy ORM model for field collection partners and verification status."""

from __future__ import annotations

from datetime import datetime
import uuid
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import CollectorVerificationStatus

if TYPE_CHECKING:
    from app.models.user import User


class CollectorProfile(Base, TimestampMixin):
    """Profile, vehicle details, service coverage, and admin verification for a collector."""

    __tablename__ = "collector_profiles"
    __table_args__ = (
        CheckConstraint(
            "completed_pickups_count >= 0",
            name="collector_completed_pickups_non_negative",
        ),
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
    vehicle_type: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    vehicle_number: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    license_number: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    id_document_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    service_city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    service_pincodes: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    verification_status: Mapped[CollectorVerificationStatus] = mapped_column(
        enum_column(CollectorVerificationStatus, "collector_verification_status_enum"),
        nullable=False,
        default=CollectorVerificationStatus.NOT_SUBMITTED,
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
    completed_pickups_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Relationships
    user: Mapped["User"] = relationship(
        back_populates="collector_profile",
        foreign_keys=[user_id],
    )
    verified_by_admin: Mapped[Optional["User"]] = relationship(
        foreign_keys=[verified_by_admin_id],
    )
