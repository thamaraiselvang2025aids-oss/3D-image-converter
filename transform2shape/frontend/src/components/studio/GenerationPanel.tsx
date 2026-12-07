import { AlertCircle, Cpu, Play, RotateCw, Sparkles } from "lucide-react";
import type { JobStatus, QualityPreset, SystemCapabilities } from "../../types/generation";

interface GenerationPanelProps {
  capabilities: SystemCapabilities | null;
  qualityPreset: QualityPreset;
  onChangeQuality: (q: QualityPreset) => void;
  demoMode: boolean;
  onChangeDemoMode: (val: boolean) => void;
  demoSampleId: string;
  onChangeDemoSampleId: (id: string) => void;
  canGenerate: boolean;
  isGenerating: boolean;
  jobStatus: JobStatus | null;
  currentStage: string;
  errorMessage: string | null;
  onGenerate: () => void;
}

const DEMO_SAMPLES = [
  { id: "sculptural_vessel", label: "Sculptural Vessel" },
  { id: "minimalist_stool", label: "Minimalist Stool" },
  { id: "torus_knot", label: "Geometric Knot" },
  { id: "mechanical_gear", label: "Mechanical Ring" },
];

const STAGES: JobStatus[] = ["QUEUED", "PREPROCESSING", "GENERATING", "POSTPROCESSING", "COMPLETED"];

export default function GenerationPanel({
  capabilities,
  qualityPreset,
  onChangeQuality,
  demoMode,
  onChangeDemoMode,
  demoSampleId,
  onChangeDemoSampleId,
  canGenerate,
  isGenerating,
  jobStatus,
  currentStage,
  errorMessage,
  onGenerate,
}: GenerationPanelProps) {
  const activeIndex = jobStatus ? STAGES.indexOf(jobStatus) : -1;

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4 h-full">
      <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
        2. Generation Settings
      </h2>

      {/* Hardware & AI Status */}
      {capabilities && (
        <div
          className={`rounded-xl border p-3 text-xs space-y-1 ${
            capabilities.triposr_available
              ? "border-cyan-500/25 bg-cyan-500/5 text-slate-200"
              : "border-amber-500/30 bg-amber-500/10 text-amber-200"
          }`}
        >
          <div className="flex items-center gap-1.5 font-medium">
            <Cpu className="h-3.5 w-3.5 shrink-0" />
            <span>
              Compute: {capabilities.device_active.toUpperCase()}
              {capabilities.gpu_name ? ` (${capabilities.gpu_name})` : ""}
            </span>
          </div>
          <p className="text-[11px] opacity-90 leading-relaxed">
            {capabilities.triposr_status_message}
          </p>
        </div>
      )}

      {/* Quality Preset (mapped honestly to TripoSR marching-cubes resolution) */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-slate-300">
          Reconstruction Resolution
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "draft", label: "Draft", sub: "128³" },
              { id: "standard", label: "Standard", sub: "256³" },
              { id: "high", label: "High", sub: "320³" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onChangeQuality(p.id)}
              className={`rounded-xl border py-2 px-2 text-center transition-all ${
                qualityPreset === p.id
                  ? "border-violet-500/60 bg-violet-500/15 text-white"
                  : "border-white/10 bg-white/[0.02] text-slate-400 hover:text-white"
              }`}
            >
              <span className="block text-xs font-medium">{p.label}</span>
              <span className="block text-[10px] font-mono text-slate-400">{p.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Texture note */}
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11px] text-slate-400 leading-relaxed">
        <span className="font-medium text-slate-300">Materials & Color: </span>
        TripoSR outputs vertex-colored geometry. GLB preserves these colors; STL is geometry-only.
      </div>

      {/* Clearly labelled Demo Mode */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-3">
        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <span className="block text-xs font-medium text-slate-200">
              Demo Mode (Sample Assets)
            </span>
            <span className="block text-[11px] text-slate-400">
              Uses pre-built procedural 3D meshes, not AI
            </span>
          </div>
          <input
            type="checkbox"
            checked={demoMode}
            onChange={(e) => onChangeDemoMode(e.target.checked)}
            className="h-4 w-4 accent-cyan-400 rounded cursor-pointer"
          />
        </label>

        {demoMode && (
          <select
            value={demoSampleId}
            onChange={(e) => onChangeDemoSampleId(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#0b0d15] px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            {DEMO_SAMPLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Generate CTA */}
      <button
        type="button"
        data-magnetic
        onClick={onGenerate}
        disabled={!canGenerate || isGenerating}
        className={`mt-1 w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-sm font-semibold text-white transition-all ${
          !canGenerate || isGenerating
            ? "bg-slate-800 text-slate-400 cursor-not-allowed"
            : "bg-gradient-to-r from-violet-600 to-cyan-500 shadow-lg shadow-violet-600/25 hover:brightness-110"
        }`}
      >
        {isGenerating ? (
          <>
            <RotateCw className="h-4 w-4 animate-spin" />
            Generating...
          </>
        ) : demoMode ? (
          <>
            <Play className="h-4 w-4" />
            Load Demo 3D Sample
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Generate 3D Model
          </>
        )}
      </button>

      {/* Job Status Tracker */}
      {jobStatus && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-slate-400">JOB STATUS</span>
            <span
              className={`font-mono font-medium ${
                jobStatus === "COMPLETED"
                  ? "text-emerald-400"
                  : jobStatus === "FAILED"
                  ? "text-rose-400"
                  : "text-cyan-300"
              }`}
            >
              {jobStatus}
            </span>
          </div>
          <p className="text-xs text-slate-300">{currentStage}</p>

          {jobStatus !== "FAILED" && (
            <div className="grid grid-cols-5 gap-1 pt-1">
              {STAGES.map((st, idx) => (
                <div
                  key={st}
                  title={st}
                  className={`h-1.5 rounded-full transition-colors ${
                    idx <= activeIndex
                      ? jobStatus === "COMPLETED"
                        ? "bg-emerald-400"
                        : "bg-cyan-400"
                      : "bg-white/10"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            disabled={!canGenerate || isGenerating}
            className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
