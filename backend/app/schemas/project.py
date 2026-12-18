"""Project schemas."""

from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


GenerationMode = Literal["with_resources", "without_resources"]


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    mode: GenerationMode
    location_label: Optional[str] = Field(default=None, max_length=200)


class ProjectSummary(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    mode: GenerationMode
    location_label: Optional[str] = None
    latest_job_id: Optional[str] = None
    latest_job_status: Optional[str] = None
    created_at: datetime
    updated_at: datetime
