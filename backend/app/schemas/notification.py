"""Pydantic schemas for in-app and SendGrid-backed notifications."""

from datetime import datetime
from typing import List, Optional
import uuid

from pydantic import BaseModel, ConfigDict


class NotificationPublic(BaseModel):
    """In-app notification entry."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    notification_type: str
    reference_id: Optional[uuid.UUID] = None
    title: str
    message: str
    read_status: bool
    read_at: Optional[datetime] = None
    email_sent: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    """Paginated notifications list with unread count."""

    unread_count: int
    items: List[NotificationPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
