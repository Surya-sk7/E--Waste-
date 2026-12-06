"""Application entry point for EcoExchange AI FastAPI backend."""

from contextlib import asynccontextmanager
import logging
from pathlib import Path
from typing import AsyncGenerator, Dict

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1.endpoints import health as health_endpoint
from app.api.v1.router import api_v1_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging_config import setup_logging
from app.database.session import check_database_connection, engine

setup_logging(debug=settings.DEBUG)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage startup and shutdown lifecycle hooks cleanly."""
    logger.info(
        "Starting %s v%s (%s)",
        settings.PROJECT_NAME,
        settings.APP_VERSION,
        settings.ENVIRONMENT,
    )
    db_ok, db_status = check_database_connection()
    logger.info("PostgreSQL initial connectivity check: %s", db_status if not db_ok else "connected")
    yield
    engine.dispose()
    logger.info("Shutting down %s cleanly.", settings.PROJECT_NAME)


def create_application() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=settings.PROJECT_NAME,
        description=settings.PROJECT_DESCRIPTION,
        version=settings.APP_VERSION,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Allow requests from the React/Vite frontend origins configured in .env
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register centralized exception handling
    register_exception_handlers(application)

    # Expose /api/health directly and mount versioned v1 endpoints at /api/v1
    application.include_router(health_endpoint.router, prefix=settings.API_PREFIX)
    application.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)

    if settings.STORAGE_BACKEND.lower() == "local":
        upload_dir = Path(settings.LOCAL_UPLOAD_DIR)
        upload_dir.mkdir(parents=True, exist_ok=True)
        application.mount(
            "/" + settings.UPLOAD_URL_PREFIX.strip("/"),
            StaticFiles(directory=str(upload_dir)),
            name="uploads",
        )

    @application.get("/", tags=["Root"], summary="API Root")
    def read_root() -> Dict[str, str]:
        return {
            "service": settings.PROJECT_NAME,
            "version": settings.APP_VERSION,
            "docs": "/docs",
            "health": f"{settings.API_PREFIX}/health",
        }

    return application


app = create_application()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=settings.DEBUG)
