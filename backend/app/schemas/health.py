"""Pydantic schema for the /api/health endpoint."""

from datetime import datetime

from pydantic import BaseModel, Field


class DatabaseHealthStatus(BaseModel):
    """Database connectivity status reported by health checks."""

    connected: bool = Field(..., description="Whether PostgreSQL responded to SELECT 1")
    status: str = Field(..., description="Connection state label ('connected' or 'unavailable')")


class HealthCheckResponse(BaseModel):
    """Health-check response payload."""

    status: str = Field(default="ok", description="Overall API service status")
    service: str = Field(..., description="Service display name")
    version: str = Field(..., description="Application semantic version")
    environment: str = Field(..., description="Active deployment environment")
    timestamp: datetime = Field(..., description="UTC timestamp of the health check")
    database: DatabaseHealthStatus
