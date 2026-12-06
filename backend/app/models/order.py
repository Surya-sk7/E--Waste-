"""SQLAlchemy ORM model for confirmed e-waste orders."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
import uuid
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import OrderStatus, PaymentStatus

if TYPE_CHECKING:
    from app.models.certificate import Certificate
    from app.models.listing import EWasteListing
    from app.models.offer import Offer
    from app.models.pickup import Pickup
    from app.models.user import User


class Order(Base, TimestampMixin):
    """Represents a confirmed transaction between a seller and a recycler/buyer."""

    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint("agreed_price >= 0", name="agreed_price_non_negative"),
        Index("ix_orders_seller_status", "seller_id", "order_status"),
        Index("ix_orders_buyer_status", "buyer_id", "order_status"),
        Index(
            "uq_orders_active_listing",
            "listing_id",
            unique=True,
            postgresql_where=text("order_status != 'cancelled'"),
            sqlite_where=text("order_status != 'cancelled'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    listing_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("ewaste_listings.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    offer_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("offers.id", ondelete="SET NULL"),
        nullable=True,
        unique=True,
        index=True,
    )
    seller_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    buyer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    agreed_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    order_status: Mapped[OrderStatus] = mapped_column(
        enum_column(OrderStatus, "order_status_enum"),
        nullable=False,
        default=OrderStatus.CONFIRMED,
        index=True,
    )
    payment_status: Mapped[PaymentStatus] = mapped_column(
        enum_column(PaymentStatus, "payment_status_enum"),
        nullable=False,
        default=PaymentStatus.PENDING,
        index=True,
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    cancellation_reason: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    listing: Mapped["EWasteListing"] = relationship(back_populates="orders")
    offer: Mapped[Optional["Offer"]] = relationship(foreign_keys=[offer_id])
    seller: Mapped["User"] = relationship(
        back_populates="sales_orders",
        foreign_keys=[seller_id],
    )
    buyer: Mapped["User"] = relationship(
        back_populates="purchase_orders",
        foreign_keys=[buyer_id],
    )
    pickups: Mapped[List["Pickup"]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
    )
    certificate: Mapped[Optional["Certificate"]] = relationship(
        back_populates="order",
        uselist=False,
    )
