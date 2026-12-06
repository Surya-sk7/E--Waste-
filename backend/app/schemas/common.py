"""Reusable generic Pydantic response models."""

from typing import Generic, Optional, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class APIResponse(BaseModel, Generic[T]):
    """Standardized success envelope for future API endpoints."""

    success: bool = True
    message: str = "OK"
    data: Optional[T] = None
