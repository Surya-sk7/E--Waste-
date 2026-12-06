"""Administrator endpoints for managing configurable reward allocation rules."""

from typing import List
import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_admin
from app.database.session import get_db
from app.models.user import User
from app.schemas.reward import RewardRuleCreate, RewardRulePublic, RewardRuleUpdate
from app.services import reward_service

router = APIRouter(prefix="/admin/reward-rules", tags=["Admin Reward Rules"])


@router.get(
    "",
    response_model=List[RewardRulePublic],
    status_code=status.HTTP_200_OK,
    summary="List reward allocation rules (Admin only)",
    description="Return all configurable EcoPoints rules ordered by priority.",
)
def list_reward_rules(
    _admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> List[RewardRulePublic]:
    rules = reward_service.list_reward_rules(db)
    return [RewardRulePublic.model_validate(r) for r in rules]


@router.post(
    "",
    response_model=RewardRulePublic,
    status_code=status.HTTP_201_CREATED,
    summary="Create a configurable reward rule (Admin only)",
    description="Define a category/condition-specific or platform-wide EcoPoints calculation rule.",
)
def create_reward_rule(
    payload: RewardRuleCreate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> RewardRulePublic:
    rule = reward_service.create_reward_rule(db, payload=payload, admin_user=admin_user)
    return RewardRulePublic.model_validate(rule)


@router.put(
    "/{rule_id}",
    response_model=RewardRulePublic,
    status_code=status.HTTP_200_OK,
    summary="Update a configurable reward rule (Admin only)",
    description="Adjust point multipliers, caps, priority, or active status for a reward rule.",
)
def update_reward_rule(
    rule_id: uuid.UUID,
    payload: RewardRuleUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> RewardRulePublic:
    rule = reward_service.update_reward_rule(
        db,
        rule_id=rule_id,
        payload=payload,
        admin_user=admin_user,
    )
    return RewardRulePublic.model_validate(rule)
