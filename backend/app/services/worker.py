"""Background job runner for Phase 1 generation jobs."""

import asyncio

from app.schemas.job import JobCreateRequest, ProcessingLogEntry, QualityReport
from app.services.job_store import JobStore, utc_now


async def execute_generation_job(store: JobStore, job_id: str, payload: JobCreateRequest, step_delay: float = 0.05) -> None:
    """
    Execute the Phase 1 background job lifecycle:
    queued -> running -> completed / failed.

    Does NOT fabricate a 3D model or accuracy percentage; honestly reports
    Phase 1 validation results and unimplemented pipeline stages.
    """
    await asyncio.sleep(step_delay)

    store.update_job(
        job_id,
        status="running",
        current_stage="Stage 1: Input Validation",
        progress_percent=25,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="input_validation",
            level="info",
            message=f"Validating {payload.mode} inputs for '{payload.project_name}'.",
        ),
    )

    await asyncio.sleep(step_delay)

    if payload.simulate_failure:
        store.update_job(
            job_id,
            status="failed",
            current_stage="Failed at Stage 1: Input Validation",
            progress_percent=25,
            error_message="Simulated pipeline failure requested by client/test.",
            log_entry=ProcessingLogEntry(
                timestamp=utc_now(),
                stage="input_validation",
                level="error",
                message="Job failed: simulated failure flag was set.",
            ),
            completed=True,
        )
        return

    # Validate mode-specific inputs honestly
    if payload.mode == "with_resources":
        wr = payload.with_resources
        has_any_resource = bool(
            wr and (wr.geojson_filename or wr.pdf_filename or len(wr.image_filenames) > 0)
        )
        if not has_any_resource:
            store.update_job(
                job_id,
                status="failed",
                current_stage="Failed at Stage 1: Input Validation",
                progress_percent=25,
                error_message="Mode A (With Resources) requires at least one GeoJSON, PDF, or reference image.",
                log_entry=ProcessingLogEntry(
                    timestamp=utc_now(),
                    stage="input_validation",
                    level="error",
                    message="Validation failed: no input resources were provided.",
                ),
                completed=True,
            )
            return

    if payload.mode == "without_resources":
        wor = payload.without_resources
        if not wor or not wor.confirmed:
            store.update_job(
                job_id,
                status="failed",
                current_stage="Failed at Stage 1: Input Validation",
                progress_percent=25,
                error_message="Mode B (Without Resources) requires an explicit area confirmation before running.",
                log_entry=ProcessingLogEntry(
                    timestamp=utc_now(),
                    stage="input_validation",
                    level="error",
                    message="Validation failed: area extent was not confirmed.",
                ),
                completed=True,
            )
            return

    store.update_job(
        job_id,
        status="running",
        current_stage="Stage 2: Pipeline Readiness Check",
        progress_percent=70,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="pipeline_check",
            level="warning",
            message=(
                "Inputs validated. Note: Geospatial ingestion, 3D geometry generation, "
                "and GLB export (Stages 2-16) are not yet implemented in Phase 1."
            ),
        ),
    )

    await asyncio.sleep(step_delay)

    report = QualityReport(
        buildings_detected=0,
        buildings_with_known_heights=0,
        buildings_with_estimated_heights=0,
        road_coverage="Not evaluated (Phase 1 foundation)",
        terrain_source_and_resolution="Not retrieved (Phase 1 foundation)",
        image_source_coverage=(
            f"{len(payload.with_resources.image_filenames)} reference file(s) registered"
            if payload.mode == "with_resources" and payload.with_resources
            else "Not retrieved (Phase 1 foundation)"
        ),
        missing_data=[
            "Geospatial feature ingestion (Phase 2)",
            "PDF parsing, OCR, and georeferencing (Phase 3)",
            "3D procedural geometry generation & GLB export (Phase 4)",
        ],
        processing_errors=[],
        overall_quality_category="Not Generated (Phase 1 Foundation)",
    )

    store.update_job(
        job_id,
        status="completed",
        current_stage="Phase 1 Validation Complete (No 3D Model Generated)",
        progress_percent=100,
        quality_report=report,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="complete",
            level="info",
            message="Job completed Phase 1 validation. No synthetic 3D model was fabricated.",
        ),
        completed=True,
    )
