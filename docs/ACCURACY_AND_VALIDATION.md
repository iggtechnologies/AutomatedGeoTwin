# Accuracy & Validation Framework

GeoTwin 3D is built on **engineering honesty**: a digital twin is only useful if consumers know which parts are measured and which parts are inferred.

## 1. Feature Confidence Tiers

Every generated 3D element and dataset attribute is tagged with one of four tiers:

1. **`source_verified`**  
   Derived directly from authoritative measurements or explicit source attributes (e.g., surveyed GeoJSON with measured building height, LiDAR DSM, or explicit OSM `height` tag with verified provenance).
2. **`estimated`**  
   Computed using deterministic heuristics or indirect attributes (e.g., `building:levels * 3.0m`, road width inferred from `highway=residential`, or footprints traced from georeferenced PDF plans without survey control).
3. **`approximate_visual`**  
   Visual appearance details inferred for rendering without geometric certainty (e.g., facade color/material sampled from reference photographs, procedural roof types, generic window/tree placement).
4. **`missing`**  
   Required data that could not be retrieved or resolved from any permitted source (e.g., no elevation data available, no reference imagery, or zero building footprints in the AOI).

## 2. Quality Report Schema

Every completed (or partially completed) generation job produces a structured Quality Report containing:

- `buildings_detected`: Total count of building footprints in the AOI.
- `buildings_with_known_heights`: Count of buildings with explicit height measurements.
- `buildings_with_estimated_heights`: Count of buildings using level-based or fallback height estimates.
- `road_coverage`: Summary of road network length/coverage and whether widths are measured or inferred.
- `terrain_source_and_resolution`: DEM provider name, licence, and spatial resolution (e.g., `Copernicus GLO-30 (30m)` or `None — flat datum fallback`).
- `image_source_coverage`: Summary of user-supplied or permitted imagery coverage.
- `missing_data`: Explicit list of missing layers or attributes.
- `processing_errors`: List of non-fatal warnings or fatal errors encountered during pipeline execution.
- `overall_quality_category`: Categorical rating (`Survey-Grade`, `High`, `Moderate`, `Draft / Schematic`, or `Incomplete`) based on deterministic rules.

## 3. Strict Prohibitions

- **Never fabricate a numerical accuracy percentage** (e.g., do not output `"94.2% accurate"` without ground-truth validation checkpoints).
- **Never label fallback or default heights as `source_verified`.**
- **Never claim a model is survey-accurate** unless backed by certified survey measurements or high-density georeferenced point clouds.
