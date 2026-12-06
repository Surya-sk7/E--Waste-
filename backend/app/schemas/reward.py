"""Pydantic schemas for EcoPoints rewards, transaction history, and admin reward rules."""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ListingCondition, RewardType


def _clean_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class RewardRuleCreate(BaseModel):
    """Admin payload to create a configurable reward allocation rule."""

    rule_code: str = Field(..., min_length=3, max_length=80)
    name: str = Field(..., min_length=3, max_length=150)
    category_id: Optional[uuid.UUID] = None
    condition: Optional[ListingCondition] = None
    base_points: int = Field(default=50, ge=0, le=100000)
    points_per_kg: int = Field(default=20, ge=0, le=10000)
    min_weight_kg: Decimal = Field(default=Decimal("0.00"), ge=0)
    max_points_per_order: Optional[int] = Field(default=5000, ge=0, le=1000000)
    priority: int = Field(default=100, ge=1, le=10000)
    is_active: bool = True
    description: Optional[str] = Field(default=None, max_length=300)

    @field_validator("rule_code", mode="before")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        return value.strip().upper() if isinstance(value, str) else value

    @field_validator("name", "description", mode="before")
    @classmethod
    def trim_strings(cls, value: Optional[str]) -> Optional[str]:
        return _clean_text(value)


class RewardRuleUpdate(BaseModel):
    """Admin payload to update an existing reward allocation rule."""

    name: Optional[str] = Field(default=None, min_length=3, max_length=150)
    category_id: Optional[uuid.UUID] = None
    condition: Optional[ListingCondition] = None
    base_points: Optional[int] = Field(default=None, ge=0, le=100000)
    points_per_kg: Optional[int] = Field(default=None, ge=0, le=10000)
    min_weight_kg: Optional[Decimal] = Field(default=None, ge=0)
    max_points_per_order: Optional[int] = Field(default=None, ge=0, le=1000000)
    priority: Optional[int] = Field(default=None, ge=1, le=10000)
    is_active: Optional[bool] = None
    description: Optional[str] = Field(default=None, max_length=300)


class RewardRulePublic(BaseModel):
    """Serialized reward rule definition."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    rule_code: str
    name: str
    category_id: Optional[uuid.UUID] = None
    condition: Optional[ListingCondition] = None
    base_points: int
    points_per_kg: int
    min_weight_kg: Decimal
    max_points_per_order: Optional[int] = None
    priority: int
    is_active: bool
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RewardEntryPublic(BaseModel):
    """Single immutable reward ledger entry."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    order_id: Optional[uuid.UUID] = None
    rule_id: Optional[uuid.UUID] = None
    points: int
    reward_type: RewardType
    description: str
    created_at: datetime


class RewardSummaryResponse(BaseModel):
    """Authenticated user's total reward balance, breakdown, and active platform rules."""

    user_id: uuid.UUID
    total_points: int
    total_earned: int
    total_redeemed: int
    transactions_rewarded: int
    active_rules: List[RewardRulePublic] = Field(default_factory=list)
    recent_history: List[RewardEntryPublic] = Field(default_factory=list)


class RewardHistoryResponse(BaseModel):
    """Paginated reward transaction history."""

    total_points: int
    items: List[RewardEntryPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
