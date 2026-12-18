# External Data Sources, Licences, and Limitations

GeoTwin 3D strictly adheres to provider terms of service, rate limits, caching policies, and attribution requirements. The platform **never** scrapes restricted imagery or extracts geometry from providers that prohibit automated extraction.

## 1. Provider Adapter Matrix

| Domain | Candidate Providers | Licence / Terms | Limitations & Engineering Constraints |
| :--- | :--- | :--- | :--- |
| **Base Vector Data (Buildings, Roads, Landuse)** | OpenStreetMap (OSM) via Overpass API or Geofabrik/OSMIUM extracts | **ODbL 1.0** (Open Database License). Requires attribution (`© OpenStreetMap contributors`) and share-alike for adapted databases. | Completeness varies dramatically by region. Building heights (`height`, `building:levels`) are frequently missing. Public Overpass instances enforce strict rate limits and timeouts; production deployments should use a dedicated Overpass instance or local cache. |
| **Geocoding & Reverse Geocoding** | Nominatim (OSM), Photon, or commercial geocoders (Mapbox / Google Geocoding with valid API key) | Nominatim public API: **ODbL** + strict usage policy (max 1 req/sec, valid `User-Agent`, no bulk/autocomplete abuse). | Address resolution may return a point rather than a parcel/locality polygon; administrator confirmation of the bounding box is mandatory in Mode B. |
| **DEM / Elevation Data** | Copernicus DEM (GLO-30 / GLO-90), SRTM (NASA/USGS), OpenTopography, local LiDAR/DSM | Copernicus DEM: **Copernicus Data Licence** (free, attribution required). SRTM: **Public Domain** (NASA/USGS). | 30m–90m global DEMs capture macro-topography only and include canopy/building artifacts (DSM vs DTM). They cannot resolve fine urban curbs or retaining walls. |
| **Permitted Aerial / Satellite Imagery** | Sentinel-2 (ESA), NAIP (USGS, US-only), Mapbox/Bing/Google Static APIs (strictly per commercial licence) | Sentinel-2: **Copernicus Open Access** (free, attribution). Commercial tiles: **Proprietary** (no geometry tracing/scraping unless explicitly permitted by tier). | Sentinel-2 (10m/pixel) is too coarse for individual building facades. Commercial basemaps often prohibit storing tiles offline or deriving vector geometry without explicit enterprise licensing. |
| **Point Clouds (Optional)** | USGS 3DEP, OpenTopography, user-uploaded `.las`/`.laz` | Varies by dataset (Public Domain, CC-BY, or proprietary user data). | Not available for most global locations. The pipeline must never assume point-cloud availability. |

## 2. Provenance & Attribution Tracking

Every ingested feature or dataset must carry a provenance record:
- `source_provider` (e.g., `osm_overpass`, `user_geojson`, `copernicus_dem_30m`)
- `licence` (e.g., `ODbL-1.0`, `User-Provided`, `Copernicus-DEM`)
- `retrieved_at` (UTC ISO-8601 timestamp)
- `confidence_tier` (`source_verified`, `estimated`, `approximate_visual`, `missing`)
- `source_crs` (e.g., `EPSG:4326`)

## 3. Prohibited Practices

- No scraping of Google Earth, Google Street View, or Google Maps 3D tiles.
- No bypassing API rate limits or spoofing `User-Agent` headers.
- No fabricating missing building heights or parcel boundaries and labeling them as `source_verified`.
