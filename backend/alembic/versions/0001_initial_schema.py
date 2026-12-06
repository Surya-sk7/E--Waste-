"""Initial PostgreSQL schema for EcoExchange AI (11 core tables).

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-06 12:05:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. users
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("full_name", sa.String(length=150), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("phone_number", sa.String(length=30), nullable=True),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column(
            "role",
            sa.Enum(
                "individual",
                "business",
                "recycler",
                "collector",
                "admin",
                name="user_role_enum",
            ),
            nullable=False,
        ),
        sa.Column("address", sa.String(length=255), nullable=True),
        sa.Column("city", sa.String(length=100), nullable=True),
        sa.Column("state", sa.String(length=100), nullable=True),
        sa.Column("pincode", sa.String(length=20), nullable=True),
        sa.Column(
            "account_status",
            sa.Enum("active", "pending", "suspended", name="account_status_enum"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("email", name=op.f("uq_users_email")),
        sa.UniqueConstraint("phone_number", name=op.f("uq_users_phone_number")),
    )
    op.create_index(op.f("ix_users_account_status"), "users", ["account_status"], unique=False)
    op.create_index(op.f("ix_users_city"), "users", ["city"], unique=False)
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)
    op.create_index(op.f("ix_users_full_name"), "users", ["full_name"], unique=False)
    op.create_index(op.f("ix_users_pincode"), "users", ["pincode"], unique=False)
    op.create_index(op.f("ix_users_role"), "users", ["role"], unique=False)

    # 2. ewaste_categories
    op.create_table(
        "ewaste_categories",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("category_name", sa.String(length=120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("icon", sa.String(length=100), nullable=True),
        sa.Column(
            "status",
            sa.Enum("active", "inactive", name="category_status_enum"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_ewaste_categories")),
        sa.UniqueConstraint("category_name", name=op.f("uq_ewaste_categories_category_name")),
    )
    op.create_index(
        op.f("ix_ewaste_categories_category_name"),
        "ewaste_categories",
        ["category_name"],
        unique=True,
    )
    op.create_index(
        op.f("ix_ewaste_categories_status"),
        "ewaste_categories",
        ["status"],
        unique=False,
    )

    # 3. recycler_profiles
    op.create_table(
        "recycler_profiles",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("business_name", sa.String(length=200), nullable=False),
        sa.Column("registration_number", sa.String(length=120), nullable=False),
        sa.Column("address", sa.String(length=300), nullable=False),
        sa.Column("location", sa.String(length=150), nullable=False),
        sa.Column(
            "verification_status",
            sa.Enum(
                "not_submitted",
                "under_review",
                "verified",
                "rejected",
                "expired",
                name="recycler_verification_status_enum",
            ),
            nullable=False,
        ),
        sa.Column("rating", sa.Numeric(precision=3, scale=2), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "rating >= 0 AND rating <= 5",
            name=op.f("ck_recycler_profiles_recycler_rating_range"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_recycler_profiles_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_recycler_profiles")),
        sa.UniqueConstraint(
            "registration_number",
            name=op.f("uq_recycler_profiles_registration_number"),
        ),
        sa.UniqueConstraint("user_id", name=op.f("uq_recycler_profiles_user_id")),
    )
    op.create_index(
        op.f("ix_recycler_profiles_business_name"),
        "recycler_profiles",
        ["business_name"],
        unique=False,
    )
    op.create_index(
        op.f("ix_recycler_profiles_location"),
        "recycler_profiles",
        ["location"],
        unique=False,
    )
    op.create_index(
        op.f("ix_recycler_profiles_user_id"),
        "recycler_profiles",
        ["user_id"],
        unique=True,
    )
    op.create_index(
        op.f("ix_recycler_profiles_verification_status"),
        "recycler_profiles",
        ["verification_status"],
        unique=False,
    )

    # 4. ewaste_listings
    op.create_table(
        "ewaste_listings",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("category_id", sa.Uuid(), nullable=False),
        sa.Column("product_name", sa.String(length=200), nullable=False),
        sa.Column("brand", sa.String(length=100), nullable=True),
        sa.Column("model", sa.String(length=120), nullable=True),
        sa.Column(
            "condition",
            sa.Enum(
                "working",
                "refurbishable",
                "parts_only",
                "scrap",
                name="listing_condition_enum",
            ),
            nullable=False,
        ),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("weight", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=True),
        sa.Column("pickup_address", sa.String(length=300), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "draft",
                "active",
                "pending_pickup",
                "accepted",
                "in_transit",
                "processing",
                "completed",
                "rejected",
                "cancelled",
                name="listing_status_enum",
            ),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("quantity >= 1", name=op.f("ck_ewaste_listings_quantity_positive")),
        sa.CheckConstraint(
            "weight IS NULL OR weight >= 0",
            name=op.f("ck_ewaste_listings_weight_non_negative"),
        ),
        sa.ForeignKeyConstraint(
            ["category_id"],
            ["ewaste_categories.id"],
            name=op.f("fk_ewaste_listings_category_id_ewaste_categories"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_ewaste_listings_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_ewaste_listings")),
    )
    op.create_index(op.f("ix_ewaste_listings_brand"), "ewaste_listings", ["brand"], unique=False)
    op.create_index(
        op.f("ix_ewaste_listings_category_id"),
        "ewaste_listings",
        ["category_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_ewaste_listings_condition"),
        "ewaste_listings",
        ["condition"],
        unique=False,
    )
    op.create_index(
        op.f("ix_ewaste_listings_product_name"),
        "ewaste_listings",
        ["product_name"],
        unique=False,
    )
    op.create_index(op.f("ix_ewaste_listings_status"), "ewaste_listings", ["status"], unique=False)
    op.create_index(
        "ix_ewaste_listings_status_category",
        "ewaste_listings",
        ["status", "category_id"],
        unique=False,
    )
    op.create_index(
        "ix_ewaste_listings_user_created",
        "ewaste_listings",
        ["user_id", "created_at"],
        unique=False,
    )
    op.create_index(op.f("ix_ewaste_listings_user_id"), "ewaste_listings", ["user_id"], unique=False)

    # 5. offers
    op.create_table(
        "offers",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("buyer_id", sa.Uuid(), nullable=False),
        sa.Column("offered_price", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column(
            "offer_status",
            sa.Enum(
                "pending",
                "accepted",
                "rejected",
                "expired",
                "withdrawn",
                name="offer_status_enum",
            ),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("offered_price > 0", name=op.f("ck_offers_offered_price_positive")),
        sa.ForeignKeyConstraint(
            ["buyer_id"],
            ["users.id"],
            name=op.f("fk_offers_buyer_id_users"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["listing_id"],
            ["ewaste_listings.id"],
            name=op.f("fk_offers_listing_id_ewaste_listings"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_offers")),
    )
    op.create_index(op.f("ix_offers_buyer_id"), "offers", ["buyer_id"], unique=False)
    op.create_index(op.f("ix_offers_listing_id"), "offers", ["listing_id"], unique=False)
    op.create_index("ix_offers_listing_status", "offers", ["listing_id", "offer_status"], unique=False)
    op.create_index(op.f("ix_offers_offer_status"), "offers", ["offer_status"], unique=False)

    # 6. orders
    op.create_table(
        "orders",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("seller_id", sa.Uuid(), nullable=False),
        sa.Column("buyer_id", sa.Uuid(), nullable=False),
        sa.Column("agreed_price", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column(
            "order_status",
            sa.Enum(
                "confirmed",
                "pickup_scheduled",
                "collected",
                "in_inspection",
                "processing",
                "completed",
                "disputed",
                "cancelled",
                name="order_status_enum",
            ),
            nullable=False,
        ),
        sa.Column(
            "payment_status",
            sa.Enum(
                "pending",
                "authorized",
                "paid",
                "refunded",
                "failed",
                name="payment_status_enum",
            ),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "agreed_price >= 0",
            name=op.f("ck_orders_agreed_price_non_negative"),
        ),
        sa.ForeignKeyConstraint(
            ["buyer_id"],
            ["users.id"],
            name=op.f("fk_orders_buyer_id_users"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["listing_id"],
            ["ewaste_listings.id"],
            name=op.f("fk_orders_listing_id_ewaste_listings"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["seller_id"],
            ["users.id"],
            name=op.f("fk_orders_seller_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_orders")),
        sa.UniqueConstraint("listing_id", name=op.f("uq_orders_listing_id")),
    )
    op.create_index(op.f("ix_orders_buyer_id"), "orders", ["buyer_id"], unique=False)
    op.create_index("ix_orders_buyer_status", "orders", ["buyer_id", "order_status"], unique=False)
    op.create_index(op.f("ix_orders_listing_id"), "orders", ["listing_id"], unique=True)
    op.create_index(op.f("ix_orders_order_status"), "orders", ["order_status"], unique=False)
    op.create_index(op.f("ix_orders_payment_status"), "orders", ["payment_status"], unique=False)
    op.create_index(op.f("ix_orders_seller_id"), "orders", ["seller_id"], unique=False)
    op.create_index("ix_orders_seller_status", "orders", ["seller_id", "order_status"], unique=False)

    # 7. pickups
    op.create_table(
        "pickups",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("order_id", sa.Uuid(), nullable=False),
        sa.Column("collector_id", sa.Uuid(), nullable=True),
        sa.Column("pickup_date", sa.DateTime(timezone=True), nullable=False),
        sa.Column("pickup_address", sa.String(length=300), nullable=False),
        sa.Column(
            "pickup_status",
            sa.Enum(
                "scheduled",
                "assigned",
                "rescheduled",
                "en_route",
                "collected",
                "failed",
                "cancelled",
                name="pickup_status_enum",
            ),
            nullable=False,
        ),
        sa.Column("verification_details", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["collector_id"],
            ["users.id"],
            name=op.f("fk_pickups_collector_id_users"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["order_id"],
            ["orders.id"],
            name=op.f("fk_pickups_order_id_orders"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_pickups")),
        sa.UniqueConstraint("order_id", name=op.f("uq_pickups_order_id")),
    )
    op.create_index(op.f("ix_pickups_collector_id"), "pickups", ["collector_id"], unique=False)
    op.create_index(op.f("ix_pickups_order_id"), "pickups", ["order_id"], unique=True)
    op.create_index(op.f("ix_pickups_pickup_date"), "pickups", ["pickup_date"], unique=False)
    op.create_index(op.f("ix_pickups_pickup_status"), "pickups", ["pickup_status"], unique=False)

    # 8. rewards
    op.create_table(
        "rewards",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("points", sa.Integer(), nullable=False),
        sa.Column(
            "reward_type",
            sa.Enum("earned", "redeemed", "referral", "bonus", name="reward_type_enum"),
            nullable=False,
        ),
        sa.Column("description", sa.String(length=300), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_rewards_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_rewards")),
    )
    op.create_index(op.f("ix_rewards_reward_type"), "rewards", ["reward_type"], unique=False)
    op.create_index("ix_rewards_user_created", "rewards", ["user_id", "created_at"], unique=False)
    op.create_index(op.f("ix_rewards_user_id"), "rewards", ["user_id"], unique=False)

    # 9. certificates
    op.create_table(
        "certificates",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("order_id", sa.Uuid(), nullable=False),
        sa.Column("certificate_number", sa.String(length=100), nullable=False),
        sa.Column("certificate_url", sa.String(length=500), nullable=True),
        sa.Column("issued_date", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["order_id"],
            ["orders.id"],
            name=op.f("fk_certificates_order_id_orders"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_certificates_user_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_certificates")),
        sa.UniqueConstraint(
            "certificate_number",
            name=op.f("uq_certificates_certificate_number"),
        ),
        sa.UniqueConstraint("order_id", name=op.f("uq_certificates_order_id")),
    )
    op.create_index(
        op.f("ix_certificates_certificate_number"),
        "certificates",
        ["certificate_number"],
        unique=True,
    )
    op.create_index(
        op.f("ix_certificates_issued_date"),
        "certificates",
        ["issued_date"],
        unique=False,
    )
    op.create_index(op.f("ix_certificates_order_id"), "certificates", ["order_id"], unique=True)
    op.create_index(op.f("ix_certificates_user_id"), "certificates", ["user_id"], unique=False)

    # 10. reviews
    op.create_table(
        "reviews",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("reviewer_id", sa.Uuid(), nullable=False),
        sa.Column("recycler_id", sa.Uuid(), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("comments", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("rating >= 1 AND rating <= 5", name=op.f("ck_reviews_review_rating_range")),
        sa.ForeignKeyConstraint(
            ["recycler_id"],
            ["recycler_profiles.id"],
            name=op.f("fk_reviews_recycler_id_recycler_profiles"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["reviewer_id"],
            ["users.id"],
            name=op.f("fk_reviews_reviewer_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_reviews")),
        sa.UniqueConstraint("reviewer_id", "recycler_id", name="uq_reviews_reviewer_recycler"),
    )
    op.create_index(op.f("ix_reviews_recycler_id"), "reviews", ["recycler_id"], unique=False)
    op.create_index(op.f("ix_reviews_reviewer_id"), "reviews", ["reviewer_id"], unique=False)

    # 11. notifications
    op.create_table(
        "notifications",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("read_status", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_notifications_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_notifications")),
    )
    op.create_index(
        op.f("ix_notifications_read_status"),
        "notifications",
        ["read_status"],
        unique=False,
    )
    op.create_index(op.f("ix_notifications_user_id"), "notifications", ["user_id"], unique=False)
    op.create_index(
        "ix_notifications_user_read_created",
        "notifications",
        ["user_id", "read_status", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_table("notifications")
    op.drop_table("reviews")
    op.drop_table("certificates")
    op.drop_table("rewards")
    op.drop_table("pickups")
    op.drop_table("orders")
    op.drop_table("offers")
    op.drop_table("ewaste_listings")
    op.drop_table("recycler_profiles")
    op.drop_table("ewaste_categories")
    op.drop_table("users")

    bind = op.get_bind()
    for enum_name in (
        "reward_type_enum",
        "pickup_status_enum",
        "payment_status_enum",
        "order_status_enum",
        "offer_status_enum",
        "listing_status_enum",
        "listing_condition_enum",
        "recycler_verification_status_enum",
        "category_status_enum",
        "account_status_enum",
        "user_role_enum",
    ):
        sa.Enum(name=enum_name).drop(bind, checkfirst=True)
