"""Health-check endpoint for service & database monitoring."""

from fastapi import APIRouter, status

from app.schemas.health import HealthCheckResponse
from app.services.health_service import get_health_status

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthCheckResponse,
    status_code=status.HTTP_200_OK,
    summary="Health Check",
    description="Verify that the EcoExchange AI FastAPI server is running and check PostgreSQL connectivity.",
)
def health_check() -> HealthCheckResponse:
    """Return service status, version, environment, and database probe result."""
    return get_health_status()
