"""SQLAlchemy ORM model for recycler/buyer offers on e-waste listings."""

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
from app.models.enums import OfferStatus

if TYPE_CHECKING:
    from app.models.listing import EWasteListing
    from app.models.user import User


class Offer(Base, TimestampMixin):
    """Represents a bid/offer submitted by a recycler or buyer for an e-waste listing."""

    __tablename__ = "offers"
    __table_args__ = (
        CheckConstraint("offered_price > 0", name="offered_price_positive"),
        Index("ix_offers_listing_status", "listing_id", "offer_status"),
        Index(
            "uq_offers_pending_buyer_listing",
            "listing_id",
            "buyer_id",
            unique=True,
            postgresql_where=text("offer_status = 'pending'"),
            sqlite_where=text("offer_status = 'pending'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    listing_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("ewaste_listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    buyer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    offered_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    offer_status: Mapped[OfferStatus] = mapped_column(
        enum_column(OfferStatus, "offer_status_enum"),
        nullable=False,
        default=OfferStatus.PENDING,
        index=True,
    )
    responded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    response_note: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)

    # Relationships
    listing: Mapped["EWasteListing"] = relationship(back_populates="offers")
    buyer: Mapped["User"] = relationship(
        back_populates="offers_made",
        foreign_keys=[buyer_id],
    )
