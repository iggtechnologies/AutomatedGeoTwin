export type GenerationMode = "with_resources" | "without_resources";
export type JobStatus = "queued" | "running" | "completed" | "failed";
export type LogLevel = "info" | "warning" | "error";

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
}

export interface DependencyCheck {
  status: "ok" | "unavailable";
  detail: string;
}

export interface ReadinessResponse {
  status: "ready" | "degraded";
  checks: Record<string, DependencyCheck>;
  timestamp: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description?: string | null;
  mode: GenerationMode;
  location_label?: string | null;
  latest_job_id?: string | null;
  latest_job_status?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WithResourcesInput {
  geojson_filename?: string | null;
  geojson_feature_count?: number | null;
  pdf_filename?: string | null;
  image_filenames: string[];
}

export interface WithoutResourcesInput {
  query: string;
  display_name?: string | null;
  bbox?: [number, number, number, number] | null;
  confirmed: boolean;
}

export interface JobCreateRequest {
  project_name: string;
  mode: GenerationMode;
  with_resources?: WithResourcesInput;
  without_resources?: WithoutResourcesInput;
  simulate_failure?: boolean;
}

export interface ProcessingLogEntry {
  timestamp: string;
  stage: string;
  level: LogLevel;
  message: string;
}

export interface QualityReport {
  buildings_detected: number;
  buildings_with_known_heights: number;
  buildings_with_estimated_heights: number;
  road_coverage: string;
  terrain_source_and_resolution: string;
  image_source_coverage: string;
  missing_data: string[];
  processing_errors: string[];
  overall_quality_category: string;
}

export interface JobResponse {
  id: string;
  project_id: string;
  project_name: string;
  mode: GenerationMode;
  status: JobStatus;
  current_stage: string;
  progress_percent: number;
  pipeline_implemented: boolean;
  model_url?: string | null;
  error_message?: string | null;
  logs: ProcessingLogEntry[];
  quality_report?: QualityReport | null;
  created_at: string;
  updated_at: string;
  completed_at?: string | null;
}
