"""End-to-end tests for collector onboarding, verification, pickup workflow, and proof uploads."""

from datetime import datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models.enums import AccountStatus, UserRole
from app.models.user import User

PASS = "EcoPass!123"


def _seed_admin_token(client: TestClient, db_session: Session) -> str:
    admin = User(
        full_name="Logistics Admin",
        email="admin.pickups@ecoexchange.ai",
        hashed_password=hash_password(PASS),
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
    )
    db_session.add(admin)
    db_session.commit()
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin.pickups@ecoexchange.ai", "password": PASS},
    )
    assert res.status_code == 200
    return res.json()["access_token"]


def _register_and_login(client: TestClient, *, name: str, email: str, role: str, phone: str) -> str:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": name,
            "email": email,
            "phone_number": phone,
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


def _setup_confirmed_order(client: TestClient) -> tuple[str, str, str]:
    seller_tok = _register_and_login(
        client,
        name="Kavya Sharma",
        email="kavya@example.com",
        role="individual",
        phone="+919876500001",
    )
    buyer_tok = _register_and_login(
        client,
        name="GreenCycle Recyclers",
        email="buyer.pickup@example.com",
        role="recycler",
        phone="+919876500002",
    )

    listing_id = client.post(
        "/api/v1/listings",
        headers=_headers(seller_tok),
        json={
            "category_name": "Laptops",
            "product_name": "HP EliteBook 840",
            "condition": "refurbishable",
            "pickup_address": "88 Church Street, Bengaluru",
            "city": "Bengaluru",
            "pincode": "560001",
        },
    ).json()["id"]

    offer_id = client.post(
        "/api/v1/offers",
        headers=_headers(buyer_tok),
        json={"listing_id": listing_id, "offered_price": "15000"},
    ).json()["id"]
    client.put(f"/api/v1/offers/{offer_id}/accept", headers=_headers(seller_tok))

    order_id = client.post(
        "/api/v1/orders",
        headers=_headers(buyer_tok),
        json={"offer_id": offer_id},
    ).json()["id"]

    return seller_tok, buyer_tok, order_id


