"""Schema and ORM relationship tests for EcoExchange AI database models."""

from datetime import datetime, timezone
from decimal import Decimal
import uuid

from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import Session

from app.models import (
    AccountStatus,
    Base,
    CategoryStatus,
    Certificate,
    EWasteCategory,
    EWasteListing,
    ListingCondition,
    ListingStatus,
    Notification,
    Offer,
    OfferStatus,
    Order,
    OrderStatus,
    PaymentStatus,
    Pickup,
    PickupStatus,
    RecyclerProfile,
    RecyclerVerificationStatus,
    Review,
    Reward,
    RewardType,
    User,
    UserRole,
)


EXPECTED_TABLES = {
    "users",
    "ewaste_categories",
    "ewaste_listings",
    "offers",
    "orders",
    "pickups",
    "recycler_profiles",
    "rewards",
    "certificates",
    "reviews",
    "notifications",
    "revoked_tokens",
    "auth_tokens",
    "collector_profiles",
    "reward_rules",
    "audit_logs",
    "complaints",
}


def test_metadata_registers_all_expected_tables() -> None:
    assert set(Base.metadata.tables.keys()) == EXPECTED_TABLES


def test_enum_columns_store_lowercase_values() -> None:
    users_table = Base.metadata.tables["users"]
    listings_table = Base.metadata.tables["ewaste_listings"]
    orders_table = Base.metadata.tables["orders"]

    assert users_table.c.role.type.enums == [role.value for role in UserRole]
    assert users_table.c.account_status.type.enums == [status.value for status in AccountStatus]
    assert listings_table.c.condition.type.enums == [cond.value for cond in ListingCondition]
    assert listings_table.c.status.type.enums == [status.value for status in ListingStatus]
    assert orders_table.c.order_status.type.enums == [status.value for status in OrderStatus]
    assert orders_table.c.payment_status.type.enums == [status.value for status in PaymentStatus]


def test_create_all_and_end_to_end_relationships() -> None:
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)

    inspector = inspect(engine)
    assert EXPECTED_TABLES.issubset(set(inspector.get_table_names()))

    with Session(engine) as session:
        seller = User(
            id=uuid.uuid4(),
            full_name="Aarav Mehta",
            email="aarav@example.com",
            phone_number="+919876543210",
            hashed_password="hashed-password-value",
            role=UserRole.INDIVIDUAL,
            city="Bengaluru",
            state="Karnataka",
            pincode="560001",
            account_status=AccountStatus.ACTIVE,
        )
        recycler_user = User(
            id=uuid.uuid4(),
            full_name="GreenCycle Operations",
            email="ops@greencycle.example.com",
            phone_number="+919876543211",
            hashed_password="hashed-password-value",
            role=UserRole.RECYCLER,
            city="Bengaluru",
            state="Karnataka",
            pincode="560002",
            account_status=AccountStatus.ACTIVE,
        )
        collector = User(
            id=uuid.uuid4(),
            full_name="Vikram Rao",
            email="collector@example.com",
            phone_number="+919876543212",
            hashed_password="hashed-password-value",
            role=UserRole.COLLECTOR,
            account_status=AccountStatus.ACTIVE,
        )
        category = EWasteCategory(
            category_name="Laptops",
            description="Business and consumer laptops",
            icon="laptop",
            status=CategoryStatus.ACTIVE,
        )
        session.add_all([seller, recycler_user, collector, category])
        session.flush()

        recycler_profile = RecyclerProfile(
            user_id=recycler_user.id,
            business_name="GreenCycle Authorized Recyclers Pvt Ltd",
            registration_number="CPCB-KA-2026-001",
            address="Plot 42, Peenya Industrial Area",
            location="Bengaluru",
            verification_status=RecyclerVerificationStatus.VERIFIED,
            rating=Decimal("4.85"),
        )
        listing = EWasteListing(
            user_id=seller.id,
            category_id=category.id,
            product_name="Dell Latitude 7420",
            brand="Dell",
            model="Latitude 7420",
            condition=ListingCondition.REFURBISHABLE,
            quantity=1,
            weight=Decimal("1.35"),
            pickup_address="12 MG Road, Bengaluru",
            status=ListingStatus.ACTIVE,
        )
        session.add_all([recycler_profile, listing])
        session.flush()

        offer = Offer(
            listing_id=listing.id,
            buyer_id=recycler_user.id,
            offered_price=Decimal("8500.00"),
            message="Includes doorstep pickup",
            offer_status=OfferStatus.ACCEPTED,
        )
        order = Order(
            listing_id=listing.id,
            seller_id=seller.id,
            buyer_id=recycler_user.id,
            agreed_price=Decimal("8500.00"),
            order_status=OrderStatus.PICKUP_SCHEDULED,
            payment_status=PaymentStatus.PENDING,
        )
        session.add_all([offer, order])
        session.flush()

        pickup = Pickup(
            order_id=order.id,
            collector_id=collector.id,
            pickup_date=datetime.now(timezone.utc),
            pickup_address=listing.pickup_address,
            pickup_status=PickupStatus.ASSIGNED,
            verification_details={"otp_verified": True},
        )
        reward = Reward(
            user_id=seller.id,
            points=120,
            reward_type=RewardType.EARNED,
            description="Completed laptop recycling handoff",
        )
        certificate = Certificate(
            user_id=seller.id,
            order_id=order.id,
            certificate_number="ECO-2026-00001",
            certificate_url="https://example.com/certificates/ECO-2026-00001.pdf",
        )
        review = Review(
            reviewer_id=seller.id,
            recycler_id=recycler_profile.id,
            rating=5,
            comments="Prompt pickup and transparent weighing.",
        )
        notification = Notification(
            user_id=seller.id,
            title="Offer Accepted",
            message="Your offer from GreenCycle has been confirmed.",
        )
        session.add_all([pickup, reward, certificate, review, notification])
        session.commit()

        session.refresh(seller)
        session.refresh(recycler_user)
        session.refresh(order)

        assert len(seller.listings) == 1
        assert len(seller.rewards) == 1
        assert len(seller.certificates) == 1
        assert len(seller.reviews_written) == 1
        assert len(seller.notifications) == 1
        assert recycler_user.recycler_profile is not None
        assert recycler_user.recycler_profile.business_name == "GreenCycle Authorized Recyclers Pvt Ltd"
        assert len(order.pickups) == 1
        assert order.pickups[0].collector_id == collector.id
        assert order.certificate is not None
        assert order.certificate.certificate_number == "ECO-2026-00001"
