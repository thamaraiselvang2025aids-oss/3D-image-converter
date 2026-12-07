import json
import time
import uuid
from pathlib import Path
from sqlalchemy.orm import Session

from app.config import settings
from app.core.logging import logger
from app.db.database import SessionLocal
from app.db.models import GeneratedModel, GenerationJob, UploadedImage, utc_now
from app.services.background_removal import remove_background_if_requested
from app.services.demo_mode import get_or_create_demo_model
from app.services.mesh_stats import process_and_validate_mesh
from app.services.opencv_preprocess import preprocess_image_opencv
from app.services.sf3d_service import sf3d_service
from app.services.triposr_service import triposr_service


def select_reconstruction_backend() -> str:
    """Resolve the active 3D reconstruction backend ('sf3d' or 'triposr')."""
    configured = settings.RECONSTRUCTION_BACKEND.strip().lower()
    if configured == "sf3d":
        return "sf3d"
    if configured == "triposr":
        return "triposr"
    if configured == "auto":
        sf3d_ok, _ = sf3d_service.check_availability()
        return "sf3d" if sf3d_ok else "triposr"
    raise ValueError(
        f"Unsupported RECONSTRUCTION_BACKEND '{settings.RECONSTRUCTION_BACKEND}'. "
        "Expected 'auto', 'sf3d', or 'triposr'."
    )


def _update_job(db: Session, job: GenerationJob, status: str, stage: str, error: str | None = None) -> None:
    job.status = status
    job.current_stage = stage
    job.error_message = error
    job.updated_at = utc_now()
    db.commit()


def run_generation_job(job_id: str) -> None:
    """
    Execute the image-to-3D pipeline asynchronously in a background worker.
    Replaceable with Celery/Redis in production.
    """
    db = SessionLocal()
    try:
        job = db.query(GenerationJob).filter(GenerationJob.id == job_id).first()
        if not job:
            logger.error("Job %s not found in worker.", job_id)
            return

        existing_model = db.query(GeneratedModel).filter(GeneratedModel.job_id == job_id).first()
        if existing_model:
            _update_job(db, job, "COMPLETED", "3D model is ready", error=None)
            logger.info("Generation job %s already has a model; skipping duplicate execution.", job_id)
            return

        model_id = uuid.uuid4().hex
        output_dir = settings.OUTPUTS_DIR / model_id
        output_dir.mkdir(parents=True, exist_ok=True)
        processed_glb_path = output_dir / "model.glb"

        if job.is_demo:
            _update_job(db, job, "PREPROCESSING", "Preparing Demo Mode sample")
            time.sleep(0.4)
            _update_job(db, job, "GENERATING", "Loading procedural demo sample (not AI-generated)")
            time.sleep(0.5)
            demo_glb_path, demo_name = get_or_create_demo_model(job.demo_sample_id)

            _update_job(db, job, "POSTPROCESSING", "Analyzing demo mesh geometry with Trimesh")
            analysis = process_and_validate_mesh(demo_glb_path, processed_glb_path)

            orig_img_path = None
            proc_img_path = None
            if job.image_id:
                img_rec = db.query(UploadedImage).filter(UploadedImage.id == job.image_id).first()
                if img_rec:
                    orig_img_path = img_rec.original_path
                    proc_img_path = img_rec.processed_path

            record = GeneratedModel(
                id=model_id,
                job_id=job.id,
                model_name=demo_name,
                original_image_path=orig_img_path,
                processed_image_path=proc_img_path,
                model_file_path=str(analysis.processed_glb_path),
                raw_model_file_path=str(demo_glb_path),
                texture_available=analysis.texture_available,
                polygon_count=analysis.polygon_count,
                vertex_count=analysis.vertex_count,
                file_size=analysis.file_size,
                validation_status=analysis.validation_status,
                validation_details=json.dumps(analysis.validation_details),
                normalized_dimensions=json.dumps(analysis.normalized_dimensions),
                is_demo=True,
            )
            db.add(record)
            db.commit()
            _update_job(db, job, "COMPLETED", "Demo sample ready")
            return

        # Real AI Reconstruction Pipeline
        if not job.image_id:
            raise ValueError("No image_id associated with generation job.")

        img_rec = db.query(UploadedImage).filter(UploadedImage.id == job.image_id).first()
        if not img_rec:
            raise ValueError(f"Uploaded image '{job.image_id}' not found.")

        original_path = Path(img_rec.original_path)
        if not original_path.exists():
            raise ValueError("Original uploaded image file is missing on disk.")

        # Stage 1: PREPROCESSING
        _update_job(db, job, "PREPROCESSING", "Preprocessing image with OpenCV")
        preprocessed_path = settings.UPLOADS_DIR / f"{img_rec.id}_preprocessed.png"
        preprocess_image_opencv(original_path, preprocessed_path)

        final_input_path = preprocessed_path
        if job.remove_background:
            _update_job(db, job, "PREPROCESSING", "Removing background with rembg")
            bg_removed_path = settings.UPLOADS_DIR / f"{img_rec.id}_nobg.png"
            final_input_path, bg_warning = remove_background_if_requested(
                preprocessed_path, bg_removed_path, remove_background=True
            )
            if bg_warning:
                logger.warning(bg_warning)

        img_rec.processed_path = str(final_input_path)
        db.commit()

        # Stage 2: GENERATING (SF3D or TripoSR)
        backend = select_reconstruction_backend()
        if backend == "sf3d":
            _update_job(db, job, "GENERATING", "Running Stable Fast 3D AI reconstruction")
            raw_mesh_path = output_dir / "raw_sf3d.glb"
            sf3d_service.reconstruct(
                processed_image_path=final_input_path,
                raw_output_path=raw_mesh_path,
            )
        else:
            _update_job(db, job, "GENERATING", "Running TripoSR AI 3D reconstruction")
            raw_mesh_path = output_dir / "raw_triposr.glb"
            triposr_service.reconstruct(
                processed_image_path=final_input_path,
                raw_output_path=raw_mesh_path,
                quality_preset=job.quality_preset,  # type: ignore[arg-type]
            )

        # Stage 3: POSTPROCESSING (Trimesh validation & normalization)
        _update_job(db, job, "POSTPROCESSING", "Validating and normalizing 3D mesh")
        analysis = process_and_validate_mesh(raw_mesh_path, processed_glb_path)

        base_name = Path(img_rec.original_filename).stem or f"Model_{model_id[:6]}"
        record = GeneratedModel(
            id=model_id,
            job_id=job.id,
            model_name=base_name,
            original_image_path=str(original_path),
            processed_image_path=str(final_input_path),
            model_file_path=str(analysis.processed_glb_path),
            raw_model_file_path=str(raw_mesh_path),
            texture_available=analysis.texture_available,
            polygon_count=analysis.polygon_count,
            vertex_count=analysis.vertex_count,
            file_size=analysis.file_size,
            validation_status=analysis.validation_status,
            validation_details=json.dumps(analysis.validation_details),
            normalized_dimensions=json.dumps(analysis.normalized_dimensions),
            is_demo=False,
        )
        db.add(record)
        db.commit()
        _update_job(db, job, "COMPLETED", "3D model reconstruction complete")

    except Exception as exc:
        logger.exception("Generation job %s failed: %s", job_id, exc)
        job = db.query(GenerationJob).filter(GenerationJob.id == job_id).first()
        if job:
            _update_job(db, job, "FAILED", "Generation failed", error=str(exc))
    finally:
        db.close()
