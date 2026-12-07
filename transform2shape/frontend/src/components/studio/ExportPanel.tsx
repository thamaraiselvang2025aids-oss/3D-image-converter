import { Download } from "lucide-react";
import { getExportUrl } from "../../services/api";

interface ExportPanelProps {
  modelId: string | null;
  supportedFormats: string[] | null;
}

const FORMATS: { id: "glb" | "obj" | "stl"; label: string; note: string }[] = [
  { id: "glb", label: "GLB", note: "Preferred · Preserves color" },
  { id: "obj", label: "OBJ", note: "Standard mesh" },
  { id: "stl", label: "STL", note: "Geometry only" },
];

export default function ExportPanel({ modelId, supportedFormats }: ExportPanelProps) {
  return (
    <section className="studio-panel rounded-xl p-4 sm:p-5 space-y-3 h-full" aria-labelledby="model-extraction-title">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-xs font-mono font-medium text-violet-200 ring-1 ring-violet-300/25">
            03
          </span>
          <h2 id="model-extraction-title" className="font-display text-base font-semibold text-slate-100">
            Model Extraction
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {FORMATS.map((fmt) => {
          const isSupported =
            supportedFormats?.some((format) => format.toLowerCase() === fmt.id) ?? null;
          const disabled = !modelId || isSupported !== true;
          return (
            <a
              key={fmt.id}
              href={modelId ? getExportUrl(modelId, fmt.id) : undefined}
              download
              aria-disabled={disabled}
              tabIndex={disabled ? -1 : undefined}
              title={
                !modelId
                  ? "Generate a model before exporting"
                  : isSupported === null
                  ? "Backend export capabilities are unavailable"
                  : !isSupported
                  ? `${fmt.label} export is not supported by this backend`
                  : undefined
              }
              onClick={(e) => {
                if (disabled) e.preventDefault();
              }}
              className={`flex min-w-0 items-center justify-between gap-1.5 rounded-lg border px-2 py-2.5 transition-all ${
                disabled
                  ? "border-slate-300/[0.07] bg-[#080D19]/35 text-slate-500 cursor-not-allowed"
                  : "border-slate-300/[0.12] bg-[#080D19]/45 text-white hover:border-violet-300/40 hover:bg-violet-400/[0.06]"
              }`}
            >
              <div>
                <span className="block text-sm font-semibold font-mono">{fmt.label}</span>
                <span className="block text-[11px] leading-tight text-slate-300">
                  {isSupported === false ? "Not supported" : fmt.note}
                </span>
              </div>
              <Download className={`h-4 w-4 shrink-0 ${disabled ? "text-slate-600" : "text-violet-200"}`} />
            </a>
          );
        })}
      </div>
    </section>
  );
}
