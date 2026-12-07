import { Check, Circle, LoaderCircle } from "lucide-react";
import type { JobStatus } from "../../types/generation";

type ModelLoadState = "idle" | "loading" | "ready" | "error";

interface ProcessingStatusProps {
  jobStatus: JobStatus | null;
  currentStage: string;
  hasUploadedImage: boolean;
  demoMode: boolean;
  modelLoadState: ModelLoadState;
}

const STAGES = [
  "Image Analysis",
  "Preprocessing",
  "AI Reconstruction",
  "Mesh Post-processing",
  "Model Initialization",
];

export default function ProcessingStatus({
  jobStatus,
  currentStage,
  hasUploadedImage,
  demoMode,
  modelLoadState,
}: ProcessingStatusProps) {
  const isActive =
    jobStatus === "QUEUED" ||
    jobStatus === "PREPROCESSING" ||
    jobStatus === "GENERATING" ||
    jobStatus === "POSTPROCESSING" ||
    (jobStatus === "COMPLETED" && modelLoadState !== "ready" && modelLoadState !== "error") ||
    modelLoadState === "loading";
  const isReady = jobStatus === "COMPLETED" && modelLoadState === "ready";
  const activeStage =
    jobStatus === "PREPROCESSING"
      ? 1
      : jobStatus === "GENERATING"
      ? 2
      : jobStatus === "POSTPROCESSING"
      ? 3
      : jobStatus === "COMPLETED" && modelLoadState !== "ready" && modelLoadState !== "error"
      ? 4
      : -1;

  const isStageComplete = (index: number) => {
    if (index === 0) return hasUploadedImage && !demoMode;
    if (index === 1) {
      return jobStatus === "GENERATING" || jobStatus === "POSTPROCESSING" || jobStatus === "COMPLETED";
    }
    if (index === 2) {
      return jobStatus === "POSTPROCESSING" || jobStatus === "COMPLETED";
    }
    if (index === 3) return jobStatus === "COMPLETED";
    return isReady;
  };

  let summary = "Waiting for an image";
  if (modelLoadState === "error") summary = "Model initialization failed";
  else if (isReady) summary = "Model ready to inspect";
  else if (isActive) summary = currentStage || "Processing job";
  else if (jobStatus === "FAILED") summary = currentStage || "Generation failed";
  else if (jobStatus === "COMPLETED") summary = "Model initialization failed";
  else if (hasUploadedImage) summary = "Image analyzed · Ready to generate";
  else if (demoMode) summary = "Choose a sample to begin";

  return (
    <section className="studio-panel rounded-xl p-4 sm:p-5" aria-labelledby="processing-status-title">
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
            isReady
              ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
              : isActive
              ? "border-violet-400/40 bg-violet-400/10 text-violet-200"
              : "border-slate-400/20 bg-white/[0.03] text-slate-400"
          }`}
          aria-hidden="true"
        >
          {isReady ? (
            <Check className="h-5 w-5" />
          ) : isActive ? (
            <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0">
          <h2 id="processing-status-title" className="font-display text-base font-semibold text-white">
            Processing Status
          </h2>
          <p className="mt-1 truncate text-sm text-slate-300" title={summary}>
            {summary}
          </p>
        </div>
      </div>

      <ol className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3 lg:grid-cols-2">
        {STAGES.map((stage, index) => {
          const skipped = index === 0 && demoMode;
          const complete = isStageComplete(index);
          const active = activeStage === index;

          return (
            <li
              key={stage}
              aria-current={active ? "step" : undefined}
              className={`flex min-w-0 items-center gap-2 text-xs leading-tight ${
                active ? "text-violet-200" : complete ? "text-cyan-100/80" : "text-slate-500"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  active
                    ? "border-violet-300 bg-violet-400/15"
                    : complete
                    ? "border-cyan-300/50 bg-cyan-300/10"
                    : "border-slate-500/30"
                }`}
              >
                {complete ? <Check className="h-2.5 w-2.5" /> : skipped ? "–" : index + 1}
              </span>
              <span className="truncate">{demoMode && index === 2 ? "Demo Asset Loading" : stage}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
