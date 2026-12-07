import uuid
from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError, ValidationError
from app.core.job_manager import run_generation_job
from app.db.database import get_db
from app.db.models import GenerationJob, UploadedImage
from app.schemas.job import GenerateRequest, GenerateResponse, JobStatusResponse

router = APIRouter(tags=["generation"])


@router.post("/api/generate", response_model=GenerateResponse)
def start_generation(
    payload: GenerateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if payload.demo_mode:
        raise ValidationError("Demo Mode has been removed. Upload an image for AI 3D reconstruction.")
    if not payload.image_id:
        raise ValidationError("An uploaded image_id is required.")
    img = db.query(UploadedImage).filter(UploadedImage.id == payload.image_id).first()
    if not img:
        raise NotFoundError(f"Uploaded image '{payload.image_id}' not found.")

    job_id = uuid.uuid4().hex
    job = GenerationJob(
        id=job_id,
        image_id=payload.image_id,
        status="QUEUED",
        current_stage="Queued for processing",
        quality_preset=payload.quality_preset,
        remove_background=payload.remove_background,
        is_demo=False,
        demo_sample_id=None,
    )
    db.add(job)
    db.commit()

    background_tasks.add_task(run_generation_job, job_id)

    return GenerateResponse(
        job_id=job.id,
        status=job.status,
        current_stage=job.current_stage,
        is_demo=job.is_demo,
    )


@router.get("/api/status/{job_id}", response_model=JobStatusResponse)
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    job = db.query(GenerationJob).filter(GenerationJob.id == job_id).first()
    if not job:
        raise NotFoundError(f"Generation job '{job_id}' not found.")

    return JobStatusResponse(
        job_id=job.id,
        status=job.status,  # type: ignore[arg-type]
        current_stage=job.current_stage,
        is_demo=job.is_demo,
        model_id=job.model.id if job.model else None,
        error_message=job.error_message,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )
