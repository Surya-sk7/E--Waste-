"""Add reward_rules, duplicate-reward guards, certificate snapshots, and notification types.

Revision ID: 0007_rewards_certificates_notifications
Revises: 0006_collector_profiles_and_pickup_tracking
Create Date: 2026-12-06 13:10:00.000000
"""

from datetime import datetime, timezone
from decimal import Decimal
from typing import Sequence, Union
import uuid

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0007_rewards_certificates_notifications"
down_revision: Union[str, None] = "0006_collector_profiles_and_pickup_tracking"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()

    condition_enum = postgresql.ENUM(
        "working",
        "refurbishable",
        "parts_only",
        "scrap",
        name="listing_condition_enum",
        create_type=False,
    )

    # 1. reward_rules
    op.create_table(
        "reward_rules",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("rule_code", sa.String(length=80), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("category_id", sa.Uuid(), nullable=True),
        sa.Column("condition", condition_enum, nullable=True),
        sa.Column("base_points", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("points_per_kg", sa.Integer(), nullable=False, server_default="20"),
        sa.Column("min_weight_kg", sa.Numeric(precision=10, scale=2), nullable=False, server_default="0.00"),
        sa.Column("max_points_per_order", sa.Integer(), nullable=True),
        sa.Column("priority", sa.Integer(), nullable=False, server_default="100"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("description", sa.String(length=300), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "base_points >= 0",
            name=op.f("ck_reward_rules_reward_rule_base_points_non_negative"),
        ),
        sa.CheckConstraint(
            "points_per_kg >= 0",
            name=op.f("ck_reward_rules_reward_rule_points_per_kg_non_negative"),
        ),
        sa.CheckConstraint(
            "min_weight_kg >= 0",
            name=op.f("ck_reward_rules_reward_rule_min_weight_non_negative"),
        ),
        sa.CheckConstraint(
            "max_points_per_order IS NULL OR max_points_per_order >= 0",
            name=op.f("ck_reward_rules_reward_rule_max_points_non_negative"),
        ),
        sa.ForeignKeyConstraint(
            ["category_id"],
            ["ewaste_categories.id"],
            name=op.f("fk_reward_rules_category_id_ewaste_categories"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_reward_rules")),
        sa.UniqueConstraint("rule_code", name=op.f("uq_reward_rules_rule_code")),
    )
    op.create_index(op.f("ix_reward_rules_category_id"), "reward_rules", ["category_id"], unique=False)
    op.create_index(op.f("ix_reward_rules_is_active"), "reward_rules", ["is_active"], unique=False)
    op.create_index(op.f("ix_reward_rules_priority"), "reward_rules", ["priority"], unique=False)
    op.create_index(op.f("ix_reward_rules_rule_code"), "reward_rules", ["rule_code"], unique=True)

    # Seed default fallback reward rule
    now = datetime.now(timezone.utc)
    rules_table = sa.table(
        "reward_rules",
        sa.column("id", sa.Uuid()),
        sa.column("rule_code", sa.String()),
        sa.column("name", sa.String()),
        sa.column("base_points", sa.Integer()),
        sa.column("points_per_kg", sa.Integer()),
        sa.column("min_weight_kg", sa.Numeric()),
        sa.column("max_points_per_order", sa.Integer()),
        sa.column("priority", sa.Integer()),
        sa.column("is_active", sa.Boolean()),
        sa.column("description", sa.String()),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("updated_at", sa.DateTime(timezone=True)),
    )
    bind.execute(
        rules_table.insert().values(
            id=uuid.uuid4(),
            rule_code="DEFAULT_COMPLETED_ORDER",
            name="Default Completed E-Waste Recycling Reward",
            base_points=50,
            points_per_kg=20,
            min_weight_kg=Decimal("0.00"),
            max_points_per_order=5000,
            priority=1000,
            is_active=True,
            description="Awards 50 base EcoPoints plus 20 points per kg on completed transactions.",
            created_at=now,
            updated_at=now,
        )
    )

    # 2. Extend rewards with order_id, rule_id, and duplicate prevention index
    op.add_column("rewards", sa.Column("order_id", sa.Uuid(), nullable=True))
    op.add_column("rewards", sa.Column("rule_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f("fk_rewards_order_id_orders"),
        "rewards",
        "orders",
        ["order_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_foreign_key(
        op.f("fk_rewards_rule_id_reward_rules"),
        "rewards",
        "reward_rules",
        ["rule_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(op.f("ix_rewards_order_id"), "rewards", ["order_id"], unique=False)
    op.create_index(
        "uq_rewards_unique_order_earned",
        "rewards",
        ["user_id", "order_id", "reward_type"],
        unique=True,
        postgresql_where=sa.text("order_id IS NOT NULL"),
        sqlite_where=sa.text("order_id IS NOT NULL"),
    )

    # 3. Extend certificates
    op.add_column(
        "certificates",
        sa.Column(
            "is_government_issued",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column("certificates", sa.Column("certificate_snapshot", sa.JSON(), nullable=True))

    # 4. Extend notifications
    op.add_column(
        "notifications",
        sa.Column(
            "notification_type",
            sa.String(length=50),
            nullable=False,
            server_default="general",
        ),
    )
    op.add_column("notifications", sa.Column("reference_id", sa.Uuid(), nullable=True))
    op.add_column("notifications", sa.Column("read_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "notifications",
        sa.Column("email_sent", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index(
        op.f("ix_notifications_notification_type"),
        "notifications",
        ["notification_type"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_notifications_notification_type"), table_name="notifications")
    op.drop_column("notifications", "email_sent")
    op.drop_column("notifications", "read_at")
    op.drop_column("notifications", "reference_id")
    op.drop_column("notifications", "notification_type")

    op.drop_column("certificates", "certificate_snapshot")
    op.drop_column("certificates", "is_government_issued")

    op.drop_index("uq_rewards_unique_order_earned", table_name="rewards")
    op.drop_index(op.f("ix_rewards_order_id"), table_name="rewards")
    op.drop_constraint(op.f("fk_rewards_rule_id_reward_rules"), "rewards", type_="foreignkey")
    op.drop_constraint(op.f("fk_rewards_order_id_orders"), "rewards", type_="foreignkey")
    op.drop_column("rewards", "rule_id")
    op.drop_column("rewards", "order_id")

    op.drop_table("reward_rules")
