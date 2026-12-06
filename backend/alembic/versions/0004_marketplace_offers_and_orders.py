"""Add offer history fields, order lifecycle statuses, and active-listing unique guards.

Revision ID: 0004_marketplace_offers_and_orders
Revises: 0003_listing_marketplace_fields_and_categories
Create Date: 2026-12-06 12:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0004_marketplace_offers_and_orders"
down_revision: Union[str, None] = "0003_listing_marketplace_fields_and_categories"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        with op.get_context().autocommit_block():
            for enum_val in ("pending", "in_transit"):
                op.execute(
                    sa.text(
                        f"ALTER TYPE order_status_enum ADD VALUE IF NOT EXISTS '{enum_val}'"
                    )
                )

    # Extend offers with response metadata & partial unique guard on pending bids
    op.add_column(
        "offers",
        sa.Column("responded_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "offers",
        sa.Column("response_note", sa.String(length=300), nullable=True),
    )
    op.create_index(
        "uq_offers_pending_buyer_listing",
        "offers",
        ["listing_id", "buyer_id"],
        unique=True,
        postgresql_where=sa.text("offer_status = 'pending'"),
        sqlite_where=sa.text("offer_status = 'pending'"),
    )

    # Extend orders with offer_id, notes, cancellation/completion metadata, and partial uniqueness
    op.drop_index(op.f("ix_orders_listing_id"), table_name="orders")
    op.drop_constraint(op.f("uq_orders_listing_id"), "orders", type_="unique")
    op.create_index(op.f("ix_orders_listing_id"), "orders", ["listing_id"], unique=False)
    op.create_index(
        "uq_orders_active_listing",
        "orders",
        ["listing_id"],
        unique=True,
        postgresql_where=sa.text("order_status != 'cancelled'"),
        sqlite_where=sa.text("order_status != 'cancelled'"),
    )

    op.add_column("orders", sa.Column("offer_id", sa.Uuid(), nullable=True))
    op.add_column("orders", sa.Column("notes", sa.Text(), nullable=True))
    op.add_column("orders", sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "orders",
        sa.Column("cancellation_reason", sa.String(length=300), nullable=True),
    )
    op.add_column("orders", sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True))
    op.create_foreign_key(
        op.f("fk_orders_offer_id_offers"),
        "orders",
        "offers",
        ["offer_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_unique_constraint(op.f("uq_orders_offer_id"), "orders", ["offer_id"])
    op.create_index(op.f("ix_orders_offer_id"), "orders", ["offer_id"], unique=True)


def downgrade() -> None:
    op.drop_index(op.f("ix_orders_offer_id"), table_name="orders")
    op.drop_constraint(op.f("uq_orders_offer_id"), "orders", type_="unique")
    op.drop_constraint(op.f("fk_orders_offer_id_offers"), "orders", type_="foreignkey")
    op.drop_column("orders", "completed_at")
    op.drop_column("orders", "cancellation_reason")
    op.drop_column("orders", "cancelled_at")
    op.drop_column("orders", "notes")
    op.drop_column("orders", "offer_id")

    op.drop_index("uq_orders_active_listing", table_name="orders")
    op.drop_index(op.f("ix_orders_listing_id"), table_name="orders")
    op.create_unique_constraint(op.f("uq_orders_listing_id"), "orders", ["listing_id"])
    op.create_index(op.f("ix_orders_listing_id"), "orders", ["listing_id"], unique=True)

    op.drop_index("uq_offers_pending_buyer_listing", table_name="offers")
    op.drop_column("offers", "response_note")
    op.drop_column("offers", "responded_at")
