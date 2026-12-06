"""Trusted backend reward calculation, duplicate-prevention, and admin rule management."""

from decimal import Decimal, ROUND_HALF_UP
import math
from typing import List, Optional, Tuple
import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictException, NotFoundException
from app.models.category import EWasteCategory
from app.models.enums import OrderStatus, RewardType
from app.models.listing import EWasteListing
from app.models.order import Order
from app.models.reward import Reward
from app.models.reward_rule import RewardRule
from app.models.user import User
from app.schemas.reward import RewardRuleCreate, RewardRuleUpdate
from app.services import audit_service, notification_service

_DEFAULT_RULE_CODE = "DEFAULT_COMPLETED_ORDER"


def ensure_default_reward_rule(db: Session) -> List[RewardRule]:
    """Ensure a baseline active reward rule exists when no admin rule overrides it."""
    existing = db.scalar(select(RewardRule).where(RewardRule.rule_code == _DEFAULT_RULE_CODE))
    if existing is None:
        has_any = db.scalar(select(RewardRule.id).limit(1))
        if has_any is None:
            db.add(
                RewardRule(
                    rule_code=_DEFAULT_RULE_CODE,
                    name="Default Completed E-Waste Recycling Reward",
                    base_points=50,
                    points_per_kg=20,
                    min_weight_kg=Decimal("0.00"),
                    max_points_per_order=5000,
                    priority=1000,
                    is_active=True,
                    description="Awards 50 base EcoPoints plus 20 points per kg on completed transactions.",
                )
            )
            db.flush()

    return list(
        db.scalars(
            select(RewardRule)
            .where(RewardRule.is_active.is_(True))
            .order_by(RewardRule.priority.asc(), RewardRule.created_at.asc())
        ).all()
    )


def select_matching_reward_rule(
    db: Session,
    *,
    listing: Optional[EWasteListing],
) -> Optional[RewardRule]:
    """Pick the highest-priority active rule matching the completed listing's category, condition, and weight."""
    active_rules = ensure_default_reward_rule(db)
    total_weight = Decimal("0.00")
    if listing is not None and listing.weight is not None:
        total_weight = Decimal(listing.weight) * Decimal(listing.quantity or 1)

    for rule in active_rules:
        if rule.category_id is not None and (listing is None or rule.category_id != listing.category_id):
            continue
        if rule.condition is not None and (listing is None or rule.condition != listing.condition):
            continue
        if total_weight < Decimal(rule.min_weight_kg):
            continue
        return rule
    return None


def calculate_order_points(rule: RewardRule, *, listing: Optional[EWasteListing]) -> int:
    """Compute EcoPoints deterministically from the configured RewardRule."""
    total_weight = Decimal("0.00")
    if listing is not None and listing.weight is not None:
        total_weight = Decimal(listing.weight) * Decimal(listing.quantity or 1)

    weight_bonus = int(
        (total_weight * Decimal(rule.points_per_kg)).quantize(
            Decimal("1"), rounding=ROUND_HALF_UP
        )
    )
    points = rule.base_points + weight_bonus
    if rule.max_points_per_order is not None:
        points = min(points, rule.max_points_per_order)
    return max(0, points)


def award_points_for_completed_order(db: Session, *, order: Order) -> Optional[Reward]:
    """
    Award EcoPoints for a completed order idempotently inside the caller's transaction.
    Prevents duplicate allocation for the same (user_id, order_id, reward_type).
    """
    if order.order_status != OrderStatus.COMPLETED:
        return None

    existing = db.scalar(
        select(Reward).where(
            Reward.user_id == order.seller_id,
            Reward.order_id == order.id,
            Reward.reward_type == RewardType.EARNED,
        )
    )
    if existing is not None:
        return None

    listing = order.listing or db.scalar(
        select(EWasteListing)
        .options(selectinload(EWasteListing.category))
        .where(EWasteListing.id == order.listing_id)
    )
    rule = select_matching_reward_rule(db, listing=listing)
    if rule is None:
        return None

    points = calculate_order_points(rule, listing=listing)
    if points <= 0:
        return None

    item_label = listing.product_name if listing is not None else f"order {order.id}"
    reward = Reward(
        user_id=order.seller_id,
        order_id=order.id,
        rule_id=rule.id,
        points=points,
        reward_type=RewardType.EARNED,
        description=f"Earned {points} EcoPoints for completed recycling of '{item_label}' ({rule.rule_code}).",
    )
    db.add(reward)
    db.flush()

    notification_service.notify_user(
        db,
        user_id=order.seller_id,
        notification_type="reward",
        reference_id=reward.id,
        title="EcoPoints Reward Credited",
        message=f"You earned {points} EcoPoints for completing recycling order for '{item_label}'.",
    )
    return reward


