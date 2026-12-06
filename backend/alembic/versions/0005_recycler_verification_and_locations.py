"""Extend recycler_profiles with location, service categories, and confidential verification fields.

Revision ID: 0005_recycler_verification_and_locations
Revises: 0004_marketplace_offers_and_orders
Create Date: 2026-12-06 12:45:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0005_recycler_verification_and_locations"
down_revision: Union[str, None] = "0004_marketplace_offers_and_orders"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("recycler_profiles", sa.Column("city", sa.String(length=100), nullable=True))
    op.add_column("recycler_profiles", sa.Column("state", sa.String(length=100), nullable=True))
    op.add_column("recycler_profiles", sa.Column("pincode", sa.String(length=20), nullable=True))
    op.add_column(
        "recycler_profiles",
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("service_categories", sa.JSON(), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("service_pincodes", sa.JSON(), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("operating_hours", sa.String(length=200), nullable=True),
    )
    op.add_column("recycler_profiles", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("recycler_profiles", sa.Column("website", sa.String(length=255), nullable=True))
    op.add_column(
        "recycler_profiles",
        sa.Column("contact_phone", sa.String(length=30), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("certification_authority", sa.String(length=200), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("registration_document_url", sa.String(length=500), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("additional_document_urls", sa.JSON(), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("verification_submitted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("verified_by_admin_id", sa.Uuid(), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("verification_notes", sa.String(length=500), nullable=True),
    )
    op.add_column(
        "recycler_profiles",
        sa.Column("review_count", sa.Integer(), nullable=False, server_default="0"),
    )

    op.create_check_constraint(
        op.f("ck_recycler_profiles_recycler_review_count_non_negative"),
        "recycler_profiles",
        "review_count >= 0",
    )
    op.create_foreign_key(
        op.f("fk_recycler_profiles_verified_by_admin_id_users"),
        "recycler_profiles",
        "users",
        ["verified_by_admin_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(op.f("ix_recycler_profiles_city"), "recycler_profiles", ["city"], unique=False)
    op.create_index(op.f("ix_recycler_profiles_state"), "recycler_profiles", ["state"], unique=False)
    op.create_index(
        op.f("ix_recycler_profiles_pincode"),
        "recycler_profiles",
        ["pincode"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_recycler_profiles_pincode"), table_name="recycler_profiles")
    op.drop_index(op.f("ix_recycler_profiles_state"), table_name="recycler_profiles")
    op.drop_index(op.f("ix_recycler_profiles_city"), table_name="recycler_profiles")
    op.drop_constraint(
        op.f("fk_recycler_profiles_verified_by_admin_id_users"),
        "recycler_profiles",
        type_="foreignkey",
    )
    op.drop_constraint(
        op.f("ck_recycler_profiles_recycler_review_count_non_negative"),
        "recycler_profiles",
        type_="check",
    )

    for col in (
        "review_count",
        "verification_notes",
        "verified_by_admin_id",
        "verified_at",
        "verification_submitted_at",
        "additional_document_urls",
        "registration_document_url",
        "certification_authority",
        "contact_phone",
        "website",
        "description",
        "operating_hours",
        "service_pincodes",
        "service_categories",
        "longitude",
        "latitude",
        "pincode",
        "state",
        "city",
    ):
        op.drop_column("recycler_profiles", col)
