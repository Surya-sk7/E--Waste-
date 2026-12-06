"""Pydantic schemas for recycling acknowledgement certificates and public verification."""

from datetime import datetime
from typing import Any, Dict, List, Optional
import uuid

from pydantic import BaseModel, ConfigDict


class CertificatePublic(BaseModel):
    """Authorized certificate detail including snapshot metadata and PDF download link."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    order_id: uuid.UUID
    certificate_number: str
    certificate_url: Optional[str] = None
    download_url: str
    issued_date: datetime
    is_government_issued: bool
    certificate_type_label: str
    disclaimer: str
    certificate_snapshot: Optional[Dict[str, Any]] = None
    created_at: datetime


class CertificateListResponse(BaseModel):
    """Paginated certificate list."""

    items: List[CertificatePublic]
    total: int
    page: int
    page_size: int
    total_pages: int


class CertificateVerifyResponse(BaseModel):
    """Public certificate authenticity verification result (privacy-masked)."""

    valid: bool
    certificate_number: str
    issued_date: Optional[datetime] = None
    holder_display_name: Optional[str] = None
    recycler_name: Optional[str] = None
    order_id: Optional[uuid.UUID] = None
    item_summary: Optional[Dict[str, Any]] = None
    is_government_issued: bool = False
    certificate_type_label: str
    disclaimer: str
