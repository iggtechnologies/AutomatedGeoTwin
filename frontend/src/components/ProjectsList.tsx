import { FolderKanban } from "lucide-react";
import type { JobResponse } from "../types/api";

interface Props {
  jobs: JobResponse[];
  selectedJobId: string | null;
  onSelectJob: (jobId: string) => void;
}

export function ProjectsList({ jobs, selectedJobId, onSelectJob }: Props) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
        No projects or generation jobs created yet.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {jobs.map((job) => {
        const selected = job.id === selectedJobId;
        return (
          <button
            key={job.id}
            type="button"
            onClick={() => onSelectJob(job.id)}
            className={`w-full rounded-xl border p-4 text-left transition ${
              selected
                ? "border-cyan-500/60 bg-cyan-500/10"
                : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium text-slate-100 text-sm">
                <FolderKanban className="h-4 w-4 text-cyan-400" />
                <span>{job.project_name}</span>
              </div>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] uppercase text-slate-300">
                {job.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Mode: {job.mode.replace("_", " ")} • {new Date(job.created_at).toLocaleString()}
            </p>
          </button>
        );
      })}
    </div>
  );
}
