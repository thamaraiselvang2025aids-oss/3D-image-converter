import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import PageBackdrop from "../components/layout/PageBackdrop";
import UploadPanel from "../components/studio/UploadPanel";
import ModelViewer from "../components/three/ModelViewer";
import GenerationPanel from "../components/studio/GenerationPanel";
import ModelStats from "../components/studio/ModelStats";
import ExportPanel from "../components/studio/ExportPanel";
import ToastContainer, { type ToastMessage } from "../components/ui/Toast";
import {
  getCapabilities,
  getModelMetadata,
  resolveApiUrl,
  startGeneration,
  uploadImage,
} from "../services/api";
import { useJobPolling } from "../hooks/useJobPolling";
import type {
  JobStatus,
  JobStatusResponse,
  ModelMetadata,
  QualityPreset,
  SystemCapabilities,
  UploadImageResponse,
} from "../types/generation";

export default function Studio() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [capabilities, setCapabilities] = useState<SystemCapabilities | null>(null);
  const [uploadedImage, setUploadedImage] = useState<UploadImageResponse | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [removeBackground, setRemoveBackground] = useState(true);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>("standard");
  const [demoMode, setDemoMode] = useState(false);
  const [demoSampleId, setDemoSampleId] = useState("sculptural_vessel");

  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [currentStage, setCurrentStage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [model, setModel] = useState<ModelMetadata | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage["type"], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  useEffect(() => {
    getCapabilities()
      .then((caps) => {
        setCapabilities(caps);
        if (!caps.triposr_available && caps.demo_mode_fallback) {
          setDemoMode(true);
        }
      })
      .catch(() => {
        addToast("error", "Could not reach backend API. Ensure FastAPI is running on port 8000.");
      });
  }, [addToast]);

  useEffect(() => {
    const paramModelId = searchParams.get("modelId");
    if (paramModelId) {
      getModelMetadata(paramModelId)
        .then((meta) => {
          setModel(meta);
          setJobStatus("COMPLETED");
          setCurrentStage("Loaded from Creations history");
        })
        .catch((err) => {
          addToast("error", err instanceof Error ? err.message : "Failed to load model");
        });
    }
  }, [searchParams, addToast]);

  const handleFileSelected = async (file: File) => {
    setIsUploading(true);
    setErrorMessage(null);
    try {
      const res = await uploadImage(file);
      setUploadedImage(res);
      addToast("success", `Uploaded ${res.filename} (${res.width}×${res.height})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      addToast("error", msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    setJobStatus("QUEUED");
    setCurrentStage("Submitting job...");
    try {
      const res = await startGeneration({
        image_id: uploadedImage?.image_id,
        remove_background: removeBackground,
        quality_preset: qualityPreset,
        demo_mode: demoMode,
        demo_sample_id: demoMode ? demoSampleId : undefined,
      });
      setJobId(res.job_id);
      setJobStatus(res.status);
      setCurrentStage(res.current_stage);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to start generation";
      setJobStatus("FAILED");
      setErrorMessage(msg);
      addToast("error", msg);
    }
  };

  const isPollingActive =
    jobId !== null && jobStatus !== null && jobStatus !== "COMPLETED" && jobStatus !== "FAILED";

  const handleJobUpdate = useCallback(
    (status: JobStatusResponse) => {
      setJobStatus(status.status);
      setCurrentStage(status.current_stage);
      if (status.status === "FAILED") {
        const msg = status.error_message || "Generation failed";
        setErrorMessage(msg);
        addToast("error", msg);
      } else if (status.status === "COMPLETED" && status.model_id) {
        getModelMetadata(status.model_id)
          .then((meta) => {
            setModel(meta);
            setSearchParams({ modelId: meta.id }, { replace: true });
            addToast("success", meta.is_demo ? "Demo sample loaded in 3D Viewport." : "3D model generated!");
          })
          .catch((err) => {
            addToast("error", err instanceof Error ? err.message : "Failed to fetch model metadata");
          });
      }
    },
    [addToast, setSearchParams]
  );

  const handlePollError = useCallback(
    (msg: string) => {
      setJobStatus("FAILED");
      setErrorMessage(msg);
      addToast("error", msg);
    },
    [addToast]
  );

  useJobPolling(jobId, isPollingActive, handleJobUpdate, handlePollError);

  const isGenerating =
    jobStatus === "QUEUED" ||
    jobStatus === "PREPROCESSING" ||
    jobStatus === "GENERATING" ||
    jobStatus === "POSTPROCESSING";

  const canGenerate = demoMode || Boolean(uploadedImage);

  return (
    <div className="relative isolate min-h-screen text-white flex flex-col">
      <PageBackdrop src="/neon-orbiting-cube-over-digital-terrain.png" />
      <Navbar />

      <main className="relative z-10 flex-1 pt-20 pb-8 px-4 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              3D Creation Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Upload an object image, configure reconstruction, and inspect or export the 3D mesh.
            </p>
          </div>
        </div>

        {/* 3-Column Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
          <div className="lg:col-span-3">
            <UploadPanel
              uploadedImage={uploadedImage}
              isUploading={isUploading}
              removeBackground={removeBackground}
              onToggleRemoveBackground={setRemoveBackground}
              onFileSelected={handleFileSelected}
              onRemoveImage={() => setUploadedImage(null)}
              onValidationError={(msg) => addToast("error", msg)}
            />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-5">
            <div className="flex-1">
              <ModelViewer
                modelUrl={model ? resolveApiUrl(model.preview_url) : null}
                hasTextures={Boolean(model?.texture_available)}
                isDemo={Boolean(model?.is_demo)}
                isGenerating={isGenerating}
                currentStage={currentStage}
              />
            </div>
            <ModelStats model={model} />
          </div>

          <div className="lg:col-span-3 flex flex-col gap-5">
            <div className="flex-1">
              <GenerationPanel
                capabilities={capabilities}
                qualityPreset={qualityPreset}
                onChangeQuality={setQualityPreset}
                demoMode={demoMode}
                onChangeDemoMode={setDemoMode}
                demoSampleId={demoSampleId}
                onChangeDemoSampleId={setDemoSampleId}
                canGenerate={canGenerate}
                isGenerating={isGenerating}
                jobStatus={jobStatus}
                currentStage={currentStage}
                errorMessage={errorMessage}
                onGenerate={handleGenerate}
              />
            </div>
            <ExportPanel modelId={model?.id || null} />
          </div>
        </div>
      </main>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
