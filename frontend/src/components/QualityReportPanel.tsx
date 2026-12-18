import { ShieldAlert } from "lucide-react";
import type { QualityReport } from "../types/api";

interface Props {
  report: QualityReport | null | undefined;
}

export function QualityReportPanel({ report }: Props) {
  if (!report) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
        Quality report will appear once a generation job completes.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <ShieldAlert className="h-4 w-4 text-cyan-400" />
          <span>Data Coverage & Quality Report</span>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-amber-300">
          {report.overall_quality_category}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-slate-400">Buildings Detected</span>
          <p className="mt-1 text-lg font-semibold text-slate-100">{report.buildings_detected}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-slate-400">Known Heights (Verified)</span>
          <p className="mt-1 text-lg font-semibold text-emerald-400">{report.buildings_with_known_heights}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-slate-400">Estimated Heights</span>
          <p className="mt-1 text-lg font-semibold text-amber-400">{report.buildings_with_estimated_heights}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-slate-400">Road Coverage</span>
          <p className="mt-1 text-slate-200">{report.road_coverage}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-slate-400">Terrain Source & Resolution</span>
          <p className="mt-1 text-slate-200">{report.terrain_source_and_resolution}</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-slate-400">Image Source Coverage</span>
          <p className="mt-1 text-slate-200">{report.image_source_coverage}</p>
        </div>
      </div>

      {report.missing_data.length > 0 && (
        <div className="text-xs">
          <h4 className="font-medium text-slate-300 mb-1.5">Missing Data / Unimplemented Stages</h4>
          <ul className="list-disc pl-5 space-y-1 text-slate-400">
            {report.missing_data.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
