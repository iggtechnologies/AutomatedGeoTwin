"""Health and readiness check schemas."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel


class DependencyCheck(BaseModel):
    status: Literal["ok", "unavailable"]
    detail: str


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    environment: str
    timestamp: datetime


class ReadinessResponse(BaseModel):
    status: Literal["ready", "degraded"]
    checks: dict[str, DependencyCheck]
    timestamp: datetime
