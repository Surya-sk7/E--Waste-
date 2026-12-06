"""Tests for e-waste listing CRUD, search, filtering, pagination, RBAC, and image uploads."""

from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import settings

PASS = "EcoPass!123"


def _create_user_and_token(
    client: TestClient,
    *,
    email: str,
    role: str = "individual",
    city: str = "Bengaluru",
    pincode: str = "560001",
) -> str:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": email.split("@")[0].title(),
            "email": email,
            "password": PASS,
            "role": role,
            "city": city,
            "state": "Karnataka",
            "pincode": pincode,
        },
    )
    assert reg.status_code == 201
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": PASS},
    )
    assert login.status_code == 200
    return login.json()["access_token"]


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_default_categories_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/listings/categories")
    assert res.status_code == 200
    names = {cat["category_name"] for cat in res.json()}
    assert {
        "Mobile phones",
        "Laptops",
        "Computers",
        "Batteries",
        "Televisions",
        "Printers",
        "Refrigerators",
        "Electronic accessories",
        "Circuit boards",
        "Other electronic waste",
    }.issubset(names)


def test_create_listing_requires_auth_and_blocks_data_uri(client: TestClient) -> None:
    anon_res = client.post(
        "/api/v1/listings",
        json={
            "category_name": "Laptops",
            "product_name": "ThinkPad X1",
            "condition": "refurbishable",
            "pickup_address": "12 MG Road, Bengaluru",
        },
    )
    assert anon_res.status_code == 401

    token = _create_user_and_token(client, email="seller1@example.com")
    bad_image_res = client.post(
        "/api/v1/listings",
        headers=_headers(token),
        json={
            "category_name": "Laptops",
            "product_name": "ThinkPad X1",
            "condition": "refurbishable",
            "pickup_address": "12 MG Road, Bengaluru",
            "image_url": "data:image/png;base64,iVBORw0KGgo=",
        },
    )
    assert bad_image_res.status_code == 422


def test_listing_crud_ownership_and_status_tracking(client: TestClient) -> None:
    owner_token = _create_user_and_token(client, email="owner@example.com")
    other_token = _create_user_and_token(client, email="other@example.com", role="business")

    # Create draft listing
    create_res = client.post(
        "/api/v1/listings",
        headers=_headers(owner_token),
        json={
            "category_name": "Mobile phones",
            "product_name": "iPhone 13 Pro",
            "brand": "Apple",
            "model": "A2483",
            "condition": "working",
            "quantity": 1,
            "estimated_price": "24000.00",
            "pickup_address": "42 Indiranagar, Bengaluru",
            "status": "draft",
        },
    )
    assert create_res.status_code == 201
    listing = create_res.json()
    listing_id = listing["id"]
    assert listing["status"] == "draft"
    assert listing["city"] == "Bengaluru"
    assert listing["pincode"] == "560001"

    # Draft is hidden from public listing detail & marketplace feed
    assert client.get(f"/api/v1/listings/{listing_id}").status_code == 404
    assert client.get(f"/api/v1/listings/{listing_id}", headers=_headers(other_token)).status_code == 403
    assert client.get("/api/v1/listings").json()["total"] == 0

    # Other user cannot update or delete owner's listing
    assert (
        client.put(
            f"/api/v1/listings/{listing_id}",
            headers=_headers(other_token),
            json={"product_name": "Hijacked Listing"},
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"/api/v1/listings/{listing_id}",
            headers=_headers(other_token),
        ).status_code
        == 403
    )

    # Owner activates and tracks statuses
    for next_status in ("active", "under_offer", "pickup_scheduled", "sold", "completed"):
        upd_res = client.put(
            f"/api/v1/listings/{listing_id}",
            headers=_headers(owner_token),
            json={"status": next_status},
        )
        assert upd_res.status_code == 200
        assert upd_res.json()["status"] == next_status

    # Create another active listing and test soft deactivation + permanent delete
    second_id = client.post(
        "/api/v1/listings",
        headers=_headers(owner_token),
        json={
            "category_name": "Printers",
            "product_name": "HP LaserJet Pro",
            "brand": "HP",
            "condition": "parts_only",
            "estimated_price": "1500.00",
            "pickup_address": "42 Indiranagar, Bengaluru",
            "status": "active",
        },
    ).json()["id"]

    deact_res = client.delete(f"/api/v1/listings/{second_id}", headers=_headers(owner_token))
    assert deact_res.status_code == 200
    assert deact_res.json()["status"] == "cancelled"

    perm_res = client.delete(
        f"/api/v1/listings/{second_id}?permanent=true",
        headers=_headers(owner_token),
    )
    assert perm_res.status_code == 200
    assert perm_res.json()["status"] == "deleted"