def _compute_balance_totals(db: Session, user_id: uuid.UUID) -> Tuple[int, int, int, int]:
    entries = list(db.scalars(select(Reward).where(Reward.user_id == user_id)).all())
    earned = sum(e.points for e in entries if e.reward_type != RewardType.REDEEMED)
    redeemed = sum(abs(e.points) for e in entries if e.reward_type == RewardType.REDEEMED)
    total_points = max(0, earned - redeemed)
    rewarded_orders = len({e.order_id for e in entries if e.order_id is not None})
    return total_points, earned, redeemed, rewarded_orders


def get_reward_summary(
    db: Session,
    *,
    user_id: uuid.UUID,
) -> Tuple[int, int, int, int, List[RewardRule], List[Reward]]:
    active_rules = ensure_default_reward_rule(db)
    total_points, earned, redeemed, rewarded_orders = _compute_balance_totals(db, user_id)
    recent_history = list(
        db.scalars(
            select(Reward)
            .where(Reward.user_id == user_id)
            .order_by(Reward.created_at.desc())
            .limit(10)
        ).all()
    )
    return total_points, earned, redeemed, rewarded_orders, active_rules, recent_history


def list_reward_history(
    db: Session,
    *,
    user_id: uuid.UUID,
    reward_type: Optional[RewardType] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[int, List[Reward], int, int]:
    total_points, _earned, _redeemed, _cnt = _compute_balance_totals(db, user_id)

    base_query = select(Reward).where(Reward.user_id == user_id)
    count_query = select(func.count()).select_from(Reward).where(Reward.user_id == user_id)
    if reward_type is not None:
        base_query = base_query.where(Reward.reward_type == reward_type)
        count_query = count_query.where(Reward.reward_type == reward_type)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            base_query.order_by(Reward.created_at.desc()).offset(offset).limit(page_size)
        ).all()
    )
    return total_points, items, total, total_pages


def list_reward_rules(db: Session) -> List[RewardRule]:
    ensure_default_reward_rule(db)
    return list(
        db.scalars(
            select(RewardRule).order_by(RewardRule.priority.asc(), RewardRule.created_at.asc())
        ).all()
    )


def create_reward_rule(
    db: Session,
    *,
    payload: RewardRuleCreate,
    admin_user: Optional[User] = None,
) -> RewardRule:
    if db.scalar(select(RewardRule.id).where(RewardRule.rule_code == payload.rule_code)):
        raise ConflictException(f"Reward rule '{payload.rule_code}' already exists.")

    if payload.category_id is not None:
        if db.scalar(select(EWasteCategory.id).where(EWasteCategory.id == payload.category_id)) is None:
            raise NotFoundException("Referenced e-waste category not found.")

    rule = RewardRule(**payload.model_dump())
    try:
        db.add(rule)
        db.flush()
        if admin_user is not None:
            audit_service.record_admin_action(
                db,
                admin_user=admin_user,
                action="REWARD_RULE_CREATED",
                entity_type="reward_rule",
                entity_id=rule.id,
                summary=f"Created reward rule '{rule.rule_code}'.",
                details={"base_points": rule.base_points, "points_per_kg": rule.points_per_kg},
            )
        db.commit()
        db.refresh(rule)
        return rule
    except IntegrityError as exc:
        db.rollback()
        raise ConflictException(f"Reward rule '{payload.rule_code}' already exists.") from exc


def update_reward_rule(
    db: Session,
    *,
    rule_id: uuid.UUID,
    payload: RewardRuleUpdate,
    admin_user: Optional[User] = None,
) -> RewardRule:
    rule = db.scalar(select(RewardRule).where(RewardRule.id == rule_id))
    if rule is None:
        raise NotFoundException("Reward rule not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "category_id" in update_data and update_data["category_id"] is not None:
        if db.scalar(select(EWasteCategory.id).where(EWasteCategory.id == update_data["category_id"])) is None:
            raise NotFoundException("Referenced e-waste category not found.")

    for field, value in update_data.items():
        setattr(rule, field, value)

    if admin_user is not None:
        audit_service.record_admin_action(
            db,
            admin_user=admin_user,
            action="REWARD_RULE_UPDATED",
            entity_type="reward_rule",
            entity_id=rule.id,
            summary=f"Updated reward rule '{rule.rule_code}'.",
            details={"updated_fields": sorted(update_data.keys())},
        )
    db.commit()
    db.refresh(rule)
    return rule
