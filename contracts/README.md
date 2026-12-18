# GeoTwin 3D — Frontend/Backend API Contracts (Phase 1)

All endpoints are served under `/api/v1` and return JSON. FastAPI automatically serves the live OpenAPI 3.1 specification at `/openapi.json` and interactive docs at `/docs`.

## 1. Health Endpoints

- `GET /api/v1/health` — Liveness probe. Returns service name, version, environment, and UTC timestamp.
- `GET /api/v1/health/ready` — Readiness probe. Checks PostgreSQL/PostGIS and Redis connectivity and reports real dependency status (`ok` | `degraded` | `unavailable`).

## 2. Projects Endpoints

- `GET /api/v1/projects` — List existing digital twin projects.
- `POST /api/v1/projects` — Create a project record.
- `GET /api/v1/projects/{project_id}` — Get project details and associated jobs.

## 3. Generation Jobs Endpoints

- `POST /api/v1/jobs` — Create and enqueue a generation job (`202 Accepted`).
  - `mode`: `"with_resources"` | `"without_resources"`
  - `project_name`: string
  - `with_resources`: `{ geojson_filename, pdf_filename, image_filenames[] }` (optional)
  - `without_resources`: `{ query, display_name, bbox: [minLon, minLat, maxLon, maxLat], confirmed: boolean }` (optional)
  - `simulate_failure`: boolean (optional, for testing failure state transitions)
- `GET /api/v1/jobs` — List all generation jobs (newest first).
- `GET /api/v1/jobs/{job_id}` — Retrieve job status (`queued` | `running` | `completed` | `failed`), current stage, progress, structured processing logs, and quality report (when available).

## 4. Type Alignment

- Backend Pydantic schemas: `backend/app/schemas/`
- Frontend TypeScript types: `frontend/src/types/api.ts`
