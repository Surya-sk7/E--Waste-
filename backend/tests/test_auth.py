"""Authentication, JWT revocation, password lifecycle, and RBAC test suite."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.enums import AccountStatus, UserRole
from app.models.user import User

STRONG_PASS = "EcoPass!123"
NEW_PASS = "EcoPass!456"


def _register(
    client: TestClient,
    *,
    email: str,
    role: str = "individual",
    password: str = STRONG_PASS,
    full_name: str = "Test User",
):
    return client.post(
        "/api/v1/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": password,
            "role": role,
            "city": "Bengaluru",
        },
    )


def _login(client: TestClient, *, email: str, password: str = STRONG_PASS):
    return client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_register_login_me_and_no_password_leak(client: TestClient) -> None:
    reg_res = _register(client, email="seller@example.com", role="user")
    assert reg_res.status_code == 201
    reg_body = reg_res.json()
    assert reg_body["user"]["role"] == "individual"
    assert "hashed_password" not in reg_body["user"]
    assert "password" not in reg_body["user"]
    assert reg_body["dev_verification_token"]

    login_res = _login(client, email="seller@example.com")
    assert login_res.status_code == 200
    token_data = login_res.json()
    assert token_data["token_type"] == "bearer"
    assert "hashed_password" not in token_data["user"]

    me_res = client.get("/api/v1/auth/me", headers=_auth_header(token_data["access_token"]))
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "seller@example.com"


def test_admin_self_registration_is_blocked(client: TestClient) -> None:
    res = _register(client, email="hacker@example.com", role="admin")
    assert res.status_code == 422


def test_logout_revokes_token(client: TestClient) -> None:
    _register(client, email="recycler@example.com", role="recycler")
    token = _login(client, email="recycler@example.com").json()["access_token"]

    logout_res = client.post("/api/v1/auth/logout", headers=_auth_header(token))
    assert logout_res.status_code == 200

    me_after = client.get("/api/v1/auth/me", headers=_auth_header(token))
    assert me_after.status_code == 401


def test_change_password_invalidates_existing_tokens(client: TestClient) -> None:
    _register(client, email="business@example.com", role="business")
    token = _login(client, email="business@example.com").json()["access_token"]

    change_res = client.put(
        "/api/v1/auth/change-password",
        headers=_auth_header(token),
        json={"current_password": STRONG_PASS, "new_password": NEW_PASS},
    )
    assert change_res.status_code == 200

    # Old token should be rejected immediately
    assert client.get("/api/v1/auth/me", headers=_auth_header(token)).status_code == 401

    # Old password fails; new password works
    assert _login(client, email="business@example.com", password=STRONG_PASS).status_code == 401
    assert _login(client, email="business@example.com", password=NEW_PASS).status_code == 200


def test_forgot_reset_password_single_use(client: TestClient) -> None:
    _register(client, email="collector@example.com", role="collector")

    forgot_res = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "collector@example.com"},
    )
    assert forgot_res.status_code == 200
    reset_token = forgot_res.json()["dev_reset_token"]
    assert reset_token

    reset_res = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": NEW_PASS},
    )
    assert reset_res.status_code == 200

    # Reusing the same single-use token must fail
    reuse_res = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": "EcoPass!789"},
    )
    assert reuse_res.status_code == 400
    assert _login(client, email="collector@example.com", password=NEW_PASS).status_code == 200


def test_email_verification_flow(client: TestClient) -> None:
    reg_res = _register(client, email="verify@example.com")
    verify_token = reg_res.json()["dev_verification_token"]

    verify_res = client.post("/api/v1/auth/verify-email", json={"token": verify_token})
    assert verify_res.status_code == 200
    assert verify_res.json()["email_verified"] is True
    assert verify_res.json()["email_verified_at"] is not None


def test_rbac_admin_and_horizontal_access_protection(
    client: TestClient, db_session: Session
) -> None:
    admin = User(
        full_name="Platform Admin",
        email="admin@ecoexchange.ai",
        hashed_password=hash_password(STRONG_PASS),
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
    )
    db_session.add(admin)
    db_session.commit()

    user_a = _register(client, email="usera@example.com").json()["user"]
    user_b = _register(client, email="userb@example.com").json()["user"]

    user_a_token = _login(client, email="usera@example.com").json()["access_token"]
    admin_token = _login(client, email="admin@ecoexchange.ai").json()["access_token"]

    # Non-admin blocked from admin endpoints
    assert client.get("/api/v1/auth/users", headers=_auth_header(user_a_token)).status_code == 403

    # User A cannot read User B's private profile
    assert (
        client.get(
            f"/api/v1/auth/users/{user_b['id']}",
            headers=_auth_header(user_a_token),
        ).status_code
        == 403
    )

    # User A can read own profile; Admin can read anyone's profile and list all
    assert (
        client.get(
            f"/api/v1/auth/users/{user_a['id']}",
            headers=_auth_header(user_a_token),
        ).status_code
        == 200
    )
    assert client.get("/api/v1/auth/users", headers=_auth_header(admin_token)).status_code == 200

    # Admin suspends User A -> User A's existing JWT stops working and login fails
    suspend_res = client.patch(
        f"/api/v1/auth/users/{user_a['id']}/status",
        headers=_auth_header(admin_token),
        json={"account_status": "suspended", "reason": "Policy review"},
    )
    assert suspend_res.status_code == 200
    assert suspend_res.json()["account_status"] == "suspended"
    assert client.get("/api/v1/auth/me", headers=_auth_header(user_a_token)).status_code == 401
    assert _login(client, email="usera@example.com").status_code == 403

    # Admin reactivates User A -> login works again
    activate_res = client.patch(
        f"/api/v1/auth/users/{user_a['id']}/status",
        headers=_auth_header(admin_token),
        json={"account_status": "active"},
    )
    assert activate_res.status_code == 200
    assert _login(client, email="usera@example.com").status_code == 200


def test_login_rate_limiting_enforced(client: TestClient) -> None:
    _register(client, email="ratelimit@example.com")

    for _ in range(5):
        res = _login(client, email="ratelimit@example.com", password="WrongPassword!1")
        assert res.status_code == 401

    blocked = _login(client, email="ratelimit@example.com", password=STRONG_PASS)
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers
