"""Certificate generation, PDF rendering, and public verification service."""

from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
import math
from typing import Any, Dict, List, Optional, Tuple
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.dependencies.auth import ensure_owner_or_admin
from app.core.exceptions import BadRequestException, NotFoundException
from app.models.certificate import Certificate
from app.models.enums import OrderStatus, UserRole
from app.models.listing import EWasteListing
from app.models.order import Order
from app.models.recycler_profile import RecyclerProfile
from app.models.user import User
from app.schemas.certificate import CertificatePublic, CertificateVerifyResponse
from app.services import notification_service
from app.services.ai_impact_factors import get_impact_factor
from app.services.marketplace_service import mask_seller_display_name
from app.utils.pdf_generator import generate_certificate_pdf

CERTIFICATE_TYPE_LABEL = "EcoExchange AI Recycling Acknowledgement Certificate"
CERTIFICATE_DISCLAIMER = (
    "Platform recycling acknowledgement certificate issued by EcoExchange AI for a completed "
    "platform transaction. This is NOT an official government or statutory compliance certificate "
    "unless explicitly issued by a regulatory authority."
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def serialize_certificate(cert: Certificate) -> CertificatePublic:
    return CertificatePublic(
        id=cert.id,
        user_id=cert.user_id,
        order_id=cert.order_id,
        certificate_number=cert.certificate_number,
        certificate_url=cert.certificate_url,
        download_url=f"/api/v1/certificates/{cert.id}/download",
        issued_date=cert.issued_date,
        is_government_issued=cert.is_government_issued,
        certificate_type_label=CERTIFICATE_TYPE_LABEL,
        disclaimer=CERTIFICATE_DISCLAIMER,
        certificate_snapshot=cert.certificate_snapshot,
        created_at=cert.created_at,
    )


def issue_certificate_for_completed_order(db: Session, *, order: Order) -> Certificate:
    """
    Generate an immutable recycling acknowledgement certificate idempotently
    for a qualifying completed transaction.
    """
    if order.order_status != OrderStatus.COMPLETED:
        raise BadRequestException(
            "Certificates can only be issued for completed transactions."
        )

    existing = db.scalar(select(Certificate).where(Certificate.order_id == order.id))
    if existing is not None:
        return existing

    listing = db.scalar(
        select(EWasteListing)
        .options(selectinload(EWasteListing.category))
        .where(EWasteListing.id == order.listing_id)
    )
    seller = db.scalar(select(User).where(User.id == order.seller_id))
    buyer = db.scalar(
        select(User)
        .options(selectinload(User.recycler_profile))
        .where(User.id == order.buyer_id)
    )

    category_name = (
        listing.category.category_name
        if (listing is not None and listing.category is not None)
        else "Other electronic waste"
    )
    factor = get_impact_factor(category_name)
    unit_weight = (
        listing.weight
        if (listing is not None and listing.weight is not None)
        else factor.default_unit_weight_kg
    )
    qty = listing.quantity if listing is not None else 1
    total_weight = (Decimal(unit_weight) * Decimal(qty)).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    est_co2e = (total_weight * factor.co2e_avoided_per_kg).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )

    recycler_name = (
        buyer.recycler_profile.business_name
        if (buyer is not None and buyer.recycler_profile is not None)
        else (buyer.full_name if buyer is not None else "Authorized Buyer")
    )

    now = _utc_now()
    cert_number = f"ECO-CERT-{now.year}-{uuid.uuid4().hex[:8].upper()}"

    snapshot: Dict[str, Any] = {
        "order_id": str(order.id),
        "listing_id": str(order.listing_id),
        "holder_name": seller.full_name if seller is not None else "EcoExchange Member",
        "recycler_name": recycler_name,
        "product_name": listing.product_name if listing is not None else "Electronic Equipment",
        "category_name": category_name,
        "brand": listing.brand if listing is not None else None,
        "model": listing.model if listing is not None else None,
        "condition": listing.condition.value if listing is not None else None,
        "quantity": qty,
        "total_weight_kg": str(total_weight),
        "estimated_co2e_avoided_kg": str(est_co2e),
        "agreed_price": str(order.agreed_price),
    }

    cert = Certificate(
        user_id=order.seller_id,
        order_id=order.id,
        certificate_number=cert_number,
        issued_date=now,
        is_government_issued=False,
        certificate_snapshot=snapshot,
    )
    db.add(cert)
    db.flush()
    cert.certificate_url = f"/api/v1/certificates/{cert.id}/download"

    notification_service.notify_user(
        db,
        user_id=order.seller_id,
        notification_type="certificate",
        reference_id=cert.id,
        title="Recycling Certificate Issued",
        message=(
            f"Certificate {cert.certificate_number} has been issued for your completed "
            f"recycling order ('{snapshot['product_name']}')."
        ),
    )
    return cert


