import { AlertCircle, Cpu, Play, RotateCw, Sparkles } from "lucide-react";
import type { QualityPreset, SystemCapabilities } from "../../types/generation";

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
  errorMessage: string | null;
  onGenerate: () => void;
}

const DEMO_SAMPLES = [
  { id: "sculptural_vessel", label: "Sculptural Vessel" },
  { id: "minimalist_stool", label: "Minimalist Stool" },
  { id: "torus_knot", label: "Geometric Knot" },
  { id: "mechanical_gear", label: "Mechanical Ring" },
];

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
  errorMessage,
  onGenerate,
}: GenerationPanelProps) {
  return (
    <section className="studio-panel rounded-xl p-4 sm:p-5 flex flex-col gap-4 h-full" aria-labelledby="reconstruction-title">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-xs font-mono font-medium text-violet-200 ring-1 ring-violet-300/25">
          02
        </span>
        <h2 id="reconstruction-title" className="font-display text-base font-semibold text-slate-100">
          Reconstruction Parameters
        </h2>
      </div>

      {/* Hardware & AI Status */}
      {capabilities && (
        <div
          className={`rounded-xl border p-3 text-sm space-y-1 ${
            capabilities.triposr_available
              ? "border-cyan-300/20 bg-cyan-300/[0.04] text-slate-200"
              : "border-amber-300/20 bg-amber-300/[0.04] text-amber-100"
          }`}
        >
          <div className="flex items-center gap-1.5 font-medium">
            <Cpu className="h-3.5 w-3.5 shrink-0 text-cyan-200" />
            <span>
              Compute: {capabilities.device_active.toUpperCase()}
              {capabilities.gpu_name ? ` (${capabilities.gpu_name})` : ""}
            </span>
          </div>
          <p className="text-xs opacity-90 leading-relaxed" title={capabilities.triposr_status_message}>
            {capabilities.triposr_available
              ? capabilities.triposr_status_message
              : capabilities.demo_mode_fallback
              ? "TripoSR is unavailable. Use Demo Mode to generate sample assets."
              : "TripoSR is not available on this system."}
          </p>
        </div>
      )}

      {/* Quality Preset (mapped honestly to TripoSR marching-cubes resolution) */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-200">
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
              aria-pressed={qualityPreset === p.id}
              className={`rounded-xl border py-2.5 px-2 text-center transition-all ${
                qualityPreset === p.id
                  ? "border-violet-300/50 bg-violet-400/[0.11] text-white shadow-[0_0_18px_rgba(148,97,255,0.12)]"
                  : "border-slate-300/[0.10] bg-[#080D19]/45 text-slate-400 hover:border-violet-300/30 hover:text-slate-100"
              }`}
            >
              <span className="block text-sm font-medium">{p.label}</span>
              <span className="block text-xs font-mono text-slate-400">{p.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Texture note */}
      <div className="rounded-xl border border-slate-300/[0.08] bg-[#080D19]/40 p-3 text-xs text-slate-300 leading-relaxed">
        <span className="font-medium text-slate-200">Materials & Color: </span>
        TripoSR outputs vertex-colored geometry. GLB preserves these colors; STL is geometry-only.
      </div>

      {/* Clearly labelled Demo Mode */}
      <div className="rounded-xl border border-slate-300/[0.08] bg-[#080D19]/40 p-3.5 space-y-3">
        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <span className="block text-sm font-medium text-slate-200">
              Demo Mode (Sample Assets)
            </span>
            <span className="block text-xs text-slate-400">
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
            className="w-full rounded-lg border border-white/15 bg-[#0b0d15] px-3 py-2 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none"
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
        className={`mt-1 w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-base font-semibold text-white transition-all ${
          !canGenerate || isGenerating
            ? "bg-slate-800 text-slate-400 cursor-not-allowed"
            : "border border-violet-300/25 bg-gradient-to-r from-[#7650E8] to-[#8B55D7] shadow-[0_8px_24px_rgba(100,67,190,0.24)] hover:brightness-110"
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

      {errorMessage && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-sm text-rose-200 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            disabled={!canGenerate || isGenerating}
            className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
          >
            Retry
          </button>
        </div>
      )}
    </section>
  );
}
