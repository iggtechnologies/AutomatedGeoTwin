# Automated Generation Pipeline (17 Stages)

Both **Mode A (With Resources)** and **Mode B (Without Resources)** execute through a modular, observable 17-stage pipeline orchestrated by background workers.

## Pipeline Stages

| Stage | Name | Description |
| :--- | :--- | :--- |
| **1** | **Input Validation** | Validate uploaded files (GeoJSON schema, PDF readability, image MIME/EXIF) or Mode B location/bbox parameters. |
| **2** | **Geographic Data Ingestion** | Parse GeoJSON (Mode A) or query permitted OSM/Overpass providers within the confirmed AOI (Mode B). |
| **3** | **PDF Parsing & OCR** | Extract vector paths, scale bars, north arrows, legends, and text annotations from site plan PDFs using PyMuPDF + OCR. |
| **4** | **Image Metadata & Content Analysis** | Read EXIF GPS/orientation/focal length and classify reference photos (facade, street, aerial) via OpenCV/vision heuristics. |
| **5** | **Georeferencing** | Align non-georeferenced PDF vector/raster plans to real-world coordinates using control points or GeoJSON anchor features. |
| **6** | **Geographic Feature Extraction** | Normalize buildings, roads, pathways, water bodies, and green areas into typed spatial layers. |
| **7** | **Data Source Matching** | Reconcile overlapping features between user uploads (Mode A) and external providers (OSM), preserving source priority and provenance. |
| **8** | **Coordinate Alignment** | Reproject all layers into a local metric projected CRS (UTM) and compute the local 3D scene origin. |
| **9** | **Geometry Validation** | Repair invalid polygons (self-intersections, unclosed rings), snap near-coincident vertices, and log unresolvable geometry errors. |
| **10** | **Building Geometry Generation** | Extrude building footprints using verified heights, level-based estimates, or flagged fallback defaults; generate roof profiles where known. |
| **11** | **Terrain Generation** | Sample DEM/elevation rasters (or flat datum fallback with explicit warning if unavailable) and build a triangulated terrain mesh. |
| **12** | **Road & Pathway Generation** | Buffer road centerlines by lane/road-class width, drape onto terrain elevation, and generate carriageway/sidewalk ribbons. |
| **13** | **Material & Texture Assignment** | Assign PBR materials based on surface tags, building use, and reference image color/material cues (marked as `approximate_visual` when inferred). |
| **14** | **GLB/GLTF Export** | Assemble scene hierarchy (buildings, roads, terrain, metadata extras) and export standard `.glb` binary. |
| **15** | **Navigation Graph Generation** | Build a pedestrian/road connectivity graph for future spatial routing and analytics. |
| **16** | **Scene Optimization** | Merge static meshes by material, deduplicate vertices, apply Draco/meshopt compression where supported, and generate LODs. |
| **17** | **Quality Report Generation** | Compile the structured Accuracy & Coverage Report (verified vs. estimated counts, missing data, errors, overall quality category). |

## Phase 1 Implementation Note

In **Phase 1**, the backend implements the **job orchestration state machine** (`queued` -> `running` -> `completed` / `failed`) and stage-tracking contract. Pipeline stages 1–17 are registered as unimplemented stubs that transition cleanly and report honestly that Phase 1 does not yet execute geometry generation.
