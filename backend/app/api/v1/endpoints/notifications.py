"""In-app notification feed and read-status endpoints."""

from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.notification import NotificationListResponse, NotificationPublic
from app.services import notification_service

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get(
    "",
    response_model=NotificationListResponse,
    status_code=status.HTTP_200_OK,
    summary="List authenticated user's notifications",
    description="Retrieve in-app notifications for offers, orders, pickups, verification, and rewards.",
)
def list_notifications(
    unread_only: bool = Query(default=False),
    notification_type: Optional[str] = Query(default=None, alias="type", max_length=50),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> NotificationListResponse:
    items, total, unread_count, total_pages = notification_service.list_user_notifications(
        db,
        user_id=current_user.id,
        unread_only=unread_only,
        notification_type=notification_type,
        page=page,
        page_size=page_size,
    )
    return NotificationListResponse(
        unread_count=unread_count,
        items=[NotificationPublic.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/{notification_id}/read",
    response_model=NotificationPublic,
    status_code=status.HTTP_200_OK,
    summary="Mark notification as read",
    description="Mark a specific notification owned by the caller as read.",
)
def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> NotificationPublic:
    notification = notification_service.mark_notification_read(
        db,
        notification_id=notification_id,
        current_user=current_user,
    )
    return NotificationPublic.model_validate(notification)
