"""Recycling acknowledgement certificate retrieval, PDF download, and public verification."""

import uuid

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies.auth import get_current_active_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.certificate import (
    CertificateListResponse,
    CertificatePublic,
    CertificateVerifyResponse,
)
from app.services import certificate_service

router = APIRouter(prefix="/certificates", tags=["Certificates"])


@router.get(
    "/verify/{certificate_number}",
    response_model=CertificateVerifyResponse,
    status_code=status.HTTP_200_OK,
    summary="Verify certificate authenticity by certificate number",
    description=(
        "Publicly verify whether a unique EcoExchange AI certificate number is authentic. "
        "Explicitly distinguishes platform acknowledgement certificates from government certificates."
    ),
)
def verify_certificate(
    certificate_number: str,
    db: Session = Depends(get_db),
) -> CertificateVerifyResponse:
    return certificate_service.verify_certificate_by_number(
        db,
        certificate_number=certificate_number,
    )


@router.get(
    "",
    response_model=CertificateListResponse,
    status_code=status.HTTP_200_OK,
    summary="List user's recycling certificates",
    description="Return recycling acknowledgement certificates issued for the caller's completed orders.",
)
def list_my_certificates(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> CertificateListResponse:
    items, total, total_pages = certificate_service.list_certificates(
        db,
        actor=current_user,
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


@router.get(
    "/{certificate_id}",
    response_model=CertificatePublic,
    status_code=status.HTTP_200_OK,
    summary="Get certificate details",
    description="Return certificate metadata, transaction reference, and item snapshot (Owner or Admin).",
)
def get_certificate_detail(
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> CertificatePublic:
    cert = certificate_service.get_certificate_for_viewer(
        db,
        certificate_id=certificate_id,
        actor=current_user,
    )
    return certificate_service.serialize_certificate(cert)


@router.get(
    "/{certificate_id}/download",
    status_code=status.HTTP_200_OK,
    summary="Download certificate as PDF",
    description="Generate and download a PDF copy of an eligible recycling acknowledgement certificate.",
    responses={
        200: {
            "content": {"application/pdf": {}},
            "description": "Downloadable PDF document.",
        }
    },
)
def download_certificate_pdf(
    certificate_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Response:
    filename, pdf_bytes = certificate_service.render_certificate_pdf(
        db,
        certificate_id=certificate_id,
        actor=current_user,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
