from pathlib import Path
import trimesh

from app.core.errors import NotFoundError, ValidationError

SUPPORTED_EXPORT_FORMATS = {
    "glb": {"media_type": "model/gltf-binary", "extension": ".glb"},
    "obj": {"media_type": "text/plain", "extension": ".obj"},
    "stl": {"media_type": "model/stl", "extension": ".stl"},
}


def export_model_file(source_glb_path: Path, export_dir: Path, model_id: str, model_name: str, fmt: str) -> tuple[Path, str, str]:
    """
    Validate model and export format, convert via Trimesh if needed, and return
    (export_path, media_type, download_filename).
    """
    fmt_lower = fmt.lower().strip()
    if fmt_lower not in SUPPORTED_EXPORT_FORMATS:
        raise ValidationError(
            f"Unsupported export format '{fmt}'. Supported formats: {', '.join(SUPPORTED_EXPORT_FORMATS.keys())}."
        )

    if not source_glb_path.exists():
        raise NotFoundError("Generated model file does not exist on disk.")

    safe_stem = "".join(c if c.isalnum() or c in "-_" else "_" for c in model_name).strip("_") or f"model_{model_id[:8]}"
    info = SUPPORTED_EXPORT_FORMATS[fmt_lower]
    download_filename = f"{safe_stem}{info['extension']}"

    if fmt_lower == "glb":
        return source_glb_path, info["media_type"], download_filename

    export_dir.mkdir(parents=True, exist_ok=True)
    target_path = export_dir / f"{model_id}.{fmt_lower}"

    if not target_path.exists():
        mesh = trimesh.load(str(source_glb_path), force="mesh")
        exported_data = mesh.export(file_type=fmt_lower)
        if isinstance(exported_data, str):
            target_path.write_text(exported_data, encoding="utf-8")
        else:
            target_path.write_bytes(exported_data)

    return target_path, info["media_type"], download_filename
