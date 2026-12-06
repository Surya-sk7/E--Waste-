"""Collector onboarding, profile management, and ID verification submission endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_optional_current_active_user, require_collector
from app.database.session import get_db
from app.models.user import User
from app.schemas.collector import (
    CollectorConfidentialDetail,
    CollectorProfileUpdate,
    CollectorRegisterRequest,
    CollectorRegisterResponse,
)
from app.services import collector_service

router = APIRouter(prefix="/collectors", tags=["Collectors"])


@router.post(
    "/register",
    response_model=CollectorRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register collection partner and profile",
    description=(
        "Register a new collector user account together with vehicle/service profile, "
        "or create a collector profile for an authenticated collector user."
    ),
)
def register_collector(
    payload: CollectorRegisterRequest,
    current_user: Optional[User] = Depends(get_optional_current_active_user),
    db: Session = Depends(get_db),
) -> CollectorRegisterResponse:
    profile, access_token = collector_service.register_collector(
        db,
        payload=payload,
        current_user=current_user,
    )
    return CollectorRegisterResponse(
        collector=collector_service.serialize_collector_confidential(profile),
        access_token=access_token,
        token_type="bearer" if access_token else None,
    )


@router.get(
    "/profile",
    response_model=CollectorConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated collector profile",
    description="Return the logged-in collection partner's profile and verification status.",
)
def get_my_profile(
    collector_user: User = Depends(require_collector),
    db: Session = Depends(get_db),
) -> CollectorConfidentialDetail:
    profile = collector_service.get_my_collector_profile(db, current_user=collector_user)
    return collector_service.serialize_collector_confidential(profile)


@router.put(
    "/profile",
    response_model=CollectorConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Update collector vehicle and service coverage",
    description="Update availability, vehicle details, or covered city/pincodes.",
)
def update_profile(
    payload: CollectorProfileUpdate,
    collector_user: User = Depends(require_collector),
    db: Session = Depends(get_db),
) -> CollectorConfidentialDetail:
    profile = collector_service.update_collector_profile(
        db,
        current_user=collector_user,
        payload=payload,
    )
    return collector_service.serialize_collector_confidential(profile)


@router.post(
    "/verification",
    response_model=CollectorConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Upload collector ID/license document for verification",
    description="Upload validated identity/license evidence to private storage for admin approval.",
)
async def submit_verification(
    file: UploadFile = File(...),
    license_number: Optional[str] = Form(default=None),
    notes: Optional[str] = Form(default=None),
    collector_user: User = Depends(require_collector),
    db: Session = Depends(get_db),
) -> CollectorConfidentialDetail:
    profile = await collector_service.submit_collector_verification(
        db,
        current_user=collector_user,
        document_file=file,
        license_number=license_number,
        notes=notes,
    )
    return collector_service.serialize_collector_confidential(profile)
