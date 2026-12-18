"""Background job runner for Phase 1 & Phase 2 geographic data acquisition."""

import asyncio
from typing import Optional

from app.core.config import Settings, get_settings
from app.schemas.job import JobCreateRequest, ProcessingLogEntry, QualityReport
from app.services.cache_service import CacheService
from app.services.job_store import JobStore, utc_now
from app.services.postgis_repository import PostGISPersistenceError, PostGISRepository
from app.services.providers.aoi import AOIValidationError, validate_bbox
from app.services.providers.elevation import ElevationProvider, get_elevation_provider
from app.services.providers.geocoding import GeocodingError, GeocodingProvider, get_geocoding_provider
from app.services.providers.overpass import OSMProvider, OverpassError, OverpassOSMProvider
from app.services.unified_geo import build_unified_dataset


def _fail_job(store: JobStore, job_id: str, stage_label: str, stage_key: str, progress: int, message: str) -> None:
    store.update_job(
        job_id,
        status="failed",
        current_stage=f"Failed at {stage_label}",
        progress_percent=progress,
        error_message=message,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage=stage_key,
            level="error",
            message=message,
        ),
        completed=True,
    )


async def execute_generation_job(
    store: JobStore,
    job_id: str,
    payload: JobCreateRequest,
    step_delay: float = 0.02,
    *,
    settings: Optional[Settings] = None,
    geocoder: Optional[GeocodingProvider] = None,
    osm_provider: Optional[OSMProvider] = None,
    elevation_provider: Optional[ElevationProvider] = None,
    postgis_repo: Optional[PostGISRepository] = None,
) -> None:
    """Execute background job lifecycle. Never marks a job completed if a mandatory stage fails."""
    cfg = settings or get_settings()
    await asyncio.sleep(step_delay)

    if payload.simulate_failure:
        _fail_job(
            store,
            job_id,
            "Stage 1: Input Validation",
            "input_validation",
            10,
            "Simulated pipeline failure requested by client/test.",
        )
        return

    if payload.mode == "with_resources":
        await _run_with_resources_phase1(store, job_id, payload, step_delay)
        return

    await _run_without_resources_acquisition(
        store,
        job_id,
        payload,
        cfg,
        step_delay,
        geocoder=geocoder,
        osm_provider=osm_provider,
        elevation_provider=elevation_provider,
        postgis_repo=postgis_repo,
    )


async def _run_with_resources_phase1(
    store: JobStore,
    job_id: str,
    payload: JobCreateRequest,
    step_delay: float,
) -> None:
    store.update_job(
        job_id,
        status="running",
        current_stage="Stage 1: Input Validation",
        progress_percent=30,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="input_validation",
            level="info",
            message=f"Validating Mode A inputs for '{payload.project_name}'.",
        ),
    )
    await asyncio.sleep(step_delay)

    wr = payload.with_resources
    has_any = bool(wr and (wr.geojson_filename or wr.pdf_filename or len(wr.image_filenames) > 0))
    if not has_any:
        _fail_job(
            store,
            job_id,
            "Stage 1: Input Validation",
            "input_validation",
            30,
            "Mode A (With Resources) requires at least one GeoJSON, PDF, or reference image.",
        )
        return

    report = QualityReport(
        buildings_detected=0,
        buildings_with_known_heights=0,
        buildings_with_estimated_heights=0,
        road_coverage="Not evaluated (Mode A resource ingestion scheduled for Phase 3)",
        terrain_source_and_resolution="Not retrieved",
        image_source_coverage=f"{len(wr.image_filenames) if wr else 0} reference file(s) registered",
        missing_data=[
            "PDF parsing, OCR, and georeferencing (Phase 3)",
            "3D procedural geometry generation & GLB export (Phase 4)",
        ],
        processing_errors=[],
        overall_quality_category="Mode A Validated (Ingestion Pending Phase 3)",
    )
    store.update_job(
        job_id,
        status="completed",
        current_stage="Mode A Validation Complete",
        progress_percent=100,
        quality_report=report,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="complete",
            level="info",
            message="Mode A resources validated. No synthetic 3D model fabricated.",
        ),
        completed=True,
    )


