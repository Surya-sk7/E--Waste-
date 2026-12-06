"""Foundation smoke tests for health check, Swagger docs, CORS, and error handling."""

from fastapi.testclient import TestClient


def test_root_endpoint(client: TestClient) -> None:
    response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["service"] == "EcoExchange AI API"
    assert body["health"] == "/api/health"
    assert body["docs"] == "/docs"


def test_api_health_endpoint(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "EcoExchange AI API"
    assert "database" in body
    assert body["database"]["connected"] is True
    assert body["database"]["status"] == "connected"


def test_swagger_docs_available(client: TestClient) -> None:
    docs_response = client.get("/docs")
    openapi_response = client.get("/openapi.json")
    assert docs_response.status_code == 200
    assert openapi_response.status_code == 200
    assert "/api/health" in openapi_response.json()["paths"]


def test_cors_allows_react_frontend(client: TestClient) -> None:
    response = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_structured_not_found_error(client: TestClient) -> None:
    response = client.get("/api/non-existent-route")
    assert response.status_code == 404
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "HTTP_ERROR"
