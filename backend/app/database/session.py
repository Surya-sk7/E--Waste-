"""SQLAlchemy engine and database session lifecycle management."""

import logging
from typing import Any, Dict, Generator, Tuple

from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

logger = logging.getLogger(__name__)


def _build_engine_kwargs(database_uri: str) -> Dict[str, Any]:
    """Configure engine arguments appropriately for PostgreSQL vs. test SQLite."""
    kwargs: Dict[str, Any] = {
        "echo": settings.DB_ECHO,
        "pool_pre_ping": True,
    }
    if database_uri.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    else:
        kwargs["pool_size"] = settings.DB_POOL_SIZE
        kwargs["max_overflow"] = settings.DB_MAX_OVERFLOW
    return kwargs


engine = create_engine(
    settings.sqlalchemy_database_uri,
    **_build_engine_kwargs(settings.sqlalchemy_database_uri),
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    class_=Session,
)


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency yielding a scoped SQLAlchemy Session.
    Ensures the session is closed reliably after each request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection() -> Tuple[bool, str]:
    """
    Verify database connectivity with a lightweight SELECT 1 probe.
    Returns (is_connected, status_detail).
    """
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True, "connected"
    except SQLAlchemyError as exc:
        logger.warning("Database health check failed: %s", exc)
        return False, "unavailable"