async def _run_without_resources_acquisition(
    store: JobStore,
    job_id: str,
    payload: JobCreateRequest,
    cfg: Settings,
    step_delay: float,
    *,
    geocoder: Optional[GeocodingProvider],
    osm_provider: Optional[OSMProvider],
    elevation_provider: Optional[ElevationProvider],
    postgis_repo: Optional[PostGISRepository],
) -> None:
    cache = CacheService(cfg)
    geo_adapter = geocoder or get_geocoding_provider(cfg, cache)
    osm_adapter = osm_provider or OverpassOSMProvider(cfg, cache)
    elev_adapter = elevation_provider or get_elevation_provider(cfg, cache)
    db_repo = postgis_repo or PostGISRepository(cfg)

    wor = payload.without_resources
    if not wor or not wor.confirmed:
        _fail_job(
            store,
            job_id,
            "Stage 2: Boundary Resolution",
            "boundary_resolution",
            15,
            "Mode B (Without Resources) requires an explicit area confirmation before acquisition.",
        )
        return

    # Stage 1: Geocoding
    store.update_job(
        job_id,
        status="running",
        current_stage="Stage 1: Geocoding",
        progress_percent=12,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="geocoding",
            level="info",
            message=f"Resolving location '{wor.query}'.",
        ),
    )
    await asyncio.sleep(step_delay)

    bbox = wor.bbox
    location_label = wor.display_name or wor.query
    if not bbox:
        try:
            geo_res = await asyncio.to_thread(geo_adapter.search, wor.query, 5)
            if not geo_res.candidates:
                _fail_job(store, job_id, "Stage 1: Geocoding", "geocoding", 12, f"No location found for '{wor.query}'.")
                return
            chosen = geo_res.candidates[0]
            bbox = chosen.bbox
            location_label = chosen.display_name
        except GeocodingError as exc:
            _fail_job(store, job_id, "Stage 1: Geocoding", "geocoding", 12, str(exc))
            return

    # Stage 2: Boundary Resolution
    store.update_job(
        job_id,
        current_stage="Stage 2: Boundary Resolution",
        progress_percent=24,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="boundary_resolution",
            level="info",
            message=f"Validating AOI boundary {bbox} for '{location_label}'.",
        ),
    )
    await asyncio.sleep(step_delay)

    try:
        aoi = validate_bbox(
            bbox,
            min_area_km2=cfg.min_aoi_area_km2,
            max_area_km2=cfg.max_aoi_area_km2,
        )
    except AOIValidationError as exc:
        _fail_job(store, job_id, "Stage 2: Boundary Resolution", "boundary_resolution", 24, str(exc))
        return

    # Stage 3: Building Data Acquisition & Stage 4: Road Data Acquisition (via Overpass)
    store.update_job(
        job_id,
        current_stage="Stage 3: Building Data Acquisition",
        progress_percent=38,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="building_acquisition",
            level="info",
            message=f"Querying OSM Overpass for buildings in {aoi.area_km2:.4f} km² AOI ({aoi.utm_crs}).",
        ),
    )
    await asyncio.sleep(step_delay)

    try:
        osm_raw = await asyncio.to_thread(osm_adapter.fetch_area_features, aoi.bbox)
    except OverpassError as exc:
        _fail_job(store, job_id, "Stage 3: Building Data Acquisition", "building_acquisition", 38, str(exc))
        return

    store.update_job(
        job_id,
        current_stage="Stage 4: Road Data Acquisition",
        progress_percent=52,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="road_acquisition",
            level="info",
            message=(
                f"Retrieved {len(osm_raw.elements)} unique OSM elements "
                f"({'cached' if osm_raw.cached else 'live Overpass'})."
            ),
        ),
    )
    await asyncio.sleep(step_delay)

    # Stage 5: Terrain Acquisition
    store.update_job(
        job_id,
        current_stage="Stage 5: Terrain Acquisition",
        progress_percent=64,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="terrain_acquisition",
            level="info",
            message="Acquiring terrain & elevation metadata.",
        ),
    )
    await asyncio.sleep(step_delay)

    terrain = await asyncio.to_thread(elev_adapter.acquire_terrain, aoi.bbox)
    if terrain.status == "unavailable":
        store.update_job(
            job_id,
            log_entry=ProcessingLogEntry(
                timestamp=utc_now(),
                stage="terrain_acquisition",
                level="warning",
                message=f"Terrain unavailable: {terrain.detail}",
            ),
        )

    # Stage 6: Geometry Validation
    store.update_job(
        job_id,
        current_stage="Stage 6: Geometry Validation",
        progress_percent=76,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="geometry_validation",
            level="info",
            message=f"Validating geometries with Shapely & GeoPandas in {aoi.utm_crs}.",
        ),
    )
    await asyncio.sleep(step_delay)

    try:
        dataset = await asyncio.to_thread(
            build_unified_dataset,
            aoi_bbox=aoi.bbox,
            normalized_crs=aoi.utm_crs,
            osm_elements=osm_raw.elements,
            retrieved_at=osm_raw.retrieved_at,
            terrain=terrain,
        )
    except Exception as exc:
        _fail_job(store, job_id, "Stage 6: Geometry Validation", "geometry_validation", 76, f"Geometry validation failed: {exc}")
        return

    store.set_dataset(job_id, dataset)

    # Stage 7: PostGIS Persistence
    store.update_job(
        job_id,
        current_stage="Stage 7: PostGIS Persistence",
        progress_percent=88,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="postgis_persistence",
            level="info",
            message="Persisting validated spatial features to PostgreSQL/PostGIS.",
        ),
    )
    await asyncio.sleep(step_delay)

    job_record = store.get_job(job_id)
    project_id = job_record.project_id if job_record else job_id
    try:
        persisted_count = await asyncio.to_thread(
            db_repo.persist_dataset,
            project_id=project_id,
            project_name=payload.project_name,
            mode=payload.mode,
            location_label=location_label,
            job_id=job_id,
            dataset=dataset,
        )
    except PostGISPersistenceError as exc:
        _fail_job(store, job_id, "Stage 7: PostGIS Persistence", "postgis_persistence", 88, str(exc))
        return

    # Stage 8: Dataset Summary Generation
    stats = dataset.validation_stats
    missing_items: list[str] = []
    if stats.buildings_missing_heights > 0:
        missing_items.append(f"{stats.buildings_missing_heights} building(s) lack explicit height or level tags")
    if terrain.status == "unavailable":
        missing_items.append(f"Terrain elevation unavailable ({terrain.detail})")
    missing_items.append("3D mesh generation & GLB export (scheduled for Phase 4)")

    if stats.buildings_count == 0 and stats.roads_count == 0:
        quality_cat = "Incomplete (No OSM Buildings or Roads Found)"
    elif stats.buildings_with_known_heights > 0 and terrain.status == "available":
        quality_cat = "High (2D Vector + Partial Verified Heights + DEM)"
    else:
        quality_cat = "Moderate (2D Vector Acquired; Height/DEM Gaps)"

    report = QualityReport(
        buildings_detected=stats.buildings_count,
        buildings_with_known_heights=stats.buildings_with_known_heights,
        buildings_with_estimated_heights=stats.buildings_with_estimated_heights,
        road_coverage=f"{stats.roads_count} ways ({stats.pedestrian_paths_count} pedestrian), {stats.total_road_length_m:.1f} m",
        terrain_source_and_resolution=(
            f"{terrain.source_name} ({terrain.resolution_m}m, {terrain.min_elevation_m}–{terrain.max_elevation_m}m)"
            if terrain.status == "available"
            else f"Unavailable ({terrain.detail})"
        ),
        image_source_coverage="Not acquired in Phase 2 (scheduled for later phase)",
        missing_data=missing_items,
        processing_errors=[],
        overall_quality_category=quality_cat,
    )

    store.update_job(
        job_id,
        status="completed",
        current_stage="Stage 8: Dataset Summary Complete (2D Validated)",
        progress_percent=100,
        quality_report=report,
        log_entry=ProcessingLogEntry(
            timestamp=utc_now(),
            stage="dataset_summary",
            level="info",
            message=(
                f"Acquisition complete: {stats.buildings_count} buildings, {stats.roads_count} roads, "
                f"{persisted_count} features persisted to PostGIS."
            ),
        ),
        completed=True,
    )
