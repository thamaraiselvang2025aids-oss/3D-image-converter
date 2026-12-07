import sys
from pathlib import Path
from typing import Literal
import numpy as np
from PIL import Image

from app.config import settings
from app.core.errors import InferenceUnavailableError
from app.core.logging import logger


QualityPreset = Literal["draft", "standard", "high"]

PRESET_CONFIG = {
    "draft": {"mc_resolution": 128, "chunk_size": 4096},
    "standard": {"mc_resolution": 256, "chunk_size": 8192},
    "high": {"mc_resolution": 320, "chunk_size": 8192},
}


class TripoSRService:
    """
    Isolated TripoSR image-to-3D reconstruction service.
    Never fakes AI generation: if TripoSR repo or weights are unavailable,
    it reports the exact missing requirement.
    """

    def __init__(self) -> None:
        self._model = None
        self._active_device: str | None = None

    def get_device_info(self) -> tuple[str, bool, str | None]:
        try:
            import torch
            cuda_available = torch.cuda.is_available()
            gpu_name = torch.cuda.get_device_name(0) if cuda_available else None
        except Exception:
            cuda_available = False
            gpu_name = None
        configured = settings.DEVICE.lower()
        if configured == "cuda" and cuda_available:
            return "cuda", True, gpu_name
        return "cpu", cuda_available, gpu_name

    def check_availability(self) -> tuple[bool, str]:
        repo_path = Path(settings.TRIPOSR_REPO_PATH)
        tsr_init = repo_path / "tsr" / "system.py"
        if not tsr_init.exists():
            return (
                False,
                f"TripoSR source not found at '{repo_path}'. Clone stabilityai/TripoSR into backend/third_party/TripoSR to enable real AI inference, or use Demo Mode.",
            )
        device, cuda_ok, gpu_name = self.get_device_info()
        if settings.DEVICE.lower() == "cuda" and not cuda_ok:
            return (
                True,
                "TripoSR source found. CUDA unavailable; will run on CPU (slower inference).",
            )
        return True, f"TripoSR ready on {device.upper()}" + (f" ({gpu_name})" if gpu_name else "")

    def _ensure_repo_on_path(self) -> Path:
        repo_path = Path(settings.TRIPOSR_REPO_PATH).resolve()
        if not (repo_path / "tsr" / "system.py").exists():
            raise InferenceUnavailableError(
                "TripoSR is not installed in backend/third_party/TripoSR. "
                "Follow README.md to clone stabilityai/TripoSR and install its dependencies, or run in Demo Mode.",
                details={"expected_path": str(repo_path)},
            )
        if str(repo_path) not in sys.path:
            sys.path.insert(0, str(repo_path))
        return repo_path

    def _load_model(self, chunk_size: int) -> tuple[object, str]:
        self._ensure_repo_on_path()
        device, cuda_ok, _ = self.get_device_info()
        if settings.DEVICE.lower() == "cuda" and not cuda_ok:
            logger.warning("CUDA requested but not available; falling back to CPU for TripoSR.")

        if self._model is None or self._active_device != device:
            try:
                from tsr.system import TSR
            except Exception as exc:
                raise InferenceUnavailableError(
                    f"Failed to import TripoSR (tsr.system.TSR): {exc}. "
                    "Ensure TripoSR dependencies (einops, omegaconf, torchmcubes, etc.) are installed."
                ) from exc

            try:
                logger.info("Loading TripoSR model '%s' on %s...", settings.TRIPOSR_MODEL_ID, device)
                model = TSR.from_pretrained(
                    settings.TRIPOSR_MODEL_ID,
                    config_name="config.yaml",
                    weight_name="model.ckpt",
                )
                model.to(device)
                self._model = model
                self._active_device = device
            except Exception as exc:
                raise InferenceUnavailableError(
                    f"Could not load TripoSR weights '{settings.TRIPOSR_MODEL_ID}': {exc}. "
                    "Check internet access / HuggingFace cache and model weights configuration."
                ) from exc

        self._model.renderer.set_chunk_size(chunk_size)
        return self._model, self._active_device

    def reconstruct(
        self,
        processed_image_path: Path,
        raw_output_path: Path,
        quality_preset: QualityPreset = "standard",
    ) -> Path:
        """
        Run TripoSR single-image 3D reconstruction and save the raw mesh to raw_output_path.
        """
        preset = PRESET_CONFIG.get(quality_preset, PRESET_CONFIG["standard"])
        model, device = self._load_model(chunk_size=preset["chunk_size"])

        try:
            from tsr.utils import resize_foreground
        except Exception:
            resize_foreground = None

        with Image.open(processed_image_path) as img:
            if img.mode == "RGBA":
                if resize_foreground is not None:
                    img = resize_foreground(img, 0.85)
                img_arr = np.array(img).astype(np.float32) / 255.0
                rgb = img_arr[:, :, :3] * img_arr[:, :, 3:4] + (1.0 - img_arr[:, :, 3:4]) * 0.5
                pil_input = Image.fromarray((rgb * 255.0).astype(np.uint8))
            else:
                pil_input = img.convert("RGB")

        try:
            import torch
            with torch.no_grad():
                scene_codes = model([pil_input], device=device)
                meshes = model.extract_mesh(
                    scene_codes,
                    has_vertex_color=True,
                    resolution=preset["mc_resolution"],
                )
        except Exception as exc:
            if "OutOfMemoryError" in type(exc).__name__ or "CUDA out of memory" in str(exc):
                raise InferenceUnavailableError(
                    "GPU ran out of memory during TripoSR inference. Try 'draft' preset or set DEVICE=cpu in backend/.env."
                ) from exc
            raise RuntimeError(f"TripoSR inference failed: {exc}") from exc

        if not meshes:
            raise RuntimeError("TripoSR returned no meshes.")

        raw_output_path.parent.mkdir(parents=True, exist_ok=True)
        meshes[0].export(str(raw_output_path))
        return raw_output_path


triposr_service = TripoSRService()
