"""In-app and SendGrid email notification service."""

from datetime import datetime, timezone
import math
from typing import List, Optional, Tuple
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.enums import UserRole
from app.models.notification import Notification
from app.models.user import User
from app.services import email_service


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def notify_user(
    db: Session,
    *,
    user_id: uuid.UUID,
    notification_type: str,
    title: str,
    message: str,
    reference_id: Optional[uuid.UUID] = None,
    send_email_alert: bool = True,
) -> Notification:
    """
    Create an in-app Notification row and optionally dispatch a SendGrid email.
    Does not commit on its own so callers inside atomic transactions control commit boundaries.
    """
    email_sent = False
    if send_email_alert:
        recipient = db.scalar(select(User).where(User.id == user_id))
        if recipient is not None and recipient.email:
            email_sent = email_service.send_notification_email(
                recipient_email=recipient.email,
                recipient_name=recipient.full_name,
                title=title,
                message=message,
            )

    notification = Notification(
        user_id=user_id,
        notification_type=notification_type,
        reference_id=reference_id,
        title=title,
        message=message,
        read_status=False,
        email_sent=email_sent,
    )
    db.add(notification)
    return notification


def list_user_notifications(
    db: Session,
    *,
    user_id: uuid.UUID,
    unread_only: bool = False,
    notification_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[Notification], int, int, int]:
    """Return user notifications, total count, unread count, and total pages."""
    unread_count = int(
        db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.user_id == user_id, Notification.read_status.is_(False))
        )
        or 0
    )

    base_query = select(Notification).where(Notification.user_id == user_id)
    count_query = (
        select(func.count())
        .select_from(Notification)
        .where(Notification.user_id == user_id)
    )

    if unread_only:
        base_query = base_query.where(Notification.read_status.is_(False))
        count_query = count_query.where(Notification.read_status.is_(False))
    if notification_type and notification_type.strip():
        ntype = notification_type.strip()
        base_query = base_query.where(Notification.notification_type == ntype)
        count_query = count_query.where(Notification.notification_type == ntype)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    items = list(
        db.scalars(
            base_query.order_by(Notification.created_at.desc())
            .offset(offset)
            .limit(page_size)
        ).all()
    )
    return items, total, unread_count, total_pages


def mark_notification_read(
    db: Session,
    *,
    notification_id: uuid.UUID,
    current_user: User,
) -> Notification:
    """Mark a notification as read after verifying ownership."""
    notification = db.scalar(select(Notification).where(Notification.id == notification_id))
    if notification is None:
        raise NotFoundException("Notification not found.")

    if notification.user_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise ForbiddenException("You do not have permission to update this notification.")

    if not notification.read_status:
        notification.read_status = True
        notification.read_at = _utc_now()
        db.commit()
        db.refresh(notification)

    return notification
