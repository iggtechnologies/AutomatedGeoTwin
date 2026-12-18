# System Architecture — GeoTwin 3D

## 1. Overview

GeoTwin 3D is designed as a decoupled, modular full-stack platform separating:
- **Admin Dashboard & 3D Viewer (Frontend)** — React, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, React Three Drei.
- **API & Orchestration Layer (Backend)** — Python, FastAPI, Pydantic v2.
- **Geospatial & Document Processing Engine** — GeoPandas, Shapely, PyProj, Rasterio, PyMuPDF, OCR, OpenCV (integrated in Phases 2–4).
- **3D Geometry & Export Engine** — Procedural geometry builders, Blender Python (`bpy`) headless integration where appropriate, GLB/GLTF export and mesh optimization (Phases 4–5).
- **Data & Infrastructure Layer** — PostgreSQL + PostGIS (spatial & relational persistence), Redis (job queue & state coordination), S3-compatible object storage (MinIO in local dev for uploads and generated `.glb` assets).

## 2. High-Level Component Diagram

```text
+-------------------------------------------------------------------+
|                     Admin Browser (React + R3F)                   |
|  - Mode A (With Resources)   - Mode B (Without Resources)         |
|  - Job Monitor & Logs        - Quality Report   - 3D Viewer Shell |
+---------------------------------+---------------------------------+
                                  | HTTP / REST (JSON)
                                  v
+-------------------------------------------------------------------+
|                        FastAPI Backend                            |
|  - Health Checks (/api/v1/health, /ready)                         |
|  - Projects API (/api/v1/projects)                                |
|  - Generation Jobs API (/api/v1/jobs)                             |
+--------+------------------------+------------------------+--------+
         |                        |                        |
         v                        v                        v
+-----------------+    +--------------------+    +------------------+
| PostgreSQL +    |    | Redis              |    | S3 / MinIO       |
| PostGIS         |    | - Job queue        |    | - GeoJSON / PDF  |
| - Projects      |    | - Progress/status  |    | - Reference imgs |
| - Jobs & Logs   |    | - Worker signaling |    | - Exported GLB   |
| - Spatial data  |    +---------+----------+    +------------------+
+-----------------+              |
                                 v
                  +------------------------------+
                  | Background Worker Process    |
                  | - Executes 17-stage pipeline |
                  | - Updates real job states    |
                  +------------------------------+
```

## 3. Technology Justification

| Layer | Technology | Role & Justification |
| :--- | :--- | :--- |
| **Frontend** | React, TypeScript, Vite | Fast, type-safe SPA development with strict contract alignment. |
| **Styling** | Tailwind CSS | Utility-first styling for a clean, responsive admin dashboard. |
| **3D Engine** | Three.js, React Three Fiber, Drei | Declarative WebGL/3D scene management for interactive GLB/GLTF inspection. |
| **Backend API** | Python, FastAPI | Async-capable REST API with automatic OpenAPI schema generation and Pydantic validation. |
| **Spatial DB** | PostgreSQL + PostGIS | Industry-standard relational + spatial storage with native CRS/geometry indexing. |
| **Queue/Cache** | Redis | Low-latency job queuing, worker coordination, and API response caching (respecting external rate limits). |
| **Object Store** | MinIO (S3-compatible) | Stores large binary artifacts (PDFs, images, GeoTIFF DEMs, exported `.glb` models) outside the DB. |
| **Geospatial** | GeoPandas, Shapely, PyProj, Rasterio | Vector geometry operations, CRS reprojection to local UTM/metric projections, and DEM raster sampling. |
| **Document/CV** | PyMuPDF, OCR, OpenCV | Extracts vector drawings, annotations, and raster images from site plan PDFs and reference photos. |
| **3D Generation** | Procedural Python / Blender (`bpy`) | Generates watertight building extrusions, terrain meshes, road ribbons, and exports optimized GLB/GLTF. |

## 4. Coordinate Reference System (CRS) Strategy

- **Storage & Exchange CRS:** `EPSG:4326` (WGS 84) for GeoJSON inputs, bounding boxes, and database geography/geometry interoperability.
- **Processing CRS:** Dynamically selected local projected metric CRS (e.g., appropriate UTM zone `EPSG:326xx` / `EPSG:327xx` based on centroid) via `PyProj` for all distance, area, buffering, extrusion, and terrain-meshing operations.
- **3D Scene CRS:** Local scene-centered Cartesian coordinates `(x, y, z)` in meters (origin at the project AOI centroid, Y-up for glTF/Three.js convention), with the exact georeference transform recorded in project metadata.

## 5. Unified Engine Principle

Both **Mode A (With Resources)** and **Mode B (Without Resources)** normalize their inputs into a unified intermediate representation (validated vector footprints, elevation grid, imagery metadata, and provenance records) before entering the shared geometry generation and GLB export stages.
