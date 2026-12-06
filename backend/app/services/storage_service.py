"""Configurable storage service for public listing images and confidential compliance documents."""

from pathlib import Path
from typing import Dict, Tuple
import uuid

from fastapi import UploadFile

from app.core.config import settings
from app.core.exceptions import AppException, BadRequestException

_IMAGE_TYPE_TO_EXT: Dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

_DOC_TYPE_TO_EXT: Dict[str, str] = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

_EXT_TO_TYPE: Dict[str, str] = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def _matches_magic_bytes(header: bytes, content_type: str) -> bool:
    """Verify actual binary file signatures to prevent MIME/extension spoofing."""
    if content_type == "application/pdf":
        return len(header) >= 5 and header[:5] == b"%PDF-"
    if content_type == "image/jpeg":
        return len(header) >= 3 and header[:3] == b"\xff\xd8\xff"
    if content_type == "image/png":
        return len(header) >= 8 and header[:8] == b"\x89PNG\r\n\x1a\n"
    if content_type == "image/webp":
        return len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP"
    return False


async def _validate_and_read_file(
    file: UploadFile,
    *,
    allowed_types: list[str],
    type_to_ext: Dict[str, str],
    max_bytes: int,
    label: str,
) -> Tuple[bytes, str]:
    declared_type = (file.content_type or "").lower().split(";")[0].strip()
    filename = file.filename or ""
    ext = Path(filename).suffix.lower()

    if declared_type not in allowed_types:
        allowed_label = ", ".join(type_to_ext.values())
        raise BadRequestException(
            f"Unsupported {label} format. Allowed extensions: {allowed_label}."
        )

    if ext and _EXT_TO_TYPE.get(ext) != declared_type:
        raise BadRequestException(
            f"File extension does not match declared {label} content type."
        )

    content = await file.read(max_bytes + 1)
    if not content:
        raise BadRequestException(f"Uploaded {label} file is empty.")
    if len(content) > max_bytes:
        max_mb = round(max_bytes / (1024 * 1024), 2)
        raise BadRequestException(
            f"Uploaded {label} exceeds the maximum allowed size of {max_mb} MB."
        )

    if not _matches_magic_bytes(content[:16], declared_type):
        raise BadRequestException(
            f"Uploaded file content failed binary signature verification for {label}."
        )

    return content, type_to_ext[declared_type]


class LocalStorageService:
    """Stores public listing images and isolated private recycler compliance documents."""

    def __init__(self, public_dir: str, private_dir: str, url_prefix: str) -> None:
        self.public_path = Path(public_dir).resolve()
        self.private_path = Path(private_dir).resolve()
        self.url_prefix = "/" + url_prefix.strip("/")

    async def save_listing_image(self, listing_id: uuid.UUID, file: UploadFile) -> str:
        content, ext = await _validate_and_read_file(
            file,
            allowed_types=settings.ALLOWED_IMAGE_CONTENT_TYPES,
            type_to_ext=_IMAGE_TYPE_TO_EXT,
            max_bytes=settings.MAX_IMAGE_UPLOAD_BYTES,
            label="image",
        )
        safe_filename = f"{uuid.uuid4().hex}{ext}"
        target_dir = self.public_path / "listings" / str(listing_id)
        target_dir.mkdir(parents=True, exist_ok=True)
        (target_dir / safe_filename).write_bytes(content)
        return f"{self.url_prefix}/listings/{listing_id}/{safe_filename}"

    async def save_recycler_document(self, recycler_id: uuid.UUID, file: UploadFile) -> str:
        """Store confidential verification documents outside the public /uploads mount."""
        content, ext = await _validate_and_read_file(
            file,
            allowed_types=settings.ALLOWED_DOCUMENT_CONTENT_TYPES,
            type_to_ext=_DOC_TYPE_TO_EXT,
            max_bytes=settings.MAX_DOCUMENT_UPLOAD_BYTES,
            label="verification document",
        )
        safe_filename = f"{uuid.uuid4().hex}{ext}"
        target_dir = self.private_path / "recyclers" / str(recycler_id)
        target_dir.mkdir(parents=True, exist_ok=True)
        (target_dir / safe_filename).write_bytes(content)
        return f"private://recyclers/{recycler_id}/{safe_filename}"

    async def save_collector_document(self, collector_id: uuid.UUID, file: UploadFile) -> str:
        """Store confidential collector ID/license documents outside the public /uploads mount."""
        content, ext = await _validate_and_read_file(
            file,
            allowed_types=settings.ALLOWED_DOCUMENT_CONTENT_TYPES,
            type_to_ext=_DOC_TYPE_TO_EXT,
            max_bytes=settings.MAX_DOCUMENT_UPLOAD_BYTES,
            label="collector identity document",
        )
        safe_filename = f"{uuid.uuid4().hex}{ext}"
        target_dir = self.private_path / "collectors" / str(collector_id)
        target_dir.mkdir(parents=True, exist_ok=True)
        (target_dir / safe_filename).write_bytes(content)
        return f"private://collectors/{collector_id}/{safe_filename}"

    async def save_pickup_proof(self, pickup_id: uuid.UUID, file: UploadFile) -> str:
        """Store validated pickup proof photos outside the public /uploads mount."""
        content, ext = await _validate_and_read_file(
            file,
            allowed_types=settings.ALLOWED_IMAGE_CONTENT_TYPES,
            type_to_ext=_IMAGE_TYPE_TO_EXT,
            max_bytes=settings.MAX_IMAGE_UPLOAD_BYTES,
            label="pickup proof image",
        )
        safe_filename = f"{uuid.uuid4().hex}{ext}"
        target_dir = self.private_path / "pickups" / str(pickup_id)
        target_dir.mkdir(parents=True, exist_ok=True)
        (target_dir / safe_filename).write_bytes(content)
        return f"private://pickups/{pickup_id}/{safe_filename}"

    def delete_by_url(self, file_url: str) -> None:
        prefix = f"{self.url_prefix}/"
        if not file_url.startswith(prefix):
            return
        relative = file_url[len(prefix) :]
        candidate = (self.public_path / relative).resolve()
        if self.public_path in candidate.parents and candidate.is_file():
            candidate.unlink(missing_ok=True)


def get_storage_service() -> LocalStorageService:
    """Return configured storage adapter (extend here for S3 / GCS backends)."""
    backend = settings.STORAGE_BACKEND.lower()
    if backend == "local":
        return LocalStorageService(
            public_dir=settings.LOCAL_UPLOAD_DIR,
            private_dir=settings.PRIVATE_DOCUMENT_DIR,
            url_prefix=settings.UPLOAD_URL_PREFIX,
        )
    raise AppException(
        message=f"Unsupported STORAGE_BACKEND configured: '{settings.STORAGE_BACKEND}'.",
        status_code=500,
        code="STORAGE_MISCONFIGURED",
    )
