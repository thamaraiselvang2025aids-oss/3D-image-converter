import { useRef, useState } from "react";
import { AlertTriangle, Image as ImageIcon, RefreshCw, Trash2, UploadCloud, Eye } from "lucide-react";
import type { UploadImageResponse } from "../../types/generation";
import { formatBytes } from "../../utils/format";
import { validateClientImageFile } from "../../utils/imageValidation";
import { previewPreprocess, resolveApiUrl } from "../../services/api";

interface UploadPanelProps {
  uploadedImage: UploadImageResponse | null;
  isUploading: boolean;
  removeBackground: boolean;
  onToggleRemoveBackground: (val: boolean) => void;
  onFileSelected: (file: File) => void;
  onRemoveImage: () => void;
  onValidationError: (msg: string) => void;
}

export default function UploadPanel({
  uploadedImage,
  isUploading,
  removeBackground,
  onToggleRemoveBackground,
  onFileSelected,
  onRemoveImage,
  onValidationError,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string | null>(null);
  const [showingProcessed, setShowingProcessed] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preprocessWarning, setPreprocessWarning] = useState<string | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const err = validateClientImageFile(file);
    if (err) {
      onValidationError(err);
      return;
    }
    setProcessedPreviewUrl(null);
    setShowingProcessed(false);
    setPreprocessWarning(null);
    onFileSelected(file);
  };

  const handleGeneratePreprocessPreview = async () => {
    if (!uploadedImage) return;
    setPreviewLoading(true);
    setPreprocessWarning(null);
    try {
      const res = await previewPreprocess(uploadedImage.image_id, removeBackground);
      setProcessedPreviewUrl(resolveApiUrl(res.processed_preview_url));
      setShowingProcessed(true);
      if (res.warning) setPreprocessWarning(res.warning);
    } catch (err) {
      onValidationError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setPreviewLoading(false);
    }
  };

  const activeImgSrc =
    showingProcessed && processedPreviewUrl
      ? processedPreviewUrl
      : uploadedImage
      ? resolveApiUrl(uploadedImage.preview_url)
      : "";

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
          1. Input Image
        </h2>
        {uploadedImage && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors"
              title="Replace image"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setProcessedPreviewUrl(null);
                setShowingProcessed(false);
                onRemoveImage();
              }}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
              title="Remove image"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {!uploadedImage ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex-1 min-h-[220px] cursor-pointer rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-all ${
            dragging
              ? "border-cyan-400 bg-cyan-500/10"
              : "border-white/15 bg-white/[0.02] hover:border-violet-400/50 hover:bg-white/[0.04]"
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-white">
            {isUploading ? "Validating & uploading..." : "Drag & drop an object photo"}
          </p>
          <p className="mt-1 text-xs text-slate-400">or click to browse files</p>
          <p className="mt-3 text-[11px] font-mono text-slate-500">JPG, JPEG, PNG, WEBP · Max 10 MB</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-white/10 bg-[#08090f]">
            <img
              src={activeImgSrc}
              alt={uploadedImage.filename}
              className="h-full w-full object-contain"
            />
            <span className="absolute top-2.5 left-2.5 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-mono text-slate-200 border border-white/10">
              {showingProcessed ? "PROCESSED PREVIEW" : "ORIGINAL"}
            </span>
          </div>

          {/* Before / After toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowingProcessed(false)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-medium border transition-colors ${
                !showingProcessed
                  ? "border-violet-500/50 bg-violet-500/15 text-white"
                  : "border-white/10 bg-white/[0.02] text-slate-400 hover:text-white"
              }`}
            >
              Original
            </button>
            <button
              type="button"
              onClick={() => {
                if (processedPreviewUrl) {
                  setShowingProcessed(true);
                } else {
                  handleGeneratePreprocessPreview();
                }
              }}
              disabled={previewLoading}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium border transition-colors ${
                showingProcessed
                  ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                  : "border-white/10 bg-white/[0.02] text-slate-400 hover:text-white"
              }`}
            >
              <Eye className="h-3 w-3" />
              {previewLoading ? "Processing..." : processedPreviewUrl ? "Processed" : "Preview Prep"}
            </button>
          </div>

          {/* File metadata */}
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-slate-300">
              <span className="truncate max-w-[160px] font-medium flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-violet-300 shrink-0" />
                {uploadedImage.filename}
              </span>
              <span className="font-mono text-slate-400">{formatBytes(uploadedImage.file_size)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
              <span>Dimensions</span>
              <span>
                {uploadedImage.width} × {uploadedImage.height} px
              </span>
            </div>
          </div>

          {preprocessWarning && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{preprocessWarning}</span>
            </div>
          )}

          {uploadedImage.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Image Quality Warnings
              </div>
              <ul className="space-y-1 text-[11px] text-amber-200/90 list-disc pl-4">
                {uploadedImage.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Background removal toggle */}
      <label className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 cursor-pointer">
        <div>
          <span className="block text-xs font-medium text-slate-200">Remove Background (rembg)</span>
          <span className="block text-[11px] text-slate-400">Preserves original image separately</span>
        </div>
        <input
          type="checkbox"
          checked={removeBackground}
          onChange={(e) => {
            onToggleRemoveBackground(e.target.checked);
            setProcessedPreviewUrl(null);
            setShowingProcessed(false);
          }}
          className="h-4 w-4 accent-violet-500 rounded cursor-pointer"
        />
      </label>

      {/* Capture tips */}
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3 text-[11px] text-slate-400 leading-relaxed">
        <span className="font-medium text-slate-300 block mb-1">Tips for best results:</span>
        Use a well-lit photo of a single centered object with minimal occlusion. Hidden back surfaces are estimated by AI.
      </div>
    </div>
  );
}
