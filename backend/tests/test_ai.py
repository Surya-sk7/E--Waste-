"""Tests for Google Gemini AI endpoints, schema validation, fallbacks, and rate limiting."""

from io import BytesIO
import json
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models.enums import AccountStatus, UserRole
from app.models.user import User
from app.services import ai_service
from app.services.gemini_client import GeminiUnavailableError

PASS = "EcoPass!123"


def _seed_admin_token(client: TestClient, db_session: Session) -> str:
    admin = User(
        full_name="AI Admin",
        email="admin.ai@ecoexchange.ai",
        hashed_password=hash_password(PASS),
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
    )
    db_session.add(admin)
    db_session.commit()
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin.ai@ecoexchange.ai", "password": PASS},
    )
    assert res.status_code == 200
    return res.json()["access_token"]


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_classify_fallback_and_gemini_validation(client: TestClient, monkeypatch) -> None:
    # 1. Fallback mode when GEMINI_API_KEY is unset
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    fallback_res = client.post(
        "/api/v1/ai/classify",
        json={
            "product_name": "Dell Latitude 7420 Laptop",
            "brand": "Dell",
            "description": "14-inch business notebook with cracked hinges",
        },
    )
    assert fallback_res.status_code == 200
    fb = fallback_res.json()
    assert fb["suggested_category"] == "Laptops"
    assert fb["requires_user_confirmation"] is True
    assert fb["source"] == "fallback_rules"
    assert 0.0 <= fb["confidence_score"] <= 1.0

    # 2. Malformed/invalid Gemini response triggers safe fallback cleanly
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "secret-gemini-key-test")

    async def _bad_gemini(**_kwargs):
        return {
            "suggested_category": "Unrecognized Invented Category",
            "confidence_score": 5.0,
            "explanation": "Bad output",
        }

    monkeypatch.setattr(ai_service, "generate_structured_json", _bad_gemini)
    guarded_res = client.post(
        "/api/v1/ai/classify",
        json={"product_name": "iPhone 13", "description": "Broken OLED screen"},
    )
    assert guarded_res.status_code == 200
    assert guarded_res.json()["suggested_category"] == "Mobile phones"
    assert guarded_res.json()["source"] == "fallback_rules"

    # 3. Valid Gemini JSON returns source="gemini" and maps DB category_id
    async def _good_gemini(**_kwargs):
        return {
            "suggested_category": "Circuit boards",
            "confidence_score": 0.94,
            "explanation": "Product refers to desktop motherboards and RAM PCBs.",
            "alternatives": [{"category_name": "Computers", "confidence_score": 0.35}],
        }

    monkeypatch.setattr(ai_service, "generate_structured_json", _good_gemini)
    ok_res = client.post(
        "/api/v1/ai/classify",
        json={"product_name": "ATX Server Motherboard", "description": "Spare logic board"},
    )
    assert ok_res.status_code == 200
    body = ok_res.json()
    assert body["suggested_category"] == "Circuit boards"
    assert body["source"] == "gemini"
    assert body["requires_user_confirmation"] is True


