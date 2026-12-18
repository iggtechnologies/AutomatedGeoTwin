"""Generation job endpoints."""

from fastapi import APIRouter, BackgroundTasks, HTTPException, status

from app.schemas.job import JobCreateRequest, JobResponse
from app.services.job_store import job_store
from app.services.unified_geo import UnifiedGeographicDataset
from app.services.worker import execute_generation_job

router = APIRouter(prefix="/api/v1/jobs", tags=["jobs"])


@router.post("", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED, summary="Enqueue a generation job")
def create_generation_job(payload: JobCreateRequest, background_tasks: BackgroundTasks) -> JobResponse:
    job = job_store.create_job(payload)
    background_tasks.add_task(execute_generation_job, job_store, job.id, payload)
    return job


@router.get("", response_model=list[JobResponse], summary="List all generation jobs")
def list_generation_jobs() -> list[JobResponse]:
    return job_store.list_jobs()


@router.get("/{job_id}", response_model=JobResponse, summary="Get generation job status and logs")
def get_generation_job(job_id: str) -> JobResponse:
    job = job_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Generation job not found")
    return job


@router.get(
    "/{job_id}/dataset",
    response_model=UnifiedGeographicDataset,
    summary="Get validated unified geographic dataset (GeoJSON + terrain metadata) for a job",
)
def get_job_dataset(job_id: str) -> UnifiedGeographicDataset:
    job = job_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Generation job not found")
    dataset = job_store.get_dataset(job_id)
    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No geographic dataset available for this job yet.",
        )
    return dataset


@router.post("/{job_id}/retry", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED, summary="Retry a failed job")
def retry_generation_job(job_id: str, background_tasks: BackgroundTasks) -> JobResponse:
    result = job_store.prepare_retry(job_id)
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Generation job not found")
    updated_job, orig_payload = result
    background_tasks.add_task(execute_generation_job, job_store, updated_job.id, orig_payload)
    return updated_job
