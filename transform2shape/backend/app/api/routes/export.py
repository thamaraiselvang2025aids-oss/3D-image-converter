from pathlib import Path
from fastapi import APIRouter, Depends, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.core.errors import NotFoundError
from app.db.database import get_db
from app.db.models import GeneratedModel
from app.services.export_service import export_model_file

router = APIRouter(tags=["export"])


@router.get("/api/export/{model_id}/{fmt}")
def export_model(
    model_id: str,
    fmt: str,
    scale_mm: float | None = Query(default=None, gt=0, le=5000),
    db: Session = Depends(get_db),
):
    m = db.query(GeneratedModel).filter(GeneratedModel.id == model_id).first()
    if not m:
        raise NotFoundError(f"Model '{model_id}' not found.")

    source_glb = Path(m.model_file_path)
    export_dir = settings.OUTPUTS_DIR / m.id / "exports"

    export_path, media_type, download_filename = export_model_file(
        source_glb_path=source_glb,
        export_dir=export_dir,
        model_id=m.id,
        model_name=m.model_name,
        fmt=fmt,
        scale_mm=scale_mm,
    )

    return FileResponse(
        path=export_path,
        media_type=media_type,
        filename=download_filename,
    )