def test_full_pickup_workflow_rbac_proof_and_gps_honesty(
    client: TestClient, db_session: Session, tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "PRIVATE_DOCUMENT_DIR", str(tmp_path / "private_docs"))

    admin_tok = _seed_admin_token(client, db_session)
    seller_tok, buyer_tok, order_id = _setup_confirmed_order(client)

    # Register primary collector + a second unassigned collector
    c1 = client.post(
        "/api/v1/collectors/register",
        json={
            "full_name": "Vikram Collector",
            "email": "vikram.col@example.com",
            "password": PASS,
            "phone_number": "+919876500003",
            "vehicle_type": "Electric Van",
            "vehicle_number": "KA-01-EV-4040",
            "license_number": "DL-KA01-2020-991",
            "service_city": "Bengaluru",
            "service_pincodes": ["560001", "560002"],
        },
    ).json()
    c1_profile_id = c1["collector"]["id"]
    c1_user_id = c1["collector"]["user_id"]
    c1_tok = c1["access_token"]

    c2_tok = client.post(
        "/api/v1/collectors/register",
        json={
            "full_name": "Other Collector",
            "email": "other.col@example.com",
            "password": PASS,
            "service_city": "Bengaluru",
            "service_pincodes": ["560003"],
        },
    ).json()["access_token"]

    pickup_dt = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()

    # Step 1 guard: cannot schedule pickup while order is still 'pending'
    assert (
        client.post(
            "/api/v1/pickups",
            headers=_headers(seller_tok),
            json={"order_id": order_id, "pickup_date": pickup_dt},
        ).status_code
        == 400
    )

    # Confirm order, then request pickup -> syncs order_status to 'pickup_scheduled'
    client.put(
        f"/api/v1/orders/{order_id}/status",
        headers=_headers(buyer_tok),
        json={"order_status": "confirmed"},
    )
    pickup_res = client.post(
        "/api/v1/pickups",
        headers=_headers(seller_tok),
        json={
            "order_id": order_id,
            "pickup_date": pickup_dt,
            "time_slot": "10:00 AM - 12:00 PM",
            "pickup_latitude": "12.974500",
            "pickup_longitude": "77.605200",
        },
    )
    assert pickup_res.status_code == 201
    pickup = pickup_res.json()
    pickup_id = pickup["id"]
    assert pickup["pickup_status"] == "scheduled"
    assert pickup["order_status"] == "pickup_scheduled"

    # Duplicate active pickup blocked
    assert (
        client.post(
            "/api/v1/pickups",
            headers=_headers(buyer_tok),
            json={"order_id": order_id, "pickup_date": pickup_dt},
        ).status_code
        == 409
    )

    # Non-admin cannot assign collector; admin cannot assign unverified collector
    assert (
        client.put(
            f"/api/v1/pickups/{pickup_id}/assign",
            headers=_headers(seller_tok),
            json={"collector_id": c1_user_id},
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/v1/pickups/{pickup_id}/assign",
            headers=_headers(admin_tok),
            json={"collector_id": c1_user_id},
        ).status_code
        == 400
    )

    # Collector uploads ID verification doc -> admin approves
    assert (
        client.post(
            "/api/v1/collectors/verification",
            headers=_headers(c1_tok),
            files={"file": ("dl.pdf", BytesIO(b"%PDF-1.4\n%%EOF"), "application/pdf")},
        ).status_code
        == 200
    )
    assert (
        client.put(
            f"/api/v1/admin/collectors/{c1_profile_id}/approve",
            headers=_headers(admin_tok),
        ).status_code
        == 200
    )

    # Admin assigns verified collector
    assign_res = client.put(
        f"/api/v1/pickups/{pickup_id}/assign",
        headers=_headers(admin_tok),
        json={"collector_id": c1_user_id},
    )
    assert assign_res.status_code == 200
    assert assign_res.json()["pickup_status"] == "assigned"

    # Unassigned collector sees 0 assignments and is blocked from status/proof updates
    assert client.get("/api/v1/pickups/my-assignments", headers=_headers(c2_tok)).json()["total"] == 0
    assert (
        client.put(
            f"/api/v1/pickups/{pickup_id}/status",
            headers=_headers(c2_tok),
            json={"pickup_status": "en_route"},
        ).status_code
        == 403
    )

    # Assigned collector views assignment & accesses customer phone (not email)
    my_assign = client.get("/api/v1/pickups/my-assignments", headers=_headers(c1_tok)).json()
    assert my_assign["total"] == 1
    assert my_assign["items"][0]["customer_contact"]["phone_number"] == "+919876500001"
    assert my_assign["items"][0]["customer_contact"]["email"] is None

    # Seller cannot execute collector field transitions
    assert (
        client.put(
            f"/api/v1/pickups/{pickup_id}/status",
            headers=_headers(seller_tok),
            json={"pickup_status": "arrived"},
        ).status_code
        == 403
    )

    # Collector marks en_route -> arrived with browser coordinates; GPS remains explicitly unverified
    assert (
        client.put(
            f"/api/v1/pickups/{pickup_id}/status",
            headers=_headers(c1_tok),
            json={"pickup_status": "en_route"},
        ).status_code
        == 200
    )
    arrived = client.put(
        f"/api/v1/pickups/{pickup_id}/status",
        headers=_headers(c1_tok),
        json={
            "pickup_status": "arrived",
            "reported_latitude": "12.974600",
            "reported_longitude": "77.605300",
        },
    )
    assert arrived.status_code == 200
    arr_body = arrived.json()
    assert arr_body["pickup_status"] == "arrived"
    assert arr_body["gps_location_verified"] is False
    assert arr_body["verification_details"]["location_claim"]["location_source"] == "unverified_client_reported"
    assert arr_body["order_status"] == "in_transit"

    # Cannot complete pickup before item verification and proof upload
    assert (
        client.put(
            f"/api/v1/pickups/{pickup_id}/status",
            headers=_headers(c1_tok),
            json={"pickup_status": "completed", "item_verified": True},
        ).status_code
        == 400
    )

    # Spoofed proof photo rejected
    assert (
        client.post(
            f"/api/v1/pickups/{pickup_id}/proof",
            headers=_headers(c1_tok),
            files={"file": ("bad.png", BytesIO(b"not-png"), "image/png")},
        ).status_code
        == 400
    )

    # Valid proof photo uploaded -> verifies item & transitions to item_verified
    valid_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    proof_res = client.post(
        f"/api/v1/pickups/{pickup_id}/proof",
        headers=_headers(c1_tok),
        files={"file": ("handoff.png", BytesIO(valid_png), "image/png")},
        data={"item_verified": "true", "notes": "Serial number matches EliteBook 840"},
    )
    assert proof_res.status_code == 200
    proof_body = proof_res.json()
    assert proof_body["item_verified"] is True
    assert proof_body["pickup_status"] == "item_verified"
    assert proof_body["gps_location_verified"] is False
    assert proof_body["uploaded_url"].startswith(f"private://pickups/{pickup_id}/")

    # Collector marks pickup completed -> order & listing auto-complete
    done_res = client.put(
        f"/api/v1/pickups/{pickup_id}/status",
        headers=_headers(c1_tok),
        json={"pickup_status": "completed", "notes": "Handed over cleanly"},
    )
    assert done_res.status_code == 200
    done_body = done_res.json()
    assert done_body["pickup_status"] == "completed"
    assert done_body["order_status"] == "completed"
    assert len(done_body["status_history"]) >= 5
    # Completed history redacts customer contact from collector view
    assert done_body["customer_contact"] is None

    # Order status & collector completed counter synchronized
    order_detail = client.get(f"/api/v1/orders/{order_id}", headers=_headers(buyer_tok)).json()
    assert order_detail["order_status"] == "completed"
    assert order_detail["listing"]["status"] == "completed"

    col_profile = client.get("/api/v1/collectors/profile", headers=_headers(c1_tok)).json()
    assert col_profile["completed_pickups_count"] == 1

    # History query shows completed pickup
    hist = client.get("/api/v1/pickups?history_only=true", headers=_headers(c1_tok)).json()
    assert hist["total"] == 1
