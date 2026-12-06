"""User reward balance and immutable reward transaction history endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user
from app.database.session import get_db
from app.models.enums import RewardType
from app.models.user import User
from app.schemas.reward import (
    RewardEntryPublic,
    RewardHistoryResponse,
    RewardRulePublic,
    RewardSummaryResponse,
)
from app.services import reward_service

router = APIRouter(prefix="/rewards", tags=["Rewards"])


@router.get(
    "",
    response_model=RewardSummaryResponse,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated user's reward points summary",
    description=(
        "Display total EcoPoints balance, earned/redeemed totals, active configurable reward "
        "rules, and recent transactions. Balances are read-only and allocated solely by the backend."
    ),
)
def get_my_rewards(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> RewardSummaryResponse:
    total_points, earned, redeemed, rewarded_orders, rules, recent = (
        reward_service.get_reward_summary(db, user_id=current_user.id)
    )
    return RewardSummaryResponse(
        user_id=current_user.id,
        total_points=total_points,
        total_earned=earned,
        total_redeemed=redeemed,
        transactions_rewarded=rewarded_orders,
        active_rules=[RewardRulePublic.model_validate(r) for r in rules],
        recent_history=[RewardEntryPublic.model_validate(item) for item in recent],
    )


@router.get(
    "/history",
    response_model=RewardHistoryResponse,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated user's reward history",
    description="Return paginated EcoPoints transaction history for the logged-in user.",
)
def get_my_reward_history(
    reward_type: Optional[RewardType] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> RewardHistoryResponse:
    total_points, items, total, total_pages = reward_service.list_reward_history(
        db,
        user_id=current_user.id,
        reward_type=reward_type,
        page=page,
        page_size=page_size,
    )
    return RewardHistoryResponse(
        total_points=total_points,
        items=[RewardEntryPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
