import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export default function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const Icon = t.type === "success" ? CheckCircle2 : t.type === "error" ? AlertCircle : Info;
        const border =
          t.type === "success"
            ? "border-emerald-500/40"
            : t.type === "error"
            ? "border-rose-500/40"
            : "border-cyan-500/40";
        const iconColor =
          t.type === "success"
            ? "text-emerald-400"
            : t.type === "error"
            ? "text-rose-400"
            : "text-cyan-400";

        return (
          <div
            key={t.id}
            className={`pointer-events-auto glass-panel flex items-start gap-3 rounded-xl border ${border} px-4 py-3 shadow-xl`}
          >
            <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconColor}`} />
            <p className="text-xs sm:text-sm text-slate-200 flex-1">{t.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