def list_certificates(
    db: Session,
    *,
    actor: User,
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[CertificatePublic], int, int]:
    base_query = select(Certificate)
    count_query = select(func.count()).select_from(Certificate)

    if actor.role != UserRole.ADMIN:
        base_query = base_query.where(Certificate.user_id == actor.id)
        count_query = count_query.where(Certificate.user_id == actor.id)

    total = int(db.scalar(count_query) or 0)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = db.scalars(
        base_query.order_by(Certificate.issued_date.desc())
        .offset(offset)
        .limit(page_size)
    ).all()
    return [serialize_certificate(row) for row in rows], total, total_pages


def get_certificate_for_viewer(
    db: Session,
    *,
    certificate_id: uuid.UUID,
    actor: User,
) -> Certificate:
    cert = db.scalar(select(Certificate).where(Certificate.id == certificate_id))
    if cert is None:
        raise NotFoundException("Certificate not found.")
    ensure_owner_or_admin(cert.user_id, actor)
    return cert


def render_certificate_pdf(
    db: Session,
    *,
    certificate_id: uuid.UUID,
    actor: User,
) -> Tuple[str, bytes]:
    cert = get_certificate_for_viewer(db, certificate_id=certificate_id, actor=actor)
    snap = cert.certificate_snapshot or {}
    lines = [
        f"Certificate Number : {cert.certificate_number}",
        f"Issue Date (UTC)   : {cert.issued_date.strftime('%Y-%m-%d %H:%M:%S')}",
        f"User Reference ID  : {cert.user_id}",
        f"Holder Name        : {snap.get('holder_name', 'EcoExchange Member')}",
        f"Order Reference ID : {cert.order_id}",
        f"Listing Reference  : {snap.get('listing_id', 'N/A')}",
        f"Authorized Buyer   : {snap.get('recycler_name', 'N/A')}",
        "---------------------------------------------------------------------",
        f"Product Name       : {snap.get('product_name', 'N/A')}",
        f"Category           : {snap.get('category_name', 'N/A')}",
        f"Brand / Model      : {snap.get('brand') or '-'} / {snap.get('model') or '-'}",
        f"Condition / Qty    : {snap.get('condition') or '-'} / {snap.get('quantity', 1)} unit(s)",
        f"Estimated Weight   : {snap.get('total_weight_kg', 'N/A')} kg",
        f"Est. CO2e Avoided  : {snap.get('estimated_co2e_avoided_kg', 'N/A')} kg (planning estimate)",
        "---------------------------------------------------------------------",
        "Official Gov Cert  : NO (Platform Transaction Acknowledgement)",
        "Verify Authenticity: GET /api/v1/certificates/verify/" + cert.certificate_number,
        "Disclaimer: Platform acknowledgement only; not a statutory government certificate.",
    ]
    pdf_bytes = generate_certificate_pdf(
        lines,
        title="EcoExchange AI - Recycling Acknowledgement Certificate",
    )
    return f"{cert.certificate_number}.pdf", pdf_bytes


def verify_certificate_by_number(
    db: Session,
    *,
    certificate_number: str,
) -> CertificateVerifyResponse:
    normalized = certificate_number.strip().upper()
    cert = db.scalar(
        select(Certificate)
        .options(selectinload(Certificate.user))
        .where(func.upper(Certificate.certificate_number) == normalized)
    )
    if cert is None:
        return CertificateVerifyResponse(
            valid=False,
            certificate_number=certificate_number,
            is_government_issued=False,
            certificate_type_label=CERTIFICATE_TYPE_LABEL,
            disclaimer="No EcoExchange AI certificate matches this certificate number.",
        )

    snap = dict(cert.certificate_snapshot or {})
    holder_display = (
        mask_seller_display_name(cert.user)
        if cert.user is not None
        else "EcoExchange Member"
    )
    item_summary = {
        "product_name": snap.get("product_name"),
        "category_name": snap.get("category_name"),
        "quantity": snap.get("quantity"),
        "total_weight_kg": snap.get("total_weight_kg"),
    }
    return CertificateVerifyResponse(
        valid=True,
        certificate_number=cert.certificate_number,
        issued_date=cert.issued_date,
        holder_display_name=holder_display,
        recycler_name=snap.get("recycler_name"),
        order_id=cert.order_id,
        item_summary=item_summary,
        is_government_issued=cert.is_government_issued,
        certificate_type_label=CERTIFICATE_TYPE_LABEL,
        disclaimer=CERTIFICATE_DISCLAIMER,
    )
