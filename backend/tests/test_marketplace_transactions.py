"""End-to-end tests for marketplace discovery, offer workflow, and transactional orders."""

from fastapi.testclient import TestClient

PASS = "EcoPass!123"


def _register_and_login(
    client: TestClient,
    *,
    full_name: str,
    email: str,
    role: str,
    city: str = "Bengaluru",
    pincode: str = "560001",
) -> dict[str, str]:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "phone_number": f"+91{abs(hash(email)) % 9000000000 + 1000000000}",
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
    body = login.json()
    return {"token": body["access_token"], "user_id": body["user"]["id"]}


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _create_listing(client: TestClient, token: str, **overrides) -> dict:
    payload = {
        "category_name": "Laptops",
        "product_name": "Dell XPS 15",
        "brand": "Dell",
        "condition": "refurbishable",
        "estimated_price": "18000.00",
        "pickup_address": "221B Residency Road, Secret Apt 9",
        "city": "Bengaluru",
        "pincode": "560001",
        "status": "active",
    }
    payload.update(overrides)
    res = client.post("/api/v1/listings", headers=_headers(token), json=payload)
    assert res.status_code == 201
    return res.json()


def test_marketplace_filters_and_seller_privacy(client: TestClient) -> None:
    ind_seller = _register_and_login(
        client,
        full_name="Aarav Mehta",
        email="aarav.seller@example.com",
        role="individual",
    )
    recycler = _register_and_login(
        client,
        full_name="EcoRecycle Pvt Ltd",
        email="buyer@ecorecycle.example.com",
        role="recycler",
    )

    _create_listing(client, ind_seller["token"], product_name="Dell XPS 15", estimated_price="18000")
    _create_listing(
        client,
        ind_seller["token"],
        category_name="Batteries",
        product_name="UPS Lithium Pack",
        condition="scrap",
        estimated_price="3000",
        city="Mysuru",
        pincode="570001",
    )
    _create_listing(client, ind_seller["token"], product_name="Hidden Draft", status="draft")

    res = client.get(
        "/api/v1/marketplace?category=Laptops&location=Bengaluru&condition=refurbishable&min_price=10000&max_price=25000",
        headers=_headers(recycler["token"]),
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 1
    card = body["items"][0]

    # Verify strict privacy rules on marketplace view
    assert card["seller"]["display_name"] == "Aarav M."
    assert card["seller"]["city"] == "Bengaluru"
    assert "email" not in card["seller"]
    assert "phone_number" not in card["seller"]
    assert "pickup_address" not in card


def test_offer_rbac_duplicates_withdraw_reject_and_history(client: TestClient) -> None:
    seller = _register_and_login(
        client,
        full_name="Priya Nair",
        email="priya@example.com",
        role="individual",
    )
    recycler = _register_and_login(
        client,
        full_name="GreenCycle Recyclers",
        email="bidder1@example.com",
        role="recycler",
    )
    business = _register_and_login(
        client,
        full_name="Metro Refurbishers",
        email="bidder2@example.com",
        role="business",
    )
    collector = _register_and_login(
        client,
        full_name="Field Collector",
        email="collector@example.com",
        role="collector",
    )

    listing = _create_listing(client, seller["token"])
    listing_id = listing["id"]

    # Collector & individual sellers cannot submit buyer offers; business cannot bid on own listing
    assert (
        client.post(
            "/api/v1/offers",
            headers=_headers(collector["token"]),
            json={"listing_id": listing_id, "offered_price": "15000"},
        ).status_code
        == 403
    )
    biz_listing = _create_listing(client, business["token"], product_name="Office Printer")
    assert (
        client.post(
            "/api/v1/offers",
            headers=_headers(business["token"]),
            json={"listing_id": biz_listing["id"], "offered_price": "4000"},
        ).status_code
        == 400
    )

    # Recycler submits offer -> listing transitions to under_offer
    offer1 = client.post(
        "/api/v1/offers",
        headers=_headers(recycler["token"]),
        json={"listing_id": listing_id, "offered_price": "16500", "message": "Can pick up tomorrow"},
    )
    assert offer1.status_code == 201
    offer1_id = offer1.json()["id"]
    assert client.get(f"/api/v1/listings/{listing_id}").json()["status"] == "under_offer"

    # Duplicate pending offer by same buyer is prevented
    dup = client.post(
        "/api/v1/offers",
        headers=_headers(recycler["token"]),
        json={"listing_id": listing_id, "offered_price": "17000"},
    )
    assert dup.status_code == 409

    # Buyer withdraws pending offer -> listing reverts to active
    wd = client.put(f"/api/v1/offers/{offer1_id}/withdraw", headers=_headers(recycler["token"]))
    assert wd.status_code == 200
    assert wd.json()["offer_status"] == "withdrawn"
    assert client.get(f"/api/v1/listings/{listing_id}").json()["status"] == "active"

    # Buyer can submit a new offer after withdrawal and non-owner cannot reject it
    offer2 = client.post(
        "/api/v1/offers",
        headers=_headers(recycler["token"]),
        json={"listing_id": listing_id, "offered_price": "17500"},
    )
    assert offer2.status_code == 201
    offer2_id = offer2.json()["id"]

    assert (
        client.put(
            f"/api/v1/offers/{offer2_id}/reject",
            headers=_headers(business["token"]),
        ).status_code
        == 403
    )

    rej = client.put(
        f"/api/v1/offers/{offer2_id}/reject",
        headers=_headers(seller["token"]),
        json={"reason": "Price too low"},
    )
    assert rej.status_code == 200
    assert rej.json()["offer_status"] == "rejected"
    assert client.get(f"/api/v1/listings/{listing_id}").json()["status"] == "active"

    # Offer history preserves withdrawn and rejected offers
    sent_history = client.get("/api/v1/offers/sent", headers=_headers(recycler["token"])).json()
    received_history = client.get("/api/v1/offers/received", headers=_headers(seller["token"])).json()
    assert sent_history["total"] == 2
    assert received_history["total"] == 2


def test_accept_competing_offers_create_order_and_cancellation_rules(client: TestClient) -> None:
    seller = _register_and_login(
        client,
        full_name="Rohan Verma",
        email="rohan@example.com",
        role="individual",
    )
    recycler = _register_and_login(
        client,
        full_name="GreenCycle Recyclers",
        email="recycler.win@example.com",
        role="recycler",
    )
    business = _register_and_login(
        client,
        full_name="TechReuse Corp",
        email="biz.lose@example.com",
        role="business",
    )
    outsider = _register_and_login(
        client,
        full_name="Outsider Corp",
        email="outsider@example.com",
        role="business",
    )

    listing = _create_listing(client, seller["token"])
    listing_id = listing["id"]

    win_offer_id = client.post(
        "/api/v1/offers",
        headers=_headers(recycler["token"]),
        json={"listing_id": listing_id, "offered_price": "19000"},
    ).json()["id"]
    lose_offer_id = client.post(
        "/api/v1/offers",
        headers=_headers(business["token"]),
        json={"listing_id": listing_id, "offered_price": "15500"},
    ).json()["id"]

    # Cannot create order before offer is accepted
    premature = client.post(
        "/api/v1/orders",
        headers=_headers(seller["token"]),
        json={"offer_id": win_offer_id},
    )
    assert premature.status_code == 400

    # Seller accepts winning offer -> auto-rejects losing offer & updates listing to accepted
    acc = client.put(f"/api/v1/offers/{win_offer_id}/accept", headers=_headers(seller["token"]))
    assert acc.status_code == 200
    assert acc.json()["offer_status"] == "accepted"

    loser_history = client.get("/api/v1/offers/sent", headers=_headers(business["token"])).json()
    assert loser_history["items"][0]["id"] == lose_offer_id
    assert loser_history["items"][0]["offer_status"] == "rejected"

    # Outsider cannot create or inspect order
    assert (
        client.post(
            "/api/v1/orders",
            headers=_headers(outsider["token"]),
            json={"offer_id": win_offer_id},
        ).status_code
        == 403
    )

    # Create order from accepted offer
    order_res = client.post(
        "/api/v1/orders",
        headers=_headers(recycler["token"]),
        json={"offer_id": win_offer_id, "notes": "Pickup scheduled slot morning"},
    )
    assert order_res.status_code == 201
    order = order_res.json()
    order_id = order["id"]
    assert order["order_status"] == "pending"
    assert order["agreed_price"] == "19000.00"
    assert order["listing"]["status"] == "sold"
    assert order["listing"]["pickup_address"] == "221B Residency Road, Secret Apt 9"

    # Second order attempt for the same listing fails
    dup_order = client.post(
        "/api/v1/orders",
        headers=_headers(seller["token"]),
        json={"offer_id": win_offer_id},
    )
    assert dup_order.status_code == 409

    # Outsider cannot view order detail
    assert (
        client.get(f"/api/v1/orders/{order_id}", headers=_headers(outsider["token"])).status_code
        == 403
    )

    # Advance through lifecycle and test cancellation rule after transit
    for next_status in ("confirmed", "pickup_scheduled", "in_transit"):
        upd = client.put(
            f"/api/v1/orders/{order_id}/status",
            headers=_headers(recycler["token"]),
            json={"order_status": next_status},
        )
        assert upd.status_code == 200
        assert upd.json()["order_status"] == next_status

    # Cannot cancel once in_transit
    bad_cancel = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers=_headers(seller["token"]),
        json={"order_status": "cancelled", "reason": "Too late"},
    )
    assert bad_cancel.status_code == 400

    # Complete the order
    comp = client.put(
        f"/api/v1/orders/{order_id}/status",
        headers=_headers(recycler["token"]),
        json={"order_status": "completed", "payment_status": "paid"},
    )
    assert comp.status_code == 200
    assert comp.json()["order_status"] == "completed"
    assert comp.json()["listing"]["status"] == "completed"

    # Also verify cancellation prior to transit unlocks relisting while preserving history
    second_listing = _create_listing(client, seller["token"], product_name="Spare Monitor")
    o2_offer = client.post(
        "/api/v1/offers",
        headers=_headers(business["token"]),
        json={"listing_id": second_listing["id"], "offered_price": "6000"},
    ).json()["id"]
    client.put(f"/api/v1/offers/{o2_offer}/accept", headers=_headers(seller["token"]))
    o2_id = client.post(
        "/api/v1/orders",
        headers=_headers(business["token"]),
        json={"offer_id": o2_offer},
    ).json()["id"]

    cancelled = client.put(
        f"/api/v1/orders/{o2_id}/status",
        headers=_headers(seller["token"]),
        json={"order_status": "cancelled", "reason": "Buyer rescheduled indefinitely"},
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["order_status"] == "cancelled"
    assert cancelled.json()["listing"]["status"] == "active"

    # Old expired offer cannot be reused to create a duplicate order
    assert (
        client.post(
            "/api/v1/orders",
            headers=_headers(business["token"]),
            json={"offer_id": o2_offer},
        ).status_code
        == 400
    )

    # Transaction history retains both orders for seller
    seller_orders = client.get("/api/v1/orders", headers=_headers(seller["token"])).json()
    assert seller_orders["total"] == 2
