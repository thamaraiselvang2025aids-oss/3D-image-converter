import json
import shutil
from pathlib import Path
from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.routes.auth import get_optional_current_user
from app.config import settings
from app.core.errors import NotFoundError
from app.db.database import get_db
from app.db.models import GeneratedModel, User
from app.schemas.history import HistoryItem, HistoryListResponse
from app.schemas.model import ModelMetadataResponse, NormalizedDimensions

router = APIRouter(tags=["models"])


def _assert_model_access(m: GeneratedModel | None, current_user: User | None, model_id: str) -> GeneratedModel:
    expected_user_id = current_user.id if current_user else None
    if not m or m.user_id != expected_user_id:
        raise NotFoundError(f"Model '{model_id}' not found.")
    return m


@router.get("/api/models/history", response_model=HistoryListResponse)
def get_models_history(
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    if not current_user:
        return HistoryListResponse(items=[], total=0)
    models = (
        db.query(GeneratedModel)
        .filter(GeneratedModel.user_id == current_user.id)
        .order_by(GeneratedModel.created_at.desc())
        .all()
    )
    items = []
    for m in models:
        job_status = m.job.status if m.job else "COMPLETED"
        orig_url = f"/api/uploads/{m.job.image_id}" if (m.job and m.job.image_id) else None
        items.append(
            HistoryItem(
                id=m.id,
                job_id=m.job_id,
                model_name=m.model_name,
                status=job_status,
                texture_available=m.texture_available,
                polygon_count=m.polygon_count,
                vertex_count=m.vertex_count,
                file_size=m.file_size,
                validation_status=m.validation_status,
                is_demo=m.is_demo,
                preview_url=f"/api/models/{m.id}/preview",
                original_image_url=orig_url,
                created_at=m.created_at,
            )
        )
    return HistoryListResponse(items=items, total=len(items))


@router.get("/api/models/{model_id}", response_model=ModelMetadataResponse)
def get_model_metadata(
    model_id: str,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    m = _assert_model_access(
        db.query(GeneratedModel).filter(GeneratedModel.id == model_id).first(),
        current_user,
        model_id,
    )

    val_details = json.loads(m.validation_details) if m.validation_details else {}
    norm_dims_raw = json.loads(m.normalized_dimensions) if m.normalized_dimensions else {"x": 1.0, "y": 1.0, "z": 1.0}
    orig_url = f"/api/uploads/{m.job.image_id}" if (m.job and m.job.image_id) else None
    proc_url = f"/api/uploads/{m.job.image_id}/processed" if (m.job and m.job.image_id and m.processed_image_path) else None

    return ModelMetadataResponse(
        id=m.id,
        job_id=m.job_id,
        model_name=m.model_name,
        texture_available=m.texture_available,
        polygon_count=m.polygon_count,
        vertex_count=m.vertex_count,
        file_size=m.file_size,
        validation_status=m.validation_status,
        validation_details=val_details,
        normalized_dimensions=NormalizedDimensions(**norm_dims_raw),
        is_demo=m.is_demo,
        preview_url=f"/api/models/{m.id}/preview",
        original_image_url=orig_url,
        processed_image_url=proc_url,
        created_at=m.created_at,
    )


@router.get("/api/models/{model_id}/preview")
def preview_model_glb(
    model_id: str,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    m = _assert_model_access(
        db.query(GeneratedModel).filter(GeneratedModel.id == model_id).first(),
        current_user,
        model_id,
    )
    path = Path(m.model_file_path).resolve()
    if not path.exists():
        raise NotFoundError("Generated GLB file not found on disk.")
    return FileResponse(path, media_type="model/gltf-binary", filename=f"{m.id}.glb")


@router.delete("/api/models/{model_id}")
def delete_model(
    model_id: str,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    m = _assert_model_access(
        db.query(GeneratedModel).filter(GeneratedModel.id == model_id).first(),
        current_user,
        model_id,
    )

    # Safely remove model output directory if inside OUTPUTS_DIR
    model_dir = (settings.OUTPUTS_DIR / m.id).resolve()
    if model_dir.exists() and settings.OUTPUTS_DIR.resolve() in model_dir.parents:
        shutil.rmtree(model_dir, ignore_errors=True)

    db.delete(m)
    db.commit()
    return {"deleted": True, "model_id": model_id}
