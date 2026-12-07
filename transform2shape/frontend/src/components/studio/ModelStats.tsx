import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ModelMetadata } from "../../types/generation";
import { formatBytes, formatNumber } from "../../utils/format";

interface ModelStatsProps {
  model: ModelMetadata | null;
}

export default function ModelStats({ model }: ModelStatsProps) {
  if (!model) {
    return (
      <div className="glass-panel rounded-2xl p-4 text-xs text-slate-400 flex items-center justify-between">
        <span>Model statistics & mesh validation will appear here after generation.</span>
        <span className="font-mono text-slate-500">Trimesh Inspector</span>
      </div>
    );
  }

  const warnings = model.validation_details?.warnings || [];

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h3 className="font-display text-sm font-semibold text-white">{model.model_name}</h3>
          {model.is_demo && (
            <span className="rounded bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono text-amber-300">
              DEMO SAMPLE
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {warnings.length === 0 ? (
            <span className="inline-flex items-center gap-1 text-emerald-400 font-mono">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {model.validation_status}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-300 font-mono">
              <AlertTriangle className="h-3.5 w-3.5" />
              {model.validation_status}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
          <span className="block text-[10px] font-mono text-slate-400">POLYGONS</span>
          <span className="font-mono text-sm font-semibold text-white">
            {formatNumber(model.polygon_count)}
          </span>
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
          <span className="block text-[10px] font-mono text-slate-400">VERTICES</span>
          <span className="font-mono text-sm font-semibold text-white">
            {formatNumber(model.vertex_count)}
          </span>
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
          <span className="block text-[10px] font-mono text-slate-400">FILE SIZE</span>
          <span className="font-mono text-sm font-semibold text-white">
            {formatBytes(model.file_size)}
          </span>
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
          <span className="block text-[10px] font-mono text-slate-400">TEXTURES / COLOR</span>
          <span className={`font-mono text-sm font-semibold ${model.texture_available ? "text-cyan-300" : "text-slate-300"}`}>
            {model.texture_available ? "Available" : "Untextured"}
          </span>
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 col-span-2 sm:col-span-1">
          <span className="block text-[10px] font-mono text-slate-400">NORMALIZED SIZE</span>
          <span className="font-mono text-xs font-semibold text-white">
            {model.normalized_dimensions.x} × {model.normalized_dimensions.y} × {model.normalized_dimensions.z}
          </span>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-200/90">
          {warnings.join(" ")}
        </div>
      )}
    </div>
  );
}
