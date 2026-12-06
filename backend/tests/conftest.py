"""Pytest fixtures for EcoExchange AI FastAPI backend tests."""

import os
from typing import Generator

# Configure isolated test environment BEFORE importing app.core.config / app.main
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("SECRET_KEY", "test-only-super-secret-jwt-key-minimum-32-bytes")
os.environ.setdefault("EXPOSE_AUTH_DEBUG_TOKENS", "true")
os.environ.setdefault("LOGIN_RATE_LIMIT_ATTEMPTS", "5")
os.environ.setdefault("LOGIN_RATE_LIMIT_WINDOW_SECONDS", "300")

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.rate_limiter import ai_rate_limiter, login_rate_limiter
from app.database.session import get_db
from app.main import app
from app.models import Base

TEST_ENGINE = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=TEST_ENGINE,
    class_=Session,
)


@pytest.fixture(autouse=True)
def isolated_database() -> Generator[None, None, None]:
    """Recreate schema and reset rate limiters around every test."""
    Base.metadata.create_all(bind=TEST_ENGINE)
    login_rate_limiter.clear()
    ai_rate_limiter.clear()

    def _override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    try:
        yield
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=TEST_ENGINE)
        login_rate_limiter.clear()
        ai_rate_limiter.clear()


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    """Provide direct SQLAlchemy session access for seeding admin/test records."""
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient instance wired to the isolated database."""
    with TestClient(app) as test_client:
        yield test_client
