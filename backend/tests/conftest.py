"""Shared pytest fixtures for GeoTwin 3D backend tests."""

from fastapi.testclient import TestClient
import pytest

from app.main import app
from app.services.job_store import job_store


@pytest.fixture(autouse=True)
def reset_store():
    job_store.clear()
    yield
    job_store.clear()


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)
