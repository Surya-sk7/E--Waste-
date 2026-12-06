"""Complete Admin Management API covering dashboard KPIs, moderation, monitoring, and audit logs."""

from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependencies.auth import require_admin
from app.database.session import get_db
from app.models.enums import (
    AccountStatus,
    ComplaintPriority,
    ComplaintStatus,
    ListingStatus,
    OrderStatus,
    PickupStatus,
    RewardType,
    UserRole,
)
from app.models.reward import Reward
from app.models.user import User
from app.schemas.admin import (
    AdminAnalyticsResponse,
    AdminComplaintStatusUpdateRequest,
    AdminDashboardResponse,
    AdminListingListResponse,
    AdminListingModerationRequest,
    AdminListingSummary,
    AdminOrderListResponse,
    AdminPickupListResponse,
    AdminUserListResponse,
    AdminUserSummary,
    AuditLogListResponse,
    ComplaintListResponse,
    ComplaintPublic,
)
from app.schemas.auth import AccountStatusUpdateRequest
from app.schemas.certificate import CertificateListResponse
from app.schemas.reward import RewardEntryPublic, RewardHistoryResponse
from app.services import admin_service, audit_service, certificate_service

router = APIRouter(
    prefix="/admin",
    tags=["Admin Management"],
    dependencies=[Depends(require_admin)],
)


def _client_ip(request: Request) -> Optional[str]:
    return request.client.host if (request.client and request.client.host) else None


@router.get(
    "/dashboard",
    response_model=AdminDashboardResponse,
    status_code=status.HTTP_200_OK,
    summary="Get admin dashboard overview KPIs",
    description=(
        "Return platform-wide totals for users, businesses, verified recyclers, collectors, "
        "active listings, completed orders, pending offers/pickups/verifications, reward points, "
        "category breakdowns, and transaction statistics."
    ),
)
def get_dashboard(db: Session = Depends(get_db)) -> AdminDashboardResponse:
    return admin_service.get_dashboard_summary(db)


