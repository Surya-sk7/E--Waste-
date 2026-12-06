"""End-to-end tests for recycler registration, verification, privacy, nearby search, and reviews."""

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
        full_name="Compliance Admin",
        email="admin.verify@ecoexchange.ai",
        hashed_password=hash_password(PASS),
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
    )
    db_session.add(admin)
    db_session.commit()
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin.verify@ecoexchange.ai", "password": PASS},
    )
    assert res.status_code == 200
    return res.json()["access_token"]


def _register_user_token(client: TestClient, *, email: str, role: str, name: str = "User") -> str:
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


def test_recycler_onboarding_document_validation_and_admin_verification(
    client: TestClient, db_session: Session, tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "PRIVATE_DOCUMENT_DIR", str(tmp_path / "private_docs"))
    monkeypatch.setattr(settings, "MAX_DOCUMENT_UPLOAD_BYTES", 2048)

    admin_token = _seed_admin_token(client, db_session)
    non_recycler_token = _register_user_token(
        client, email="normal@example.com", role="individual", name="Rohan Mehta"
    )

    # Non-recycler cannot register a recycler business profile
    assert (
        client.post(
            "/api/v1/recyclers/register",
            headers=_headers(non_recycler_token),
            json={
                "business_name": "Unauthorized Corp",
                "registration_number": "REG-999",
                "address": "Plot 1, Industrial Zone",
                "city": "Bengaluru",
                "pincode": "560001",
            },
        ).status_code
        == 403
    )

    # Direct recycler registration (unauthenticated creates User + RecyclerProfile + JWT)
    reg_res = client.post(
        "/api/v1/recyclers/register",
        json={
            "full_name": "GreenCycle Ops",
            "email": "ops@greencycle.example.com",
            "password": PASS,
            "business_name": "GreenCycle Recyclers Pvt Ltd",
            "registration_number": "CPCB-KA-2026-88",
            "address": "Plot 42, Peenya Phase 2",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560058",
            "latitude": "13.028500",
            "longitude": "77.519700",
            "service_categories": ["Laptops", "Mobile phones"],
            "service_pincodes": ["560058", "560001"],
            "certification_authority": "CPCB",
        },
    )
    assert reg_res.status_code == 201
    reg_body = reg_res.json()
    recycler_id = reg_body["recycler"]["id"]
    recycler_token = reg_body["access_token"]
    assert recycler_token

    # Public detail must NOT expose confidential business info or claim verification/certification yet
    public_view = client.get(f"/api/v1/recyclers/{recycler_id}").json()
    assert public_view["is_verified"] is False
    assert public_view["is_government_certified"] is False
    assert public_view["certification_badge"] == "Unverified Business"
    assert "registration_number" not in public_view
    assert "registration_document_url" not in public_view
    assert "verification_notes" not in public_view

    # Admin CANNOT approve before registration document evidence is uploaded
    no_doc_approve = client.put(
        f"/api/v1/admin/recyclers/{recycler_id}/approve",
        headers=_headers(admin_token),
    )
    assert no_doc_approve.status_code == 400

    # Document validation rejects spoofed bytes & oversized payloads
    spoof_res = client.post(
        "/api/v1/recyclers/verification",
        headers=_headers(recycler_token),
        files={"file": ("fake.pdf", BytesIO(b"not-a-pdf"), "application/pdf")},
    )
    assert spoof_res.status_code == 400

    big_pdf = client.post(
        "/api/v1/recyclers/verification",
        headers=_headers(recycler_token),
        files={"file": ("big.pdf", BytesIO(b"%PDF-1.4\n" + b"0" * 3000), "application/pdf")},
    )
    assert big_pdf.status_code == 400

    # Valid PDF upload submits verification request & stores file in isolated private storage
    valid_pdf = b"%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF"
    submit_res = client.post(
        "/api/v1/recyclers/verification",
        headers=_headers(recycler_token),
        files={"file": ("cpcb_license.pdf", BytesIO(valid_pdf), "application/pdf")},
        data={"certification_authority": "CPCB", "notes": "Valid through 2029"},
    )
    assert submit_res.status_code == 200
    assert submit_res.json()["verification_status"] == "under_review"
    assert submit_res.json()["registration_document_url"].startswith(
        f"private://recyclers/{recycler_id}/"
    )
    assert submit_res.json()["is_verified"] is False
    assert submit_res.json()["is_government_certified"] is False

    # Non-admin blocked from approving
    assert (
        client.put(
            f"/api/v1/admin/recyclers/{recycler_id}/approve",
            headers=_headers(recycler_token),
        ).status_code
        == 403
    )

    # Admin rejects first -> status becomes rejected with audit note
    rej = client.put(
        f"/api/v1/admin/recyclers/{recycler_id}/reject",
        headers=_headers(admin_token),
        json={"reason": "Please attach clear Annex-II page."},
    )
    assert rej.status_code == 200
    assert rej.json()["verification_status"] == "rejected"
    assert rej.json()["is_verified"] is False

    # Re-upload & Admin approves -> verified & government certified flags turn True
    assert (
        client.post(
            "/api/v1/recyclers/verification",
            headers=_headers(recycler_token),
            files={"file": ("cpcb_license_full.pdf", BytesIO(valid_pdf), "application/pdf")},
        ).status_code
        == 200
    )
    app_res = client.put(
        f"/api/v1/admin/recyclers/{recycler_id}/approve",
        headers=_headers(admin_token),
        json={"notes": "CPCB license verified."},
    )
    assert app_res.status_code == 200
    approved = app_res.json()
    assert approved["verification_status"] == "verified"
    assert approved["is_verified"] is True
    assert approved["is_government_certified"] is True
    assert approved["certification_badge"] == "Verified (CPCB)"

    # Public detail now reflects verified badge while still hiding registration_number/docs
    public_verified = client.get(f"/api/v1/recyclers/{recycler_id}").json()
    assert public_verified["is_verified"] is True
    assert public_verified["is_government_certified"] is True
    assert "registration_number" not in public_verified
    assert "registration_document_url" not in public_verified

    # Changing certification_authority via profile update clears verified status for re-review
    upd = client.put(
        "/api/v1/recyclers/profile",
        headers=_headers(recycler_token),
        json={"certification_authority": "KSPCB", "operating_hours": "Mon-Sat 9am-6pm"},
    )
    assert upd.status_code == 200
    assert upd.json()["verification_status"] == "not_submitted"
    assert upd.json()["is_government_certified"] is False


