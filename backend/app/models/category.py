"""SQLAlchemy ORM model for e-waste device categories."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, enum_column
from app.models.enums import CategoryStatus

if TYPE_CHECKING:
    from app.models.listing import EWasteListing


class EWasteCategory(Base, TimestampMixin):
    """Supported electronic waste categories (e.g., Smartphones, Laptops, Printers)."""

    __tablename__ = "ewaste_categories"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    category_name: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
        unique=True,
        index=True,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    icon: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    status: Mapped[CategoryStatus] = mapped_column(
        enum_column(CategoryStatus, "category_status_enum"),
        nullable=False,
        default=CategoryStatus.ACTIVE,
        index=True,
    )

    # Relationships
    listings: Mapped[List["EWasteListing"]] = relationship(
        back_populates="category",
    )
