from fastapi import APIRouter

from app.config import settings
from app.schemas.model import SystemCapabilitiesResponse
from app.services.background_removal import is_rembg_available
from app.services.export_service import SUPPORTED_EXPORT_FORMATS
from app.services.triposr_service import triposr_service

router = APIRouter(tags=["health"])


@router.get("/api/health")
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "env": settings.APP_ENV}


@router.get("/api/capabilities", response_model=SystemCapabilitiesResponse)
def get_capabilities():
    active_device, cuda_ok, gpu_name = triposr_service.get_device_info()
    triposr_ok, triposr_msg = triposr_service.check_availability()
    return SystemCapabilitiesResponse(
        device_configured=settings.DEVICE,
        device_active=active_device,
        cuda_available=cuda_ok,
        gpu_name=gpu_name,
        triposr_available=triposr_ok,
        triposr_status_message=triposr_msg,
        rembg_available=is_rembg_available(),
        demo_mode_fallback=settings.DEMO_MODE_FALLBACK,
        supported_export_formats=list(SUPPORTED_EXPORT_FORMATS.keys()),
    )
