import importlib.util
from pathlib import Path
from PIL import Image
from app.core.logging import logger


def is_rembg_available() -> bool:
    return importlib.util.find_spec("rembg") is not None


def remove_background_if_requested(
    input_path: Path,
    output_path: Path,
    remove_background: bool,
) -> tuple[Path, str | None]:
    """
    Optionally remove background using rembg (lazy-imported to keep API startup fast).
    Never modifies the original image. Returns (resulting_path, warning_or_none).
    """
    if not remove_background:
        return input_path, None

    if not is_rembg_available():
        logger.warning("rembg requested but not available; falling back to preprocessed image.")
        return input_path, "Background removal (rembg) is not available in this environment; using original foreground."

    try:
        from rembg import remove as rembg_remove
    except Exception as exc:
        logger.warning("Failed to import rembg: %s", exc)
        return input_path, f"Background removal unavailable ({exc}); using original foreground."

    with Image.open(input_path) as img:
        rgba = img.convert("RGBA")
        result = rembg_remove(rgba)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        result.save(output_path, format="PNG")

    return output_path, None
