"""Health and readiness endpoint tests."""

from fastapi.testclient import TestClient


def test_health_endpoint_returns_ok(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "GeoTwin 3D"
    assert "version" in data
    assert "timestamp" in data


def test_readiness_endpoint_reports_checks(client: TestClient) -> None:
    response = client.get("/api/v1/health/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("ready", "degraded")
    assert "database" in data["checks"]
    assert "redis" in data["checks"]
    assert data["checks"]["database"]["status"] in ("ok", "unavailable")
    assert data["checks"]["redis"]["status"] in ("ok", "unavailable")
