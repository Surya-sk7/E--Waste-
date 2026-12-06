"""SQLAlchemy ORM model for pickup appointments, proof uploads, and field verification."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
import uuid
from typing import TYPE_CHECKING, Any, Dict, List, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    JSON,
    Numeric,
    String,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import PickupStatus

if TYPE_CHECKING:
    from app.models.order import Order
    from app.models.user import User


class Pickup(Base, TimestampMixin):
    """Tracks logistics pickup scheduling, collector assignment, proof, and status audit history."""

    __tablename__ = "pickups"
    __table_args__ = (
        Index(
            "uq_pickups_active_order",
            "order_id",
            unique=True,
            postgresql_where=text("pickup_status != 'cancelled'"),
            sqlite_where=text("pickup_status != 'cancelled'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    order_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    collector_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    pickup_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    time_slot: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    pickup_address: Mapped[str] = mapped_column(String(300), nullable=False)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    pincode: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    pickup_latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6), nullable=True)
    pickup_longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6), nullable=True)
    reported_latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6), nullable=True)
    reported_longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(9, 6), nullable=True)
    gps_location_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    pickup_status: Mapped[PickupStatus] = mapped_column(
        enum_column(PickupStatus, "pickup_status_enum"),
        nullable=False,
        default=PickupStatus.SCHEDULED,
        index=True,
    )
    item_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    item_verification_notes: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    proof_image_urls: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    verification_details: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON,
        nullable=True,
    )
    status_history: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(
        JSON,
        nullable=True,
    )
    assigned_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    arrived_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    order: Mapped["Order"] = relationship(back_populates="pickups")
    collector: Mapped[Optional["User"]] = relationship(
        back_populates="pickups_assigned",
        foreign_keys=[collector_id],
    )
