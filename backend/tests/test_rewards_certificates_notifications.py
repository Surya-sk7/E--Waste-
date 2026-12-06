"""End-to-end tests for rewards, configurable rules, PDF certificates, and SendGrid notifications."""

from datetime import datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models.enums import AccountStatus, UserRole
from app.models.order import Order
from app.models.user import User
from app.services import email_service, reward_service

PASS = "EcoPass!123"


def _seed_admin_token(client: TestClient, db_session: Session) -> str:
    admin = User(
        full_name="Platform Admin",
        email="admin.rewards@ecoexchange.ai",
        hashed_password=hash_password(PASS),
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
    )
    db_session.add(admin)
    db_session.commit()
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin.rewards@ecoexchange.ai", "password": PASS},
    )
    assert res.status_code == 200
    return res.json()["access_token"]


def _register_and_login(client: TestClient, *, name: str, email: str, role: str) -> str:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": PASS,
            "role": role,
            "city": "Bengaluru",
            "pincode": "560001",
        },
    )
    assert reg.status_code == 201
    login = client.post("/api/v1/auth/login", json={"email": email, "password": PASS})
    assert login.status_code == 200
    return login.json()["access_token"]


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_rewards_rules_duplicate_prevention_certificates_and_notifications(
    client: TestClient, db_session: Session, tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "PRIVATE_DOCUMENT_DIR", str(tmp_path / "private_docs"))
    monkeypatch.setattr(settings, "SENDGRID_ENABLED", True)
    monkeypatch.setattr(settings, "SENDGRID_API_KEY", "sg-test-secret-key")

    sent_emails: list[dict] = []

    def _fake_send_email(*, recipient_email: str, subject: str, plain_text_body: str, recipient_name=None):
        sent_emails.append({"to": recipient_email, "subject": subject, "body": plain_text_body})
        return True

    monkeypatch.setattr(email_service, "send_email", _fake_send_email)

    admin_tok = _seed_admin_token(client, db_session)
    seller_tok = _register_and_login(
        client, name="Aarav Mehta", email="aarav.reward@example.com", role="individual"
    )
    stranger_tok = _register_and_login(
        client, name="Stranger User", email="stranger@example.com", role="individual"
    )

    # Verified recycler
    rec = client.post(
        "/api/v1/recyclers/register",
        json={
            "full_name": "GreenCycle Ops",
            "email": "rec.reward@example.com",
            "password": PASS,
            "business_name": "GreenCycle Authorized Recyclers",
            "registration_number": "CPCB-RWD-001",
            "address": "Plot 10, Bengaluru",
            "city": "Bengaluru",
            "pincode": "560001",
        },
    ).json()
    rec_id = rec["recycler"]["id"]
    rec_tok = rec["access_token"]
    client.post(
        "/api/v1/recyclers/verification",
        headers=_headers(rec_tok),
        files={"file": ("doc.pdf", BytesIO(b"%PDF-1.4\n%%EOF"), "application/pdf")},
    )
    client.put(f"/api/v1/admin/recyclers/{rec_id}/approve", headers=_headers(admin_tok))

    # Admin manages reward rules; non-admin blocked
    categories = client.get("/api/v1/listings/categories").json()
    laptop_cat_id = next(c["id"] for c in categories if c["category_name"] == "Laptops")

    assert (
        client.post(
            "/api/v1/admin/reward-rules",
            headers=_headers(seller_tok),
            json={"rule_code": "HACK", "name": "Unauthorized Rule"},
        ).status_code
        == 403
    )
    rule_res = client.post(
        "/api/v1/admin/reward-rules",
        headers=_headers(admin_tok),
        json={
            "rule_code": "LAPTOP_BONUS",
            "name": "Laptop Recycling Bonus",
            "category_id": laptop_cat_id,
            "base_points": 100,
            "points_per_kg": 25,
            "priority": 10,
            "is_active": True,
        },
    )
    assert rule_res.status_code == 201
    rule_id = rule_res.json()["id"]
    client.put(
        f"/api/v1/admin/reward-rules/{rule_id}",
        headers=_headers(admin_tok),
        json={"base_points": 120},
    )

    # Seller creates listing (weight=2kg, quantity=2 => 4kg), recycler bids, seller accepts, creates order
    listing_id = client.post(
        "/api/v1/listings",
        headers=_headers(seller_tok),
        json={
            "category_id": laptop_cat_id,
            "product_name": "ThinkPad X1 Carbon",
            "brand": "Lenovo",
            "condition": "refurbishable",
            "quantity": 2,
            "weight": "2.00",
            "pickup_address": "12 MG Road, Bengaluru",
        },
    ).json()["id"]

    offer_id = client.post(
        "/api/v1/offers",
        headers=_headers(rec_tok),
        json={"listing_id": listing_id, "offered_price": "28000"},
    ).json()["id"]
    client.put(f"/api/v1/offers/{offer_id}/accept", headers=_headers(seller_tok))
    order_id = client.post(
        "/api/v1/orders",
        headers=_headers(rec_tok),
        json={"offer_id": offer_id},
    ).json()["id"]

    # Before completion: 0 rewards and 0 certificates
    assert client.get("/api/v1/rewards", headers=_headers(seller_tok)).json()["total_points"] == 0
    assert client.get("/api/v1/certificates", headers=_headers(seller_tok)).json()["total"] == 0

    # Complete order through pickup workflow
    c_reg = client.post(
        "/api/v1/collectors/register",
        json={
            "full_name": "Ramesh Collector",
            "email": "col.reward@example.com",
            "password": PASS,
            "service_city": "Bengaluru",
            "service_pincodes": ["560001"],
        },
    ).json()
    col_id = c_reg["collector"]["id"]
    col_user_id = c_reg["collector"]["user_id"]
    col_tok = c_reg["access_token"]
    client.post(
        "/api/v1/collectors/verification",
        headers=_headers(col_tok),
        files={"file": ("id.pdf", BytesIO(b"%PDF-1.4\n%%EOF"), "application/pdf")},
    )
    client.put(f"/api/v1/admin/collectors/{col_id}/approve", headers=_headers(admin_tok))

    client.put(
        f"/api/v1/orders/{order_id}/status",
        headers=_headers(rec_tok),
        json={"order_status": "confirmed"},
    )
    pickup_id = client.post(
        "/api/v1/pickups",
        headers=_headers(seller_tok),
        json={
            "order_id": order_id,
            "pickup_date": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        },
    ).json()["id"]
    client.put(
        f"/api/v1/pickups/{pickup_id}/assign",
        headers=_headers(admin_tok),
        json={"collector_id": col_user_id},
    )
    client.put(
        f"/api/v1/pickups/{pickup_id}/status",
        headers=_headers(col_tok),
        json={"pickup_status": "arrived"},
    )
    client.post(
        f"/api/v1/pickups/{pickup_id}/proof",
        headers=_headers(col_tok),
        files={"file": ("proof.png", BytesIO(b"\x89PNG\r\n\x1a\n" + b"\x00" * 16), "image/png")},
        data={"item_verified": "true"},
    )
    client.put(
        f"/api/v1/pickups/{pickup_id}/status",
        headers=_headers(col_tok),
        json={"pickup_status": "completed"},
    )

    # Expected points: 120 base + (4.00 kg * 25) = 220 points
    rewards_summary = client.get("/api/v1/rewards", headers=_headers(seller_tok)).json()
    assert rewards_summary["total_points"] == 220
    assert rewards_summary["transactions_rewarded"] == 1

    history = client.get("/api/v1/rewards/history", headers=_headers(seller_tok)).json()
    assert history["total"] == 1
    assert history["items"][0]["points"] == 220

    # Calling trusted backend award function a second time MUST NOT allocate duplicate points
    completed_order = db_session.get(Order, history["items"][0]["order_id"])
    assert completed_order is not None
    assert reward_service.award_points_for_completed_order(db_session, order=completed_order) is None
    assert client.get("/api/v1/rewards", headers=_headers(seller_tok)).json()["total_points"] == 220

    # Certificate checks: generated once, protected by ownership, downloadable PDF, publicly verifiable
    certs = client.get("/api/v1/certificates", headers=_headers(seller_tok)).json()
    assert certs["total"] == 1
    cert = certs["items"][0]
    cert_id = cert["id"]
    cert_num = cert["certificate_number"]
    assert cert["is_government_issued"] is False
    assert cert["certificate_snapshot"]["product_name"] == "ThinkPad X1 Carbon"

    assert (
        client.get(f"/api/v1/certificates/{cert_id}", headers=_headers(stranger_tok)).status_code
        == 403
    )

    pdf_res = client.get(
        f"/api/v1/certificates/{cert_id}/download",
        headers=_headers(seller_tok),
    )
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-1.4")
    assert b"%%EOF" in pdf_res.content[-20:]

    verify_ok = client.get(f"/api/v1/certificates/verify/{cert_num}").json()
    assert verify_ok["valid"] is True
    assert verify_ok["holder_display_name"] == "Aarav M."
    assert verify_ok["is_government_issued"] is False
    assert verify_ok["item_summary"]["product_name"] == "ThinkPad X1 Carbon"

    verify_missing = client.get("/api/v1/certificates/verify/ECO-CERT-DOES-NOT-EXIST").json()
    assert verify_missing["valid"] is False

    # Notifications & SendGrid check across offer, order, pickup, reward, certificate, verification
    seller_notifs = client.get("/api/v1/notifications", headers=_headers(seller_tok)).json()
    assert seller_notifs["total"] >= 5
    assert seller_notifs["unread_count"] == seller_notifs["total"]
    types_seen = {n["notification_type"] for n in seller_notifs["items"]}
    assert {"offer", "order_status", "pickup", "reward", "certificate"}.issubset(types_seen)
    assert any(n["email_sent"] is True for n in seller_notifs["items"])
    assert len(sent_emails) >= 5

    first_notif_id = seller_notifs["items"][0]["id"]
    # Stranger cannot mark seller's notification as read
    assert (
        client.put(
            f"/api/v1/notifications/{first_notif_id}/read",
            headers=_headers(stranger_tok),
        ).status_code
        == 403
    )
    read_res = client.put(
        f"/api/v1/notifications/{first_notif_id}/read",
        headers=_headers(seller_tok),
    )
    assert read_res.status_code == 200
    assert read_res.json()["read_status"] is True
