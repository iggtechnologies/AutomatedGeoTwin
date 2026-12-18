"""Project management endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.schemas.project import ProjectCreate, ProjectSummary
from app.services.job_store import job_store

router = APIRouter(prefix="/api/v1/projects", tags=["projects"])


@router.get("", response_model=list[ProjectSummary], summary="List all projects")
def list_projects() -> list[ProjectSummary]:
    return job_store.list_projects()


@router.post("", response_model=ProjectSummary, status_code=status.HTTP_201_CREATED, summary="Create a project")
def create_project(payload: ProjectCreate) -> ProjectSummary:
    return job_store.create_project(payload)


@router.get("/{project_id}", response_model=ProjectSummary, summary="Get project by ID")
def get_project(project_id: str) -> ProjectSummary:
    project = job_store.get_project(project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project