@router.get(
    "/users",
    response_model=AdminUserListResponse,
    status_code=status.HTTP_200_OK,
    summary="List platform users (Admin)",
    description="Paginated user management table omitting sensitive fields like passwords or street addresses.",
)
def list_users(
    search: Optional[str] = Query(default=None, max_length=120),
    role: Optional[UserRole] = Query(default=None),
    account_status: Optional[AccountStatus] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AdminUserListResponse:
    items, total, total_pages = admin_service.list_admin_users(
        db,
        search=search,
        role=role,
        account_status=account_status,
        page=page,
        page_size=page_size,
    )
    return AdminUserListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/users/{user_id}/status",
    response_model=AdminUserSummary,
    status_code=status.HTTP_200_OK,
    summary="Update user account status (Admin)",
    description="Activate, pend, or suspend a user account while recording an audit log entry.",
)
def update_user_status(
    user_id: uuid.UUID,
    payload: AccountStatusUpdateRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminUserSummary:
    return admin_service.update_user_status_by_admin(
        db,
        target_user_id=user_id,
        payload=payload,
        admin_user=admin_user,
        ip_address=_client_ip(request),
    )


@router.get(
    "/listings",
    response_model=AdminListingListResponse,
    status_code=status.HTTP_200_OK,
    summary="List e-waste listings for moderation (Admin)",
    description="Paginated overview of all listings across statuses for compliance review.",
)
def list_listings(
    search: Optional[str] = Query(default=None, max_length=120),
    listing_status: Optional[ListingStatus] = Query(default=None, alias="status"),
    category_id: Optional[uuid.UUID] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AdminListingListResponse:
    items, total, total_pages = admin_service.list_admin_listings(
        db,
        search=search,
        listing_status=listing_status,
        category_id=category_id,
        page=page,
        page_size=page_size,
    )
    return AdminListingListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/listings/{listing_id}/moderate",
    response_model=AdminListingSummary,
    status_code=status.HTTP_200_OK,
    summary="Moderate an e-waste listing (Admin)",
    description=(
        "Approve, reject, return to draft, or cancel a listing with validation, "
        "seller notification, and immutable audit logging."
    ),
)
def moderate_listing(
    listing_id: uuid.UUID,
    payload: AdminListingModerationRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminListingSummary:
    return admin_service.moderate_listing(
        db,
        listing_id=listing_id,
        payload=payload,
        admin_user=admin_user,
        ip_address=_client_ip(request),
    )


@router.get(
    "/orders",
    response_model=AdminOrderListResponse,
    status_code=status.HTTP_200_OK,
    summary="Monitor marketplace orders (Admin)",
    description="Paginated order monitoring across sellers and buyers.",
)
def list_orders(
    order_status: Optional[OrderStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AdminOrderListResponse:
    items, total, total_pages = admin_service.list_admin_orders(
        db,
        order_status=order_status,
        page=page,
        page_size=page_size,
    )
    return AdminOrderListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/pickups",
    response_model=AdminPickupListResponse,
    status_code=status.HTTP_200_OK,
    summary="Monitor logistics pickups (Admin)",
    description="Paginated pickup monitoring across assigned collectors and order statuses.",
)
def list_pickups(
    pickup_status: Optional[PickupStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AdminPickupListResponse:
    items, total, total_pages = admin_service.list_admin_pickups(
        db,
        pickup_status=pickup_status,
        page=page,
        page_size=page_size,
    )
    return AdminPickupListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/analytics",
    response_model=AdminAnalyticsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get platform analytics and trends (Admin)",
    description="Detailed category, transaction, role, listing, pickup, and monthly activity analytics.",
)
def get_analytics(db: Session = Depends(get_db)) -> AdminAnalyticsResponse:
    return admin_service.get_platform_analytics(db)


@router.get(
    "/audit-logs",
    response_model=AuditLogListResponse,
    status_code=status.HTTP_200_OK,
    summary="View administrative audit logs (Admin)",
    description="Paginated trail of administrative actions filtered by action, entity type, or admin.",
)
def list_audit_logs(
    action: Optional[str] = Query(default=None, max_length=100),
    entity_type: Optional[str] = Query(default=None, max_length=60),
    admin_id: Optional[uuid.UUID] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AuditLogListResponse:
    items, total, total_pages = audit_service.list_audit_logs(
        db,
        action=action,
        entity_type=entity_type,
        admin_id=admin_id,
        page=page,
        page_size=page_size,
    )
    return AuditLogListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/complaints",
    response_model=ComplaintListResponse,
    status_code=status.HTTP_200_OK,
    summary="List platform complaints and disputes (Admin)",
    description="Paginated queue of user complaints filtered by status or priority.",
)
def list_complaints(
    complaint_status: Optional[ComplaintStatus] = Query(default=None, alias="status"),
    priority: Optional[ComplaintPriority] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> ComplaintListResponse:
    items, total, total_pages = admin_service.list_complaints(
        db,
        complaint_status=complaint_status,
        priority=priority,
        page=page,
        page_size=page_size,
    )
    return ComplaintListResponse(
        items=[ComplaintPublic.model_validate(c) for c in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.put(
    "/complaints/{complaint_id}/status",
    response_model=ComplaintPublic,
    status_code=status.HTTP_200_OK,
    summary="Update or resolve a complaint (Admin)",
    description="Update complaint review status with required resolution notes on close and audit logging.",
)
def update_complaint_status(
    complaint_id: uuid.UUID,
    payload: AdminComplaintStatusUpdateRequest,
    request: Request,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ComplaintPublic:
    complaint = admin_service.update_complaint_status(
        db,
        complaint_id=complaint_id,
        payload=payload,
        admin_user=admin_user,
        ip_address=_client_ip(request),
    )
    return ComplaintPublic.model_validate(complaint)


@router.get(
    "/rewards",
    response_model=RewardHistoryResponse,
    status_code=status.HTTP_200_OK,
    summary="Monitor platform reward ledger (Admin)",
    description="Paginated reward transactions across all platform users alongside total points distributed.",
)
def monitor_rewards(
    reward_type: Optional[RewardType] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> RewardHistoryResponse:
    import math

    base_query = select(Reward)
    count_query = select(func.count()).select_from(Reward)
    if reward_type is not None:
        base_query = base_query.where(Reward.reward_type == reward_type)
        count_query = count_query.where(Reward.reward_type == reward_type)

    total_distributed = int(
        db.scalar(
            select(func.coalesce(func.sum(Reward.points), 0)).where(
                Reward.reward_type != RewardType.REDEEMED
            )
        )
        or 0
    )
    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.order_by(Reward.created_at.desc()).offset(offset).limit(page_size)
    ).all()
    return RewardHistoryResponse(
        total_points=total_distributed,
        items=[RewardEntryPublic.model_validate(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/certificates",
    response_model=CertificateListResponse,
    status_code=status.HTTP_200_OK,
    summary="Monitor issued recycling certificates (Admin)",
    description="Paginated listing of all platform-issued recycling acknowledgement certificates.",
)
def monitor_certificates(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CertificateListResponse:
    items, total, total_pages = certificate_service.list_certificates(
        db,
        actor=admin_user,
        page=page,
        page_size=page_size,
    )
    return CertificateListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
