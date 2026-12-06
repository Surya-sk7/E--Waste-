"""
SQLAlchemy ORM models registry.
All models must be imported here so Alembic auto-detection and SQLAlchemy
relationship resolution discover every table on Base.metadata.
"""

from app.database.base import Base
from app.models.audit_log import AuditLog
from app.models.auth_token import AuthToken, RevokedToken
from app.models.category import EWasteCategory
from app.models.certificate import Certificate
from app.models.collector_profile import CollectorProfile
from app.models.complaint import Complaint
from app.models.enums import (
    AccountStatus,
    AuthTokenPurpose,
    CategoryStatus,
    CollectorVerificationStatus,
    ComplaintPriority,
    ComplaintStatus,
    ListingCondition,
    ListingStatus,
    OfferStatus,
    OrderStatus,
    PaymentStatus,
    PickupStatus,
    RecyclerVerificationStatus,
    RewardType,
    UserRole,
)
from app.models.listing import EWasteListing
from app.models.notification import Notification
from app.models.offer import Offer
from app.models.order import Order
from app.models.pickup import Pickup
from app.models.recycler_profile import RecyclerProfile
from app.models.review import Review
from app.models.reward import Reward
from app.models.reward_rule import RewardRule
from app.models.user import User

__all__ = [
    "Base",
    "User",
    "EWasteCategory",
    "EWasteListing",
    "Offer",
    "Order",
    "Pickup",
    "RecyclerProfile",
    "CollectorProfile",
    "Reward",
    "RewardRule",
    "Certificate",
    "Review",
    "Notification",
    "RevokedToken",
    "AuthToken",
    "AuditLog",
    "Complaint",
    "UserRole",
    "AccountStatus",
    "AuthTokenPurpose",
    "CategoryStatus",
    "CollectorVerificationStatus",
    "ComplaintPriority",
    "ComplaintStatus",
    "ListingCondition",
    "ListingStatus",
    "OfferStatus",
    "OrderStatus",
    "PaymentStatus",
    "PickupStatus",
    "RecyclerVerificationStatus",
    "RewardType",
]
