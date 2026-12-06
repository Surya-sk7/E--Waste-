"""SQLAlchemy ORM model for admin-configurable reward allocation rules."""

from __future__ import annotations

from decimal import Decimal
import uuid
from typing import Optional

from sqlalchemy import Boolean, CheckConstraint, ForeignKey, Integer, Numeric, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import ListingCondition


class RewardRule(Base, TimestampMixin):
    """Configurable reward point calculation rules managed by administrators."""

    __tablename__ = "reward_rules"
    __table_args__ = (
        CheckConstraint("base_points >= 0", name="reward_rule_base_points_non_negative"),
        CheckConstraint("points_per_kg >= 0", name="reward_rule_points_per_kg_non_negative"),
        CheckConstraint("min_weight_kg >= 0", name="reward_rule_min_weight_non_negative"),
        CheckConstraint(
            "max_points_per_order IS NULL OR max_points_per_order >= 0",
            name="reward_rule_max_points_non_negative",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    rule_code: Mapped[str] = mapped_column(
        String(80),
        nullable=False,
        unique=True,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    category_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("ewaste_categories.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    condition: Mapped[Optional[ListingCondition]] = mapped_column(
        enum_column(ListingCondition, "listing_condition_enum"),
        nullable=True,
    )
    base_points: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    points_per_kg: Mapped[int] = mapped_column(Integer, nullable=False, default=20)
    min_weight_kg: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    max_points_per_order: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=100, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    description: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