def test_price_estimate_honesty_and_failure_fallback(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "secret-gemini-key-test")

    async def _failing_gemini(**_kwargs):
        raise GeminiUnavailableError("Simulated Gemini outage")

    monkeypatch.setattr(ai_service, "generate_structured_json", _failing_gemini)
    res = client.post(
        "/api/v1/ai/price-estimate",
        json={
            "category": "Laptops",
            "brand": "Apple",
            "model": "MacBook Air M1",
            "condition": "refurbishable",
            "age_years": 3,
            "quantity": 1,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["is_estimate"] is True
    assert body["guaranteed_price"] is False
    assert float(body["estimated_low"]) <= float(body["estimated_average"]) <= float(body["estimated_high"])
    assert body["source"] == "fallback_rules"
    assert "secret-gemini-key-test" not in json.dumps(body)


def test_recycler_recommendations_prioritize_verified_and_protect_confidential_info(
    client: TestClient, db_session: Session, tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "PRIVATE_DOCUMENT_DIR", str(tmp_path / "private_docs"))
    admin_tok = _seed_admin_token(client, db_session)

    # Unverified recycler with matching category/city
    client.post(
        "/api/v1/recyclers/register",
        json={
            "full_name": "Unverified Ops",
            "email": "unverified.rec@example.com",
            "password": PASS,
            "business_name": "Unverified Electronics Shop",
            "registration_number": "SECRET-REG-UNV-1",
            "address": "10 Main St, Bengaluru",
            "city": "Bengaluru",
            "pincode": "560001",
            "service_categories": ["Laptops"],
        },
    )

    # Verified recycler
    ver_reg = client.post(
        "/api/v1/recyclers/register",
        json={
            "full_name": "Verified Ops",
            "email": "verified.rec@example.com",
            "password": PASS,
            "business_name": "GreenCycle Authorized Facility",
            "registration_number": "SECRET-REG-VER-2",
            "address": "42 Peenya, Bengaluru",
            "city": "Bengaluru",
            "pincode": "560001",
            "service_categories": ["Laptops", "Circuit boards"],
        },
    ).json()
    ver_id = ver_reg["recycler"]["id"]
    ver_tok = ver_reg["access_token"]
    client.post(
        "/api/v1/recyclers/verification",
        headers=_headers(ver_tok),
        files={"file": ("license.pdf", BytesIO(b"%PDF-1.4\n%%EOF"), "application/pdf")},
    )
    client.put(f"/api/v1/admin/recyclers/{ver_id}/approve", headers=_headers(admin_tok))

    rec_res = client.get(
        "/api/v1/ai/recycler-recommendations?category=Laptops&city=Bengaluru&pincode=560001"
    )
    assert rec_res.status_code == 200
    body = rec_res.json()
    assert body["prioritized_verified"] is True
    assert len(body["items"]) == 2
    assert body["items"][0]["is_verified"] is True
    assert body["items"][0]["recycler"]["business_name"] == "GreenCycle Authorized Facility"
    assert "registration_number" not in body["items"][0]["recycler"]


def test_awareness_assistant_and_impact_calculator(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")

    # Awareness Assistant
    assist = client.post(
        "/api/v1/ai/assistant",
        json={
            "question": "How should I safely dispose of a swollen lithium laptop battery?",
            "device_type": "Laptop battery",
        },
    )
    assert assist.status_code == 200
    assist_body = assist.json()
    assert assist_body["source"] == "fallback_knowledge_base"
    assert len(assist_body["why_unsafe_disposal_is_harmful"]) >= 1
    assert len(assist_body["safe_disposal_steps"]) >= 1
    assert "not legal" in assist_body["disclaimer"].lower()

    # Environmental Impact Calculator (direct items + configurable override)
    monkeypatch.setattr(
        settings,
        "IMPACT_CATEGORY_FACTOR_OVERRIDES",
        json.dumps({"laptops": {"co2e_avoided_per_kg": "20.0"}}),
    )
    impact = client.post(
        "/api/v1/ai/impact-estimate",
        json={
            "items": [
                {"category": "Laptops", "weight_kg": "2.00", "quantity": 2},
            ]
        },
    )
    assert impact.status_code == 200
    imp_body = impact.json()
    assert imp_body["is_scientifically_measured"] is False
    assert imp_body["total_weight_kg"] == "4.00"
    assert imp_body["estimated_co2e_avoided_kg"] == "80.00"
    assert len(imp_body["assumptions"]) >= 1
    assert imp_body["source"] == "deterministic_factors"


def test_ai_rate_limiting_enforced(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "AI_RATE_LIMIT_ATTEMPTS", 3)
    monkeypatch.setattr(settings, "AI_RATE_LIMIT_WINDOW_SECONDS", 60)

    for _ in range(3):
        ok = client.post(
            "/api/v1/ai/assistant",
            json={"question": "Why should old phones be recycled safely?"},
        )
        assert ok.status_code == 200

    blocked = client.post(
        "/api/v1/ai/assistant",
        json={"question": "Why should old phones be recycled safely?"},
    )
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers
