"""Add collector_profiles table and pickup workflow/proof/GPS tracking fields.

Revision ID: 0006_collector_profiles_and_pickup_tracking
Revises: 0005_recycler_verification_and_locations
Create Date: 2026-12-06 12:55:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0006_collector_profiles_and_pickup_tracking"
down_revision: Union[str, None] = "0005_recycler_verification_and_locations"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            for enum_val in ("arrived", "item_verified", "completed"):
                op.execute(
                    sa.text(
                        f"ALTER TYPE pickup_status_enum ADD VALUE IF NOT EXISTS '{enum_val}'"
                    )
                )

    # 1. collector_profiles
    op.create_table(
        "collector_profiles",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("vehicle_type", sa.String(length=80), nullable=True),
        sa.Column("vehicle_number", sa.String(length=40), nullable=True),
        sa.Column("license_number", sa.String(length=80), nullable=True),
        sa.Column("id_document_url", sa.String(length=500), nullable=True),
        sa.Column("service_city", sa.String(length=100), nullable=True),
        sa.Column("service_pincodes", sa.JSON(), nullable=True),
        sa.Column("is_available", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "verification_status",
            sa.Enum(
                "not_submitted",
                "under_review",
                "verified",
                "rejected",
                "expired",
                name="collector_verification_status_enum",
            ),
            nullable=False,
        ),
        sa.Column("verification_submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verified_by_admin_id", sa.Uuid(), nullable=True),
        sa.Column("verification_notes", sa.String(length=500), nullable=True),
        sa.Column("completed_pickups_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "completed_pickups_count >= 0",
            name=op.f("ck_collector_profiles_collector_completed_pickups_non_negative"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_collector_profiles_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["verified_by_admin_id"],
            ["users.id"],
            name=op.f("fk_collector_profiles_verified_by_admin_id_users"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_collector_profiles")),
        sa.UniqueConstraint("user_id", name=op.f("uq_collector_profiles_user_id")),
    )
    op.create_index(
        op.f("ix_collector_profiles_service_city"),
        "collector_profiles",
        ["service_city"],
        unique=False,
    )
    op.create_index(
        op.f("ix_collector_profiles_user_id"),
        "collector_profiles",
        ["user_id"],
        unique=True,
    )
    op.create_index(
        op.f("ix_collector_profiles_verification_status"),
        "collector_profiles",
        ["verification_status"],
        unique=False,
    )

    # 2. Extend pickups with workflow fields and partial active-order uniqueness
    op.drop_index(op.f("ix_pickups_order_id"), table_name="pickups")
    op.drop_constraint(op.f("uq_pickups_order_id"), "pickups", type_="unique")
    op.create_index(op.f("ix_pickups_order_id"), "pickups", ["order_id"], unique=False)
    op.create_index(
        "uq_pickups_active_order",
        "pickups",
        ["order_id"],
        unique=True,
        postgresql_where=sa.text("pickup_status != 'cancelled'"),
        sqlite_where=sa.text("pickup_status != 'cancelled'"),
    )

    op.add_column("pickups", sa.Column("time_slot", sa.String(length=60), nullable=True))
    op.add_column("pickups", sa.Column("city", sa.String(length=100), nullable=True))
    op.add_column("pickups", sa.Column("pincode", sa.String(length=20), nullable=True))
    op.add_column(
        "pickups",
        sa.Column("pickup_latitude", sa.Numeric(precision=9, scale=6), nullable=True),
    )
    op.add_column(
        "pickups",
        sa.Column("pickup_longitude", sa.Numeric(precision=9, scale=6), nullable=True),
    )
    op.add_column(
        "pickups",
        sa.Column("reported_latitude", sa.Numeric(precision=9, scale=6), nullable=True),
    )
    op.add_column(
        "pickups",
        sa.Column("reported_longitude", sa.Numeric(precision=9, scale=6), nullable=True),
    )
    op.add_column(
        "pickups",
        sa.Column(
            "gps_location_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "pickups",
        sa.Column("item_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.add_column(
        "pickups",
        sa.Column("item_verification_notes", sa.String(length=500), nullable=True),
    )
    op.add_column("pickups", sa.Column("proof_image_urls", sa.JSON(), nullable=True))
    op.add_column("pickups", sa.Column("status_history", sa.JSON(), nullable=True))
    op.add_column("pickups", sa.Column("assigned_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("pickups", sa.Column("arrived_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("pickups", sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f("ix_pickups_city"), "pickups", ["city"], unique=False)
    op.create_index(op.f("ix_pickups_pincode"), "pickups", ["pincode"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_pickups_pincode"), table_name="pickups")
    op.drop_index(op.f("ix_pickups_city"), table_name="pickups")
    for col in (
        "completed_at",
        "arrived_at",
        "assigned_at",
        "status_history",
        "proof_image_urls",
        "item_verification_notes",
        "item_verified",
        "gps_location_verified",
        "reported_longitude",
        "reported_latitude",
        "pickup_longitude",
        "pickup_latitude",
        "pincode",
        "city",
        "time_slot",
    ):
        op.drop_column("pickups", col)

    op.drop_index("uq_pickups_active_order", table_name="pickups")
    op.drop_index(op.f("ix_pickups_order_id"), table_name="pickups")
    op.create_unique_constraint(op.f("uq_pickups_order_id"), "pickups", ["order_id"])
    op.create_index(op.f("ix_pickups_order_id"), "pickups", ["order_id"], unique=True)

    op.drop_table("collector_profiles")
    sa.Enum(name="collector_verification_status_enum").drop(op.get_bind(), checkfirst=True)
