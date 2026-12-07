import { Download } from "lucide-react";
import { getExportUrl } from "../../services/api";

interface ExportPanelProps {
  modelId: string | null;
}

const FORMATS: { id: "glb" | "obj" | "stl"; label: string; note: string }[] = [
  { id: "glb", label: "GLB", note: "Preferred · Preserves color" },
  { id: "obj", label: "OBJ", note: "Standard mesh" },
  { id: "stl", label: "STL", note: "Geometry only" },
];

export default function ExportPanel({ modelId }: ExportPanelProps) {
  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
          Export Model
        </h3>
        <span className="text-[11px] font-mono text-slate-400">Trimesh Export</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {FORMATS.map((fmt) => {
          const disabled = !modelId;
          return (
            <a
              key={fmt.id}
              href={modelId ? getExportUrl(modelId, fmt.id) : undefined}
              download
              onClick={(e) => {
                if (disabled) e.preventDefault();
              }}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition-all ${
                disabled
                  ? "border-white/[0.06] bg-white/[0.015] text-slate-500 cursor-not-allowed"
                  : "border-white/15 bg-white/[0.03] text-white hover:border-cyan-400/50 hover:bg-cyan-500/10"
              }`}
            >
              <div>
                <span className="block text-xs font-semibold font-mono">{fmt.label}</span>
                <span className="block text-[10px] text-slate-400">{fmt.note}</span>
              </div>
              <Download className="h-4 w-4 text-cyan-300 shrink-0" />
            </a>
          );
        })}
      </div>
    </div>
  );
}