def test_search_nearby_recyclers_processing_activities_and_reviews(
    client: TestClient, db_session: Session, tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "PRIVATE_DOCUMENT_DIR", str(tmp_path / "private_docs"))
    admin_token = _seed_admin_token(client, db_session)

    # Recycler 1: Bengaluru central (verified)
    r1 = client.post(
        "/api/v1/recyclers/register",
        json={
            "full_name": "Central Ops",
            "email": "r1@example.com",
            "password": PASS,
            "business_name": "Bengaluru Central Recyclers",
            "registration_number": "REG-BLR-01",
            "address": "10 MG Road, Bengaluru",
            "city": "Bengaluru",
            "pincode": "560001",
            "latitude": "12.975600",
            "longitude": "77.606600",
            "service_categories": ["Laptops", "Circuit boards"],
            "service_pincodes": ["560001", "560002"],
        },
    ).json()
    r1_id = r1["recycler"]["id"]
    r1_tok = r1["access_token"]
    client.post(
        "/api/v1/recyclers/verification",
        headers=_headers(r1_tok),
        files={"file": ("doc.pdf", BytesIO(b"%PDF-1.4\n%%EOF"), "application/pdf")},
    )
    client.put(f"/api/v1/admin/recyclers/{r1_id}/approve", headers=_headers(admin_token))

    # Recycler 2: Pune (unverified)
    client.post(
        "/api/v1/recyclers/register",
        json={
            "full_name": "Pune Ops",
            "email": "r2@example.com",
            "password": PASS,
            "business_name": "Pune Battery Handlers",
            "registration_number": "REG-PUN-02",
            "address": "20 FC Road, Pune",
            "city": "Pune",
            "pincode": "411004",
            "latitude": "18.520400",
            "longitude": "73.856700",
            "service_categories": ["Batteries"],
        },
    )

    # Filter by city, service_pincode, category, verified_only, and nearby coordinates
    assert client.get("/api/v1/recyclers?city=Bengaluru&pincode=560002").json()["total"] == 1
    assert client.get("/api/v1/recyclers?category=Batteries").json()["total"] == 1
    assert client.get("/api/v1/recyclers?verified_only=true").json()["total"] == 1

    nearby = client.get(
        "/api/v1/recyclers?latitude=12.9716&longitude=77.5946&radius_km=25"
    ).json()
    assert nearby["total"] == 1
    assert nearby["items"][0]["business_name"] == "Bengaluru Central Recyclers"
    assert nearby["items"][0]["distance_km"] is not None

    # Create seller listing -> r1 bids, seller accepts, creates order, completes it -> check processing activities
    seller_token = _register_user_token(
        client, email="seller.review@example.com", role="individual", name="Aarav Mehta"
    )
    listing_id = client.post(
        "/api/v1/listings",
        headers=_headers(seller_token),
        json={
            "category_name": "Laptops",
            "product_name": "ThinkPad T14",
            "condition": "refurbishable",
            "weight": "1.60",
            "quantity": 2,
            "pickup_address": "12 Church St, Bengaluru",
        },
    ).json()["id"]
    offer_id = client.post(
        "/api/v1/offers",
        headers=_headers(r1_tok),
        json={"listing_id": listing_id, "offered_price": "22000"},
    ).json()["id"]
    client.put(f"/api/v1/offers/{offer_id}/accept", headers=_headers(seller_token))
    order_id = client.post(
        "/api/v1/orders",
        headers=_headers(r1_tok),
        json={"offer_id": offer_id},
    ).json()["id"]
    for st in ("confirmed", "pickup_scheduled", "in_transit", "completed"):
        client.put(
            f"/api/v1/orders/{order_id}/status",
            headers=_headers(r1_tok),
            json={"order_status": st},
        )

    proc = client.get("/api/v1/recyclers/processing-activities", headers=_headers(r1_tok)).json()
    assert proc["stats"]["completed_orders"] == 1
    assert proc["stats"]["total_recycled_weight_kg"] == "3.20"
    assert proc["total"] == 1

    # Reviews: recycler cannot review self; customer reviews once, rating updates cleanly
    assert (
        client.post(
            "/api/v1/reviews",
            headers=_headers(r1_tok),
            json={"recycler_id": r1_id, "rating": 5, "comments": "Self review"},
        ).status_code
        == 400
    )

    rev = client.post(
        "/api/v1/reviews",
        headers=_headers(seller_token),
        json={"recycler_id": r1_id, "rating": 5, "comments": "Smooth pickup & prompt payout."},
    )
    assert rev.status_code == 201
    assert rev.json()["reviewer_name"] == "Aarav M."

    # Duplicate review blocked
    assert (
        client.post(
            "/api/v1/reviews",
            headers=_headers(seller_token),
            json={"recycler_id": r1_id, "rating": 4},
        ).status_code
        == 409
    )

    rev_list = client.get(f"/api/v1/reviews/{r1_id}").json()
    assert rev_list["average_rating"] == "5.00"
    assert rev_list["review_count"] == 1
    assert rev_list["total"] == 1
