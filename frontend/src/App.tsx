import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Box,
  FileText,
  FolderKanban,
  Globe,
  Layers,
  PlusCircle,
  Server,
} from "lucide-react";
import { apiClient } from "./api/client";
import { JobStatusPanel } from "./components/JobStatusPanel";
import { ProjectsList } from "./components/ProjectsList";
import { QualityReportPanel } from "./components/QualityReportPanel";
import { Viewer3DShell } from "./components/Viewer3DShell";
import { WithResourcesForm } from "./components/WithResourcesForm";
import { WithoutResourcesForm } from "./components/WithoutResourcesForm";
import type { HealthResponse, JobCreateRequest, JobResponse } from "./types/api";

type Tab = "create" | "projects" | "status" | "quality" | "viewer";
type CreateMode = "with_resources" | "without_resources";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("create");
  const [createMode, setCreateMode] = useState<CreateMode>("with_resources");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) ?? jobs[0] ?? null;

  const refreshJobs = useCallback(async () => {
    try {
      const list = await apiClient.listJobs();
      setJobs(list);
    } catch {
      // Backend may be offline during isolated frontend preview
    }
  }, []);

  useEffect(() => {
    apiClient
      .getHealth()
      .then((h) => {
        setHealth(h);
        setHealthError(false);
      })
      .catch(() => setHealthError(true));

    refreshJobs();
  }, [refreshJobs]);

  // Poll active job while queued or running
  useEffect(() => {
    if (!selectedJob || (selectedJob.status !== "queued" && selectedJob.status !== "running")) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const updated = await apiClient.getJob(selectedJob.id);
        setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      } catch {
        // ignore transient poll errors
      }
    }, 300);
    return () => clearInterval(timer);
  }, [selectedJob]);

  const handleCreateJob = async (payload: JobCreateRequest) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await apiClient.createJob(payload);
      setJobs((prev) => [created, ...prev]);
      setSelectedJobId(created.id);
      setActiveTab("status");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to enqueue generation job");
    } finally {
      setSubmitting(false);
    }
  };

  const navItems: { id: Tab; label: string; icon: typeof PlusCircle }[] = [
    { id: "create", label: "Create Digital Twin", icon: PlusCircle },
    { id: "projects", label: "Previous Projects", icon: FolderKanban },
    { id: "status", label: "Status & Logs", icon: Activity },
    { id: "quality", label: "Quality Reports", icon: FileText },
    { id: "viewer", label: "3D Viewer Shell", icon: Box },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/30">
              <Globe className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">GeoTwin 3D</h1>
              <p className="text-[11px] text-slate-400">Phase 1 Foundation</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-slate-300">
            <Server className="h-3.5 w-3.5 text-cyan-400" />
            <span>Backend API</span>
          </div>
          {health ? (
            <p className="mt-1 text-emerald-400">
              Connected ({health.version})
            </p>
          ) : healthError ? (
            <p className="mt-1 text-rose-400">API unreachable</p>
          ) : (
            <p className="mt-1 text-slate-500">Checking...</p>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 max-w-5xl">
        {activeTab === "create" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Create New Digital Twin</h2>
              <p className="mt-1 text-sm text-slate-400">
                Choose a generation mode. Both modes feed the same unified geospatial and 3D engine.
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setCreateMode("with_resources")}
                className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
                  createMode === "with_resources"
                    ? "bg-cyan-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Layers className="h-4 w-4" />
                Mode A — With Resources
              </button>
              <button
                type="button"
                onClick={() => setCreateMode("without_resources")}
                className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition ${
                  createMode === "without_resources"
                    ? "bg-cyan-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Globe className="h-4 w-4" />
                Mode B — Without Resources
              </button>
            </div>

            {submitError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {submitError}
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-6">
              {createMode === "with_resources" ? (
                <WithResourcesForm onSubmit={handleCreateJob} submitting={submitting} />
              ) : (
                <WithoutResourcesForm onSubmit={handleCreateJob} submitting={submitting} />
              )}
            </div>
          </div>
        )}

        {activeTab === "projects" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Previous Projects</h2>
            <ProjectsList
              jobs={jobs}
              selectedJobId={selectedJob?.id ?? null}
              onSelectJob={(id) => {
                setSelectedJobId(id);
                setActiveTab("status");
              }}
            />
          </div>
        )}

        {activeTab === "status" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Generation Status & Processing Logs</h2>
            <JobStatusPanel job={selectedJob} />
          </div>
        )}

        {activeTab === "quality" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Quality Reports</h2>
            <QualityReportPanel report={selectedJob?.quality_report} />
          </div>
        )}

        {activeTab === "viewer" && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">3D Viewer Shell</h2>
            <Viewer3DShell modelUrl={selectedJob?.model_url} projectName={selectedJob?.project_name} />
          </div>
        )}
      </main>
    </div>
  );
}
