"""Service layer for API health and readiness checks."""

from datetime import datetime, timezone

from app.core.config import settings
from app.database.session import check_database_connection
from app.schemas.health import DatabaseHealthStatus, HealthCheckResponse


def get_health_status() -> HealthCheckResponse:
    """Gather API status and PostgreSQL connectivity status."""
    db_connected, db_status = check_database_connection()
    return HealthCheckResponse(
        status="ok",
        service=settings.PROJECT_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        database=DatabaseHealthStatus(connected=db_connected, status=db_status),
    )
