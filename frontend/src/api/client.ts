import type {
  HealthResponse,
  JobCreateRequest,
  JobResponse,
  ProjectSummary,
  ReadinessResponse,
} from "../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  getHealth: () => request<HealthResponse>("/api/v1/health"),
  getReadiness: () => request<ReadinessResponse>("/api/v1/health/ready"),
  listProjects: () => request<ProjectSummary[]>("/api/v1/projects"),
  listJobs: () => request<JobResponse[]>("/api/v1/jobs"),
  getJob: (jobId: string) => request<JobResponse>(`/api/v1/jobs/${jobId}`),
  createJob: (payload: JobCreateRequest) =>
    request<JobResponse>("/api/v1/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
