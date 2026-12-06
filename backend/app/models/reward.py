"""SQLAlchemy ORM model for user EcoPoints and reward ledger entries."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Index, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import RewardType

if TYPE_CHECKING:
    from app.models.user import User


class Reward(Base, TimestampMixin):
    """Tracks EcoPoints earned, redeemed, or awarded via referrals/bonuses."""

    __tablename__ = "rewards"
    __table_args__ = (
        Index("ix_rewards_user_created", "user_id", "created_at"),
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
    points: Mapped[int] = mapped_column(Integer, nullable=False)
    reward_type: Mapped[RewardType] = mapped_column(
        enum_column(RewardType, "reward_type_enum"),
        nullable=False,
        index=True,
    )
    description: Mapped[str] = mapped_column(String(300), nullable=False)

    # Relationships
    user: Mapped["User"] = relationship(back_populates="rewards")
