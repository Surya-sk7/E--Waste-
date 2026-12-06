"""Service layer for collection partner registration, profile management, and verification."""

from datetime import datetime, timezone
from typing import List, Optional, Tuple
import uuid

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
)
from app.core.security import create_access_token, hash_password
from app.models.collector_profile import CollectorProfile
from app.models.enums import AccountStatus, CollectorVerificationStatus, UserRole
from app.models.user import User
from app.schemas.collector import (
    CollectorConfidentialDetail,
    CollectorProfileUpdate,
    CollectorPublic,
    CollectorRegisterRequest,
)
from app.services import audit_service, notification_service
from app.services.storage_service import get_storage_service


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def serialize_collector_public(profile: CollectorProfile) -> CollectorPublic:
    user = profile.user
    return CollectorPublic(
        id=profile.id,
        user_id=profile.user_id,
        full_name=user.full_name,
        vehicle_type=profile.vehicle_type,
        service_city=profile.service_city,
        service_pincodes=list(profile.service_pincodes or []),
        is_available=profile.is_available,
        verification_status=profile.verification_status,
        is_verified=profile.verification_status == CollectorVerificationStatus.VERIFIED,
        completed_pickups_count=profile.completed_pickups_count,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def serialize_collector_confidential(profile: CollectorProfile) -> CollectorConfidentialDetail:
    user = profile.user
    return CollectorConfidentialDetail(
        id=profile.id,
        user_id=profile.user_id,
        full_name=user.full_name,
        vehicle_type=profile.vehicle_type,
        service_city=profile.service_city,
        service_pincodes=list(profile.service_pincodes or []),
        is_available=profile.is_available,
        verification_status=profile.verification_status,
        is_verified=profile.verification_status == CollectorVerificationStatus.VERIFIED,
        completed_pickups_count=profile.completed_pickups_count,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        email=user.email,
        phone_number=user.phone_number,
        vehicle_number=profile.vehicle_number,
        license_number=profile.license_number,
        id_document_url=profile.id_document_url,
        verification_submitted_at=profile.verification_submitted_at,
        verified_at=profile.verified_at,
        verified_by_admin_id=profile.verified_by_admin_id,
        verification_notes=profile.verification_notes,
    )


def register_collector(
    db: Session,
    *,
    payload: CollectorRegisterRequest,
    current_user: Optional[User] = None,
) -> Tuple[CollectorProfile, Optional[str]]:
    """Register a new collector user + profile or create profile for an existing collector."""
    issued_token: Optional[str] = None

    if current_user is not None:
        if current_user.role != UserRole.COLLECTOR:
            raise ForbiddenException("Only collector accounts can create a collector profile.")
        if db.scalar(select(CollectorProfile.id).where(CollectorProfile.user_id == current_user.id)):
            raise ConflictException("A collector profile already exists for this account.")
        collector_user = current_user
    else:
        if not payload.full_name or not payload.email or not payload.password:
            raise BadRequestException(
                "Unauthenticated collector registration requires 'full_name', 'email', and 'password'."
            )
        if db.scalar(select(User.id).where(User.email == payload.email)) is not None:
            raise ConflictException("An account with this email address already exists.")
        if payload.phone_number:
            if db.scalar(select(User.id).where(User.phone_number == payload.phone_number)) is not None:
                raise ConflictException("An account with this phone number already exists.")

        collector_user = User(
            full_name=payload.full_name,
            email=payload.email,
            phone_number=payload.phone_number,
            hashed_password=hash_password(payload.password),
            role=UserRole.COLLECTOR,
            city=payload.service_city,
            account_status=AccountStatus.ACTIVE,
            email_verified=False,
            token_version=1,
        )
        db.add(collector_user)
        db.flush()
        issued_token, _jti, _exp = create_access_token(
            subject=collector_user.id,
            role=collector_user.role,
            token_version=collector_user.token_version,
        )

    profile = CollectorProfile(
        user_id=collector_user.id,
        vehicle_type=payload.vehicle_type,
        vehicle_number=payload.vehicle_number,
        license_number=payload.license_number,
        service_city=payload.service_city,
        service_pincodes=payload.service_pincodes,
        is_available=payload.is_available,
        verification_status=CollectorVerificationStatus.NOT_SUBMITTED,
        completed_pickups_count=0,
    )
    db.add(profile)
    db.commit()
    return _get_profile_with_user(db, profile.id), issued_token


def _get_profile_with_user(db: Session, profile_id: uuid.UUID) -> CollectorProfile:
    profile = db.scalar(
        select(CollectorProfile)
        .options(selectinload(CollectorProfile.user))
        .where(CollectorProfile.id == profile_id)
    )
    if profile is None:
        raise NotFoundException("Collector profile not found.")
    return profile


def get_my_collector_profile(db: Session, *, current_user: User) -> CollectorProfile:
    if current_user.role != UserRole.COLLECTOR:
        raise ForbiddenException("Only collector accounts have a collector profile.")
    profile = db.scalar(
        select(CollectorProfile)
        .options(selectinload(CollectorProfile.user))
        .where(CollectorProfile.user_id == current_user.id)
    )
    if profile is None:
        raise NotFoundException("Collector profile has not been created yet.")
    return profile


def update_collector_profile(
    db: Session,
    *,
    current_user: User,
    payload: CollectorProfileUpdate,
) -> CollectorProfile:
    profile = get_my_collector_profile(db, current_user=current_user)
    update_data = payload.model_dump(exclude_unset=True)

    if (
        "license_number" in update_data
        and update_data["license_number"] != profile.license_number
        and profile.verification_status == CollectorVerificationStatus.VERIFIED
    ):
        profile.verification_status = CollectorVerificationStatus.NOT_SUBMITTED
        profile.verified_at = None
        profile.verified_by_admin_id = None

    for field, value in update_data.items():
        setattr(profile, field, value)

    db.commit()
    return _get_profile_with_user(db, profile.id)


async def submit_collector_verification(
    db: Session,
    *,
    current_user: User,
    document_file: UploadFile,
    license_number: Optional[str] = None,
    notes: Optional[str] = None,
) -> CollectorProfile:
    profile = get_my_collector_profile(db, current_user=current_user)
    storage = get_storage_service()
    doc_ref = await storage.save_collector_document(profile.id, document_file)

    profile.id_document_url = doc_ref
    if license_number is not None:
        profile.license_number = license_number.strip() or None
    if notes is not None:
        profile.verification_notes = notes.strip() or None

    profile.verification_status = CollectorVerificationStatus.UNDER_REVIEW
    profile.verification_submitted_at = _utc_now()
    profile.verified_at = None
    profile.verified_by_admin_id = None

    db.commit()
    return _get_profile_with_user(db, profile.id)


def admin_approve_collector(
    db: Session,
    *,
    collector_id: uuid.UUID,
    admin_user: User,
    notes: Optional[str] = None,
) -> CollectorProfile:
    if admin_user.role != UserRole.ADMIN:
        raise ForbiddenException("Only platform administrators can verify collectors.")

    profile = _get_profile_with_user(db, collector_id)
    if not profile.id_document_url:
        raise BadRequestException(
            "Cannot approve collector without an uploaded identity/license verification document."
        )

    profile.verification_status = CollectorVerificationStatus.VERIFIED
    profile.verified_at = _utc_now()
    profile.verified_by_admin_id = admin_user.id
    if notes is not None:
        profile.verification_notes = notes.strip() or None

    notification_service.notify_user(
        db,
        user_id=profile.user_id,
        notification_type="verification",
        reference_id=profile.id,
        title="Collector Verification Approved",
        message="Your collection partner profile has been verified and is eligible for pickup assignments.",
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="COLLECTOR_VERIFIED",
        entity_type="collector_profile",
        entity_id=profile.id,
        summary=f"Approved verification for collector user {profile.user_id}.",
        details={"notes": profile.verification_notes},
    )
    db.commit()
    return _get_profile_with_user(db, profile.id)


def admin_reject_collector(
    db: Session,
    *,
    collector_id: uuid.UUID,
    admin_user: User,
    reason: str,
) -> CollectorProfile:
    if admin_user.role != UserRole.ADMIN:
        raise ForbiddenException("Only platform administrators can reject collectors.")

    profile = _get_profile_with_user(db, collector_id)
    profile.verification_status = CollectorVerificationStatus.REJECTED
    profile.verified_at = None
    profile.verified_by_admin_id = None
    profile.verification_notes = reason.strip()

    notification_service.notify_user(
        db,
        user_id=profile.user_id,
        notification_type="verification",
        reference_id=profile.id,
        title="Collector Verification Rejected",
        message=f"Your collector verification request was rejected: {profile.verification_notes}",
    )
    audit_service.record_admin_action(
        db,
        admin_user=admin_user,
        action="COLLECTOR_REJECTED",
        entity_type="collector_profile",
        entity_id=profile.id,
        summary=f"Rejected verification for collector user {profile.user_id}.",
        details={"reason": profile.verification_notes},
    )
    db.commit()
    return _get_profile_with_user(db, profile.id)


def list_collectors(
    db: Session,
    *,
    verification_status: Optional[CollectorVerificationStatus] = None,
    city: Optional[str] = None,
) -> List[CollectorProfile]:
    query = select(CollectorProfile).options(selectinload(CollectorProfile.user))
    if verification_status is not None:
        query = query.where(CollectorProfile.verification_status == verification_status)
    if city and city.strip():
        query = query.where(CollectorProfile.service_city.ilike(f"%{city.strip()}%"))
    return list(db.scalars(query.order_by(CollectorProfile.created_at.desc())).all())
