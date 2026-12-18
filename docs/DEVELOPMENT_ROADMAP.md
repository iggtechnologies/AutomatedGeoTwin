# Development Roadmap — GeoTwin 3D

## Phase 1 — Foundation & Architecture (Current)
- Repository structure and engineering documentation (`ARCHITECTURE.md`, `DATA_SOURCES.md`, `GENERATION_PIPELINE.md`, `ACCURACY_AND_VALIDATION.md`).
- Shared frontend/backend API contracts.
- FastAPI backend with health checks, project endpoints, and real background generation job state machine (`queued` -> `running` -> `completed` / `failed`).
- PostgreSQL + PostGIS, Redis, and MinIO Docker Compose setup.
- React + TypeScript + Tailwind CSS admin dashboard (Mode A & Mode B forms, job status, logs, quality report view) and Three.js / R3F 3D viewer shell.
- Automated backend and frontend foundation tests.

## Phase 2 — Data Ingestion & Providers (Mode A & Mode B)
- File upload handling to S3/MinIO (GeoJSON, PDF, images).
- GeoJSON validation, CRS detection, and PostGIS persistence.
- Mode B geocoding adapter (Nominatim/configurable) and Overpass API adapter with Redis rate-limit caching.
- Copernicus DEM / SRTM elevation raster ingestion via Rasterio.

## Phase 3 — PDF Parsing, OCR & Georeferencing
- PyMuPDF vector/raster extraction from site plan PDFs.
- OCR integration for building labels, height annotations, and scale bars.
- Semi-automatic / control-point georeferencing with PyProj.
- Image EXIF extraction and visual material/color analysis with OpenCV.

## Phase 4 — 3D Geometry Generation & GLB Export
- Local UTM projection and geometry repair (Shapely).
- Procedural building extrusion, roof generation, road/pathway draping, and terrain meshing.
- Headless Blender (`bpy`) / trimesh / pygltflib pipeline for PBR material assignment, mesh optimization, and `.glb` export.
- Real-time loading of generated `.glb` models in the Three.js / R3F viewer.

## Phase 5 — Accuracy Reporting, Navigation & Hardening
- Full Quality Report computation with feature-level confidence tagging.
- Pedestrian/road navigation graph export.
- Production hardening, authentication/RBAC for admin users, and CI/CD pipelines.