def test_search_filters_sorting_pagination_and_my_listings(client: TestClient) -> None:
    token_a = _create_user_and_token(
        client, email="alpha@example.com", city="Bengaluru", pincode="560001"
    )
    token_b = _create_user_and_token(
        client, email="beta@example.com", city="Pune", pincode="411001"
    )

    samples = [
        (token_a, "Laptops", "Dell Latitude 7420", "Dell", "refurbishable", "12000", "Bengaluru", "560001", "active"),
        (token_a, "Laptops", "Apple MacBook Air M1", "Apple", "working", "35000", "Bengaluru", "560002", "active"),
        (token_b, "Circuit boards", "Server Motherboard Lot", "Supermicro", "scrap", "4500", "Pune", "411001", "active"),
        (token_a, "Batteries", "UPS Lithium Pack", "APC", "parts_only", "2000", "Bengaluru", "560001", "draft"),
    ]
    for tok, cat, name, brand, cond, price, city, pin, st in samples:
        res = client.post(
            "/api/v1/listings",
            headers=_headers(tok),
            json={
                "category_name": cat,
                "product_name": name,
                "brand": brand,
                "condition": cond,
                "estimated_price": price,
                "pickup_address": f"100 Main St, {city}",
                "city": city,
                "pincode": pin,
                "status": st,
            },
        )
        assert res.status_code == 201

    # Public feed shows only 3 active listings
    all_active = client.get("/api/v1/listings?sort_by=price_asc")
    assert all_active.status_code == 200
    data = all_active.json()
    assert data["total"] == 3
    assert [item["product_name"] for item in data["items"]] == [
        "Server Motherboard Lot",
        "Dell Latitude 7420",
        "Apple MacBook Air M1",
    ]

    # Search & attribute filters
    assert client.get("/api/v1/listings?search=Latitude").json()["total"] == 1
    assert client.get("/api/v1/listings?category=Circuit").json()["total"] == 1
    assert client.get("/api/v1/listings?brand=Apple").json()["total"] == 1
    assert client.get("/api/v1/listings?condition=refurbishable").json()["total"] == 1
    assert client.get("/api/v1/listings?location=Pune&pincode=411001").json()["total"] == 1

    # Pagination
    paged = client.get("/api/v1/listings?sort_by=price_desc&page=2&page_size=2").json()
    assert paged["total"] == 3
    assert paged["total_pages"] == 2
    assert len(paged["items"]) == 1
    assert paged["items"][0]["product_name"] == "Server Motherboard Lot"

    # My listings returns both active and draft listings owned by token_a
    mine = client.get("/api/v1/listings/my-listings", headers=_headers(token_a)).json()
    assert mine["total"] == 3
    mine_drafts = client.get(
        "/api/v1/listings/my-listings?status=draft", headers=_headers(token_a)
    ).json()
    assert mine_drafts["total"] == 1


def test_listing_image_upload_validation_and_storage(
    client: TestClient, tmp_path: Path, monkeypatch
) -> None:
    monkeypatch.setattr(settings, "LOCAL_UPLOAD_DIR", str(tmp_path))
    monkeypatch.setattr(settings, "MAX_IMAGE_UPLOAD_BYTES", 1024)

    owner_token = _create_user_and_token(client, email="uploader@example.com")
    other_token = _create_user_and_token(client, email="stranger@example.com")

    listing_id = client.post(
        "/api/v1/listings",
        headers=_headers(owner_token),
        json={
            "category_name": "Televisions",
            "product_name": "Sony Bravia 55 OLED",
            "condition": "refurbishable",
            "pickup_address": "10 Residency Road, Bengaluru",
        },
    ).json()["id"]

    # Minimal valid PNG header + payload
    valid_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32

    # Non-owner blocked
    forbidden = client.post(
        f"/api/v1/listings/{listing_id}/image",
        headers=_headers(other_token),
        files={"file": ("tv.png", BytesIO(valid_png), "image/png")},
    )
    assert forbidden.status_code == 403

    # Spoofed/corrupt bytes rejected
    spoofed = client.post(
        f"/api/v1/listings/{listing_id}/image",
        headers=_headers(owner_token),
        files={"file": ("evil.png", BytesIO(b"<script>alert(1)</script>"), "image/png")},
    )
    assert spoofed.status_code == 400

    # Oversized file rejected
    oversized = client.post(
        f"/api/v1/listings/{listing_id}/image",
        headers=_headers(owner_token),
        files={"file": ("big.png", BytesIO(b"\x89PNG\r\n\x1a\n" + b"A" * 2000), "image/png")},
    )
    assert oversized.status_code == 400

    # Valid upload succeeds and saves file outside PostgreSQL
    ok = client.post(
        f"/api/v1/listings/{listing_id}/image",
        headers=_headers(owner_token),
        files={"file": ("tv.png", BytesIO(valid_png), "image/png")},
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["uploaded_url"].startswith(f"/uploads/listings/{listing_id}/")
    assert body["image_url"] == body["uploaded_url"]
    assert len(list((tmp_path / "listings" / listing_id).glob("*.png"))) == 1
