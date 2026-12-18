import { useState, type ChangeEvent, type FormEvent } from "react";
import { FileCheck2, FileWarning, Image, Map, Upload } from "lucide-react";
import type { JobCreateRequest } from "../types/api";

interface Props {
  onSubmit: (payload: JobCreateRequest) => Promise<void>;
  submitting: boolean;
}

export function WithResourcesForm({ onSubmit, submitting }: Props) {
  const [projectName, setProjectName] = useState("");
  const [geojsonFile, setGeojsonFile] = useState<File | null>(null);
  const [geojsonFeatureCount, setGeojsonFeatureCount] = useState<number | null>(null);
  const [geojsonError, setGeojsonError] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  const handleGeojsonChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setGeojsonFile(file);
    setGeojsonFeatureCount(null);
    setGeojsonError(null);
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { type?: string; features?: unknown[] };
      if (parsed.type === "FeatureCollection" && Array.isArray(parsed.features)) {
        setGeojsonFeatureCount(parsed.features.length);
      } else if (parsed.type === "Feature") {
        setGeojsonFeatureCount(1);
      } else {
        setGeojsonError("Invalid GeoJSON: expected FeatureCollection or Feature.");
      }
    } catch {
      setGeojsonError("Could not parse GeoJSON file as valid JSON.");
    }
  };

  const handlePdfChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPdfFile(file);
    setPdfError(null);
    if (file && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Selected file does not have a .pdf extension.");
    }
  };

  const handleImagesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setImageFiles(files);
  };

  const hasValidInput =
    projectName.trim().length >= 2 &&
    !geojsonError &&
    !pdfError &&
    (Boolean(geojsonFile) || Boolean(pdfFile) || imageFiles.length > 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!hasValidInput) return;
    await onSubmit({
      project_name: projectName.trim(),
      mode: "with_resources",
      with_resources: {
        geojson_filename: geojsonFile?.name ?? null,
        geojson_feature_count: geojsonFeatureCount,
        pdf_filename: pdfFile?.name ?? null,
        image_filenames: imageFiles.map((f) => f.name),
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="wr-project-name" className="block text-sm font-medium text-slate-300 mb-1.5">
          Project Name
        </label>
        <input
          id="wr-project-name"
          type="text"
          required
          minLength={2}
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="e.g., Campus North Sector Twin"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200 mb-2">
            <Map className="h-4 w-4 text-cyan-400" />
            <span>GeoJSON Data</span>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-700 px-3 py-4 text-xs text-slate-400 hover:border-cyan-500/60">
            <Upload className="h-5 w-5 mb-1.5 text-slate-500" />
            <span>{geojsonFile ? geojsonFile.name : "Select .geojson / .json"}</span>
            <input type="file" accept=".geojson,.json" onChange={handleGeojsonChange} className="hidden" />
          </label>
          {geojsonFeatureCount !== null && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
              <FileCheck2 className="h-3.5 w-3.5" />
              Valid GeoJSON ({geojsonFeatureCount} features)
            </p>
          )}
          {geojsonError && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-400">
              <FileWarning className="h-3.5 w-3.5" />
              {geojsonError}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200 mb-2">
            <FileCheck2 className="h-4 w-4 text-cyan-400" />
            <span>Site Plan PDF</span>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-700 px-3 py-4 text-xs text-slate-400 hover:border-cyan-500/60">
            <Upload className="h-5 w-5 mb-1.5 text-slate-500" />
            <span>{pdfFile ? pdfFile.name : "Select .pdf plan"}</span>
            <input type="file" accept=".pdf,application/pdf" onChange={handlePdfChange} className="hidden" />
          </label>
          {pdfFile && !pdfError && (
            <p className="mt-2 text-xs text-emerald-400">
              Ready ({(pdfFile.size / 1024).toFixed(1)} KB)
            </p>
          )}
          {pdfError && <p className="mt-2 text-xs text-rose-400">{pdfError}</p>}
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200 mb-2">
            <Image className="h-4 w-4 text-cyan-400" />
            <span>Reference Photos</span>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-700 px-3 py-4 text-xs text-slate-400 hover:border-cyan-500/60">
            <Upload className="h-5 w-5 mb-1.5 text-slate-500" />
            <span>{imageFiles.length > 0 ? `${imageFiles.length} image(s) selected` : "Select multiple images"}</span>
            <input type="file" accept="image/*" multiple onChange={handleImagesChange} className="hidden" />
          </label>
          {imageFiles.length > 0 && (
            <p className="mt-2 truncate text-xs text-emerald-400">
              {imageFiles.map((f) => f.name).join(", ")}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <strong>Phase 1 Foundation Notice:</strong> Submitting runs real input validation and background job state
        tracking (<code>queued</code> → <code>running</code> → <code>completed</code>). 3D mesh generation and GLB
        export are scheduled for Phase 4 and will not be fabricated here.
      </div>

      <button
        type="submit"
        disabled={!hasValidInput || submitting}
        className="inline-flex items-center justify-center rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? "Enqueuing Job..." : "Submit Phase 1 Validation Job"}
      </button>
    </form>
  );
}
