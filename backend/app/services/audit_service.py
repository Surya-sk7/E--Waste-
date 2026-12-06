"""Audit logging service for recording and querying administrative actions."""

import math
from typing import Any, Dict, List, Optional, Tuple
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.admin import AuditLogPublic


def mask_email(email: Optional[str]) -> str:
    """Mask email local-part to protect user privacy in admin lists and audit logs."""
    if not email or "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    prefix = local[:2] if len(local) >= 2 else local[:1]
    return f"{prefix}***@{domain}"


def record_admin_action(
    db: Session,
    *,
    admin_user: User,
    action: str,
    entity_type: str,
    entity_id: object,
    summary: str,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
) -> AuditLog:
    """Stage an AuditLog entry inside the active transaction."""
    entry = AuditLog(
        admin_id=admin_user.id,
        admin_email=admin_user.email,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        summary=summary[:300],
        details=details,
        ip_address=ip_address,
    )
    db.add(entry)
    return entry


def list_audit_logs(
    db: Session,
    *,
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    admin_id: Optional[uuid.UUID] = None,
    page: int = 1,
    page_size: int = 25,
) -> Tuple[List[AuditLogPublic], int, int]:
    """Return paginated administrative audit logs ordered newest first."""
    base_query = select(AuditLog)
    count_query = select(func.count()).select_from(AuditLog)

    if action and action.strip():
        act = action.strip().upper()
        base_query = base_query.where(AuditLog.action == act)
        count_query = count_query.where(AuditLog.action == act)
    if entity_type and entity_type.strip():
        etype = entity_type.strip().lower()
        base_query = base_query.where(AuditLog.entity_type == etype)
        count_query = count_query.where(AuditLog.entity_type == etype)
    if admin_id is not None:
        base_query = base_query.where(AuditLog.admin_id == admin_id)
        count_query = count_query.where(AuditLog.admin_id == admin_id)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.order_by(AuditLog.created_at.desc()).offset(offset).limit(page_size)
    ).all()

    items = [
        AuditLogPublic(
            id=row.id,
            admin_id=row.admin_id,
            admin_email_masked=mask_email(row.admin_email) if row.admin_email else None,
            action=row.action,
            entity_type=row.entity_type,
            entity_id=row.entity_id,
            summary=row.summary,
            details=row.details,
            ip_address=row.ip_address,
            created_at=row.created_at,
        )
        for row in rows
    ]
    return items, total, total_pages
