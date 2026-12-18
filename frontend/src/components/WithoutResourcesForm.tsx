import { useState, type FormEvent } from "react";
import { CheckCircle2, MapPin, Search } from "lucide-react";
import type { JobCreateRequest } from "../types/api";

interface Props {
  onSubmit: (payload: JobCreateRequest) => Promise<void>;
  submitting: boolean;
}

export function WithoutResourcesForm({ onSubmit, submitting }: Props) {
  const [projectName, setProjectName] = useState("");
  const [query, setQuery] = useState("");
  const [previewed, setPreviewed] = useState(false);
  const [bbox, setBbox] = useState<[number, number, number, number]>([72.82, 18.93, 72.83, 18.94]);
  const [confirmed, setConfirmed] = useState(false);

  const handlePreview = () => {
    if (query.trim().length < 2) return;
    setPreviewed(true);
    setConfirmed(false);
  };

  const canSubmit = projectName.trim().length >= 2 && query.trim().length >= 2 && previewed && confirmed;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    await onSubmit({
      project_name: projectName.trim(),
      mode: "without_resources",
      without_resources: {
        query: query.trim(),
        display_name: query.trim(),
        bbox,
        confirmed,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="wor-project-name" className="block text-sm font-medium text-slate-300 mb-1.5">
          Project Name
        </label>
        <input
          id="wor-project-name"
          type="text"
          required
          minLength={2}
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="e.g., Downtown District Twin"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="wor-location-query" className="block text-sm font-medium text-slate-300 mb-1.5">
          Location Name or Address
        </label>
        <div className="flex gap-2">
          <input
            id="wor-location-query"
            type="text"
            required
            minLength={2}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPreviewed(false);
              setConfirmed(false);
            }}
            placeholder="Enter city, neighbourhood, or street address..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handlePreview}
            disabled={query.trim().length < 2}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <Search className="h-4 w-4" />
            Preview Extent
          </button>
        </div>
      </div>

      {previewed && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-cyan-300">
              <MapPin className="h-4 w-4" />
              <span>Boundary Preview (EPSG:4326)</span>
            </div>
            <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
              Phase 1 Manual Extent Preview
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            {(["Min Lon", "Min Lat", "Max Lon", "Max Lat"] as const).map((label, idx) => (
              <div key={label}>
                <label className="block text-slate-400 mb-1">{label}</label>
                <input
                  type="number"
                  step="0.0001"
                  value={bbox[idx]}
                  onChange={(e) => {
                    const next = [...bbox] as [number, number, number, number];
                    next[idx] = Number(e.target.value);
                    setBbox(next);
                  }}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                />
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 pt-1 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-cyan-500"
            />
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>I confirm this geographic extent for data retrieval and twin generation.</span>
          </label>
        </div>
      )}

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <strong>Phase 1 Foundation Notice:</strong> Live Nominatim/Overpass/DEM retrieval is scheduled for Phase 2.
        Submitting now validates the confirmed extent and exercises the real background job queue.
      </div>

      <button
        type="submit"
        disabled={!canSubmit || submitting}
        className="inline-flex items-center justify-center rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? "Enqueuing Job..." : "Submit Phase 1 Validation Job"}
      </button>
    </form>
  );
}
