"""SQLAlchemy ORM model for platform users across all roles."""

from __future__ import annotations

from datetime import datetime
import uuid
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, DateTime, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import AccountStatus, UserRole

if TYPE_CHECKING:
    from app.models.auth_token import AuthToken, RevokedToken
    from app.models.certificate import Certificate
    from app.models.collector_profile import CollectorProfile
    from app.models.listing import EWasteListing
    from app.models.notification import Notification
    from app.models.offer import Offer
    from app.models.order import Order
    from app.models.pickup import Pickup
    from app.models.recycler_profile import RecyclerProfile
    from app.models.review import Review
    from app.models.reward import Reward


class User(Base, TimestampMixin):
    """Represents an individual, business, recycler, collector, or admin account."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    phone_number: Mapped[Optional[str]] = mapped_column(String(30), nullable=True, unique=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        enum_column(UserRole, "user_role_enum"),
        nullable=False,
        default=UserRole.INDIVIDUAL,
        index=True,
    )
    address: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    state: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    pincode: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    account_status: Mapped[AccountStatus] = mapped_column(
        enum_column(AccountStatus, "account_status_enum"),
        nullable=False,
        default=AccountStatus.ACTIVE,
        index=True,
    )
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    email_verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Relationships
    listings: Mapped[List["EWasteListing"]] = relationship(
        back_populates="user",
        foreign_keys="EWasteListing.user_id",
        cascade="all, delete-orphan",
    )
    offers_made: Mapped[List["Offer"]] = relationship(
        back_populates="buyer",
        foreign_keys="Offer.buyer_id",
        cascade="all, delete-orphan",
    )
    sales_orders: Mapped[List["Order"]] = relationship(
        back_populates="seller",
        foreign_keys="Order.seller_id",
    )
    purchase_orders: Mapped[List["Order"]] = relationship(
        back_populates="buyer",
        foreign_keys="Order.buyer_id",
    )
    pickups_assigned: Mapped[List["Pickup"]] = relationship(
        back_populates="collector",
        foreign_keys="Pickup.collector_id",
    )
    recycler_profile: Mapped[Optional["RecyclerProfile"]] = relationship(
        back_populates="user",
        foreign_keys="RecyclerProfile.user_id",
        uselist=False,
        cascade="all, delete-orphan",
    )
    collector_profile: Mapped[Optional["CollectorProfile"]] = relationship(
        back_populates="user",
        foreign_keys="CollectorProfile.user_id",
        uselist=False,
        cascade="all, delete-orphan",
    )
    rewards: Mapped[List["Reward"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
    certificates: Mapped[List["Certificate"]] = relationship(
        back_populates="user",
    )
    reviews_written: Mapped[List["Review"]] = relationship(
        back_populates="reviewer",
        foreign_keys="Review.reviewer_id",
        cascade="all, delete-orphan",
    )
    notifications: Mapped[List["Notification"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
    auth_tokens: Mapped[List["AuthToken"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
    revoked_tokens: Mapped[List["RevokedToken"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
