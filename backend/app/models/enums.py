"""Shared Python enums mapped to PostgreSQL enum types."""

import enum


class UserRole(str, enum.Enum):
    INDIVIDUAL = "individual"
    BUSINESS = "business"
    RECYCLER = "recycler"
    COLLECTOR = "collector"
    ADMIN = "admin"


class AccountStatus(str, enum.Enum):
    ACTIVE = "active"
    PENDING = "pending"
    SUSPENDED = "suspended"


class CategoryStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


class ListingCondition(str, enum.Enum):
    WORKING = "working"
    REFURBISHABLE = "refurbishable"
    PARTS_ONLY = "parts_only"
    SCRAP = "scrap"


class ListingStatus(str, enum.Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    UNDER_OFFER = "under_offer"
    SOLD = "sold"
    PICKUP_SCHEDULED = "pickup_scheduled"
    PENDING_PICKUP = "pending_pickup"
    ACCEPTED = "accepted"
    IN_TRANSIT = "in_transit"
    PROCESSING = "processing"
    COMPLETED = "completed"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class OfferStatus(str, enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXPIRED = "expired"
    WITHDRAWN = "withdrawn"


class OrderStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    PICKUP_SCHEDULED = "pickup_scheduled"
    IN_TRANSIT = "in_transit"
    COLLECTED = "collected"
    IN_INSPECTION = "in_inspection"
    PROCESSING = "processing"
    COMPLETED = "completed"
    DISPUTED = "disputed"
    CANCELLED = "cancelled"


class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    AUTHORIZED = "authorized"
    PAID = "paid"
    REFUNDED = "refunded"
    FAILED = "failed"


class PickupStatus(str, enum.Enum):
    SCHEDULED = "scheduled"
    ASSIGNED = "assigned"
    RESCHEDULED = "rescheduled"
    EN_ROUTE = "en_route"
    ARRIVED = "arrived"
    ITEM_VERIFIED = "item_verified"
    COLLECTED = "collected"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class RecyclerVerificationStatus(str, enum.Enum):
    NOT_SUBMITTED = "not_submitted"
    UNDER_REVIEW = "under_review"
    VERIFIED = "verified"
    REJECTED = "rejected"
    EXPIRED = "expired"


class CollectorVerificationStatus(str, enum.Enum):
    NOT_SUBMITTED = "not_submitted"
    UNDER_REVIEW = "under_review"
    VERIFIED = "verified"
    REJECTED = "rejected"
    EXPIRED = "expired"


class RewardType(str, enum.Enum):
    EARNED = "earned"
    REDEEMED = "redeemed"
    REFERRAL = "referral"
    BONUS = "bonus"


class AuthTokenPurpose(str, enum.Enum):
    EMAIL_VERIFICATION = "email_verification"
    PASSWORD_RESET = "password_reset"


class ComplaintStatus(str, enum.Enum):
    OPEN = "open"
    IN_REVIEW = "in_review"
    RESOLVED = "resolved"
    DISMISSED = "dismissed"


class ComplaintPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"
