"""Recycler onboarding, profile/location management, verification, and search endpoints."""

from decimal import Decimal
from typing import Optional, Union
import uuid

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import (
    get_optional_current_active_user,
    require_recycler,
)
from app.database.session import get_db
from app.models.enums import OrderStatus
from app.models.user import User
from app.schemas.recycler import (
    RecyclerConfidentialDetail,
    RecyclerListResponse,
    RecyclerProcessingActivityResponse,
    RecyclerProfileUpdate,
    RecyclerPublic,
    RecyclerRegisterRequest,
    RecyclerRegisterResponse,
)
from app.services import recycler_service

router = APIRouter(prefix="/recyclers", tags=["Recyclers"])


@router.post(
    "/register",
    response_model=RecyclerRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register recycler business and profile",
    description=(
        "Create a recycler business profile for an authenticated recycler user OR register "
        "a new recycler account together with business details in one request."
    ),
)
def register_recycler(
    payload: RecyclerRegisterRequest,
    current_user: Optional[User] = Depends(get_optional_current_active_user),
    db: Session = Depends(get_db),
) -> RecyclerRegisterResponse:
    profile, access_token = recycler_service.register_recycler(
        db,
        payload=payload,
        current_user=current_user,
    )
    return RecyclerRegisterResponse(
        recycler=recycler_service.serialize_recycler_confidential(profile),
        access_token=access_token,
        token_type="bearer" if access_token else None,
    )


@router.get(
    "/profile",
    response_model=RecyclerConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated recycler's own profile",
    description="Return the logged-in recycler's full profile including verification details.",
)
def get_my_profile(
    recycler_user: User = Depends(require_recycler),
    db: Session = Depends(get_db),
) -> RecyclerConfidentialDetail:
    profile = recycler_service.get_my_recycler_profile(db, current_user=recycler_user)
    stats = recycler_service._get_processing_stats_map(db, [recycler_user.id]).get(
        recycler_user.id
    )
    return recycler_service.serialize_recycler_confidential(profile, stats=stats)


@router.put(
    "/profile",
    response_model=RecyclerConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Update recycler business profile and locations",
    description="Allow an authenticated recycler to update service categories, pincodes, coordinates, and details.",
)
def update_profile(
    payload: RecyclerProfileUpdate,
    recycler_user: User = Depends(require_recycler),
    db: Session = Depends(get_db),
) -> RecyclerConfidentialDetail:
    profile = recycler_service.update_recycler_profile(
        db,
        current_user=recycler_user,
        payload=payload,
    )
    stats = recycler_service._get_processing_stats_map(db, [recycler_user.id]).get(
        recycler_user.id
    )
    return recycler_service.serialize_recycler_confidential(profile, stats=stats)


@router.get(
    "/processing-activities",
    response_model=RecyclerProcessingActivityResponse,
    status_code=status.HTTP_200_OK,
    summary="Track recycler processing activities",
    description="View aggregate recycling volume and paginated order processing status breakdown.",
)
def get_processing_activities(
    order_status: Optional[OrderStatus] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    recycler_user: User = Depends(require_recycler),
    db: Session = Depends(get_db),
) -> RecyclerProcessingActivityResponse:
    profile, stats, items, total, total_pages = (
        recycler_service.get_recycler_processing_activities(
            db,
            current_user=recycler_user,
            order_status=order_status,
            page=page,
            page_size=page_size,
        )
    )
    return RecyclerProcessingActivityResponse(
        recycler_id=profile.id,
        business_name=profile.business_name,
        verification_status=profile.verification_status,
        stats=stats,
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post(
    "/verification",
    response_model=RecyclerConfidentialDetail,
    status_code=status.HTTP_200_OK,
    summary="Upload registration document & request verification",
    description=(
        "Validate PDF/JPEG/PNG/WebP registration evidence, store it in protected private "
        "storage, and submit the recycler profile for administrator verification."
    ),
)
async def submit_verification(
    file: UploadFile = File(...),
    certification_authority: Optional[str] = Form(default=None),
    notes: Optional[str] = Form(default=None),
    recycler_user: User = Depends(require_recycler),
    db: Session = Depends(get_db),
) -> RecyclerConfidentialDetail:
    profile = await recycler_service.submit_verification_request(
        db,
        current_user=recycler_user,
        document_file=file,
        certification_authority=certification_authority,
        notes=notes,
    )
    return recycler_service.serialize_recycler_confidential(profile)


@router.get(
    "",
    response_model=RecyclerListResponse,
    status_code=status.HTTP_200_OK,
    summary="Search and filter authorized recyclers",
    description=(
        "Discover recyclers by city, pincode, service category, verification status, "
        "minimum rating, or proximity coordinates while protecting confidential registration info."
    ),
)
def search_recyclers(
    search: Optional[str] = Query(default=None, min_length=1, max_length=120),
    city: Optional[str] = Query(default=None, max_length=100),
    state: Optional[str] = Query(default=None, max_length=100),
    pincode: Optional[str] = Query(default=None, max_length=20),
    category: Optional[str] = Query(default=None, max_length=120),
    verified_only: bool = Query(default=False),
    min_rating: Optional[Decimal] = Query(default=None, ge=0, le=5),
    latitude: Optional[float] = Query(default=None, ge=-90, le=90),
    longitude: Optional[float] = Query(default=None, ge=-180, le=180),
    radius_km: Optional[float] = Query(default=None, gt=0, le=5000),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    db: Session = Depends(get_db),
) -> RecyclerListResponse:
    items, total, total_pages = recycler_service.search_recyclers(
        db,
        search=search,
        city=city,
        state=state,
        pincode=pincode,
        category=category,
        verified_only=verified_only,
        min_rating=min_rating,
        latitude=latitude,
        longitude=longitude,
        radius_km=radius_km,
        page=page,
        page_size=page_size,
    )
    return RecyclerListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get(
    "/{recycler_id}",
    response_model=Union[RecyclerConfidentialDetail, RecyclerPublic],
    status_code=status.HTTP_200_OK,
    summary="Get recycler profile details",
    description=(
        "Return public recycler profile, verified status, and processing stats; "
        "confidential registration numbers and document URLs are returned only to owner or Admin."
    ),
)
def get_recycler_detail(
    recycler_id: uuid.UUID,
    viewer: Optional[User] = Depends(get_optional_current_active_user),
    db: Session = Depends(get_db),
) -> Union[RecyclerConfidentialDetail, RecyclerPublic]:
    return recycler_service.get_recycler_detail(
        db,
        recycler_id=recycler_id,
        viewer=viewer,
    )
