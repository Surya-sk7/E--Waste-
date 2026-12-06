"""Add listing price/location/gallery fields, status enum values, and default categories.

Revision ID: 0003_listing_marketplace_fields_and_categories
Revises: 0002_auth_tokens_and_user_security
Create Date: 2026-12-06 12:25:00.000000
"""

from datetime import datetime, timezone
from typing import Sequence, Union
import uuid

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0003_listing_marketplace_fields_and_categories"
down_revision: Union[str, None] = "0002_auth_tokens_and_user_security"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DEFAULT_CATEGORIES = [
    ("Mobile phones", "Smartphones, feature phones, and cellular handsets", "smartphone"),
    ("Laptops", "Notebooks, ultrabooks, and business laptops", "laptop"),
    ("Computers", "Desktop towers, workstations, all-in-ones, and servers", "monitor"),
    ("Batteries", "Lithium-ion, laptop, UPS, and lead-acid rechargeable packs", "battery-charging"),
    ("Televisions", "LED, OLED, LCD, and smart television panels", "tv"),
    ("Printers", "Laser, inkjet, multifunction, and office scanners", "printer"),
    ("Refrigerators", "Domestic and commercial cooling appliances", "refrigerator"),
    ("Electronic accessories", "Chargers, cables, routers, keyboards, and peripherals", "cable"),
    ("Circuit boards", "Motherboards, PCBs, RAM modules, and processor boards", "cpu"),
    ("Other electronic waste", "Miscellaneous household or commercial e-waste equipment", "recycle"),
]


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            for enum_val in ("under_offer", "sold", "pickup_scheduled"):
                op.execute(
                    sa.text(
                        f"ALTER TYPE listing_status_enum ADD VALUE IF NOT EXISTS '{enum_val}'"
                    )
                )

    op.add_column(
        "ewaste_listings",
        sa.Column("estimated_price", sa.Numeric(precision=12, scale=2), nullable=True),
    )
    op.add_column(
        "ewaste_listings",
        sa.Column("image_urls", sa.JSON(), nullable=True),
    )
    op.add_column(
        "ewaste_listings",
        sa.Column("city", sa.String(length=100), nullable=True),
    )
    op.add_column(
        "ewaste_listings",
        sa.Column("state", sa.String(length=100), nullable=True),
    )
    op.add_column(
        "ewaste_listings",
        sa.Column("pincode", sa.String(length=20), nullable=True),
    )
    op.create_check_constraint(
        op.f("ck_ewaste_listings_estimated_price_non_negative"),
        "ewaste_listings",
        "estimated_price IS NULL OR estimated_price >= 0",
    )
    op.create_index(
        op.f("ix_ewaste_listings_estimated_price"),
        "ewaste_listings",
        ["estimated_price"],
        unique=False,
    )
    op.create_index(op.f("ix_ewaste_listings_city"), "ewaste_listings", ["city"], unique=False)
    op.create_index(
        op.f("ix_ewaste_listings_pincode"),
        "ewaste_listings",
        ["pincode"],
        unique=False,
    )

    now = datetime.now(timezone.utc)
    categories_table = sa.table(
        "ewaste_categories",
        sa.column("id", sa.Uuid()),
        sa.column("category_name", sa.String()),
        sa.column("description", sa.Text()),
        sa.column("icon", sa.String()),
        sa.column("status", sa.String()),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("updated_at", sa.DateTime(timezone=True)),
    )
    for name, description, icon in DEFAULT_CATEGORIES:
        existing = bind.execute(
            sa.select(categories_table.c.id).where(categories_table.c.category_name == name)
        ).scalar_one_or_none()
        if existing is None:
            bind.execute(
                categories_table.insert().values(
                    id=uuid.uuid4(),
                    category_name=name,
                    description=description,
                    icon=icon,
                    status="active",
                    created_at=now,
                    updated_at=now,
                )
            )


def downgrade() -> None:
    op.drop_index(op.f("ix_ewaste_listings_pincode"), table_name="ewaste_listings")
    op.drop_index(op.f("ix_ewaste_listings_city"), table_name="ewaste_listings")
    op.drop_index(op.f("ix_ewaste_listings_estimated_price"), table_name="ewaste_listings")
    op.drop_constraint(
        op.f("ck_ewaste_listings_estimated_price_non_negative"),
        "ewaste_listings",
        type_="check",
    )
    op.drop_column("ewaste_listings", "pincode")
    op.drop_column("ewaste_listings", "state")
    op.drop_column("ewaste_listings", "city")
    op.drop_column("ewaste_listings", "image_urls")
    op.drop_column("ewaste_listings", "estimated_price")
