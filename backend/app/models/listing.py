"""SQLAlchemy ORM model for user e-waste listings."""

from __future__ import annotations

from decimal import Decimal
import uuid
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    Index,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import ListingCondition, ListingStatus

if TYPE_CHECKING:
    from app.models.category import EWasteCategory
    from app.models.offer import Offer
    from app.models.order import Order
    from app.models.user import User


class EWasteListing(Base, TimestampMixin):
    """Electronic waste listing created by an individual or business user."""

    __tablename__ = "ewaste_listings"
    __table_args__ = (
        CheckConstraint("quantity >= 1", name="quantity_positive"),
        CheckConstraint("weight IS NULL OR weight >= 0", name="weight_non_negative"),
        CheckConstraint(
            "estimated_price IS NULL OR estimated_price >= 0",
            name="estimated_price_non_negative",
        ),
        Index("ix_ewaste_listings_status_category", "status", "category_id"),
        Index("ix_ewaste_listings_user_created", "user_id", "created_at"),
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
        index=True,
    )
    category_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("ewaste_categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    product_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    brand: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    model: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    condition: Mapped[ListingCondition] = mapped_column(
        enum_column(ListingCondition, "listing_condition_enum"),
        nullable=False,
        index=True,
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    weight: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    estimated_price: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2),
        nullable=True,
        index=True,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    image_urls: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    pickup_address: Mapped[str] = mapped_column(String(300), nullable=False)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    state: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    pincode: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    status: Mapped[ListingStatus] = mapped_column(
        enum_column(ListingStatus, "listing_status_enum"),
        nullable=False,
        default=ListingStatus.ACTIVE,
        index=True,
    )

    # Relationships
    user: Mapped["User"] = relationship(
        back_populates="listings",
        foreign_keys=[user_id],
    )
    category: Mapped["EWasteCategory"] = relationship(
        back_populates="listings",
    )
    offers: Mapped[List["Offer"]] = relationship(
        back_populates="listing",
        cascade="all, delete-orphan",
    )
    orders: Mapped[List["Order"]] = relationship(
        back_populates="listing",
    )
