from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class HistoryItem(BaseModel):
    id: str
    job_id: str
    model_name: str
    status: str
    texture_available: bool
    polygon_count: int
    vertex_count: int
    file_size: int
    validation_status: str
    is_demo: bool
    preview_url: str
    original_image_url: Optional[str] = None
    created_at: datetime


class HistoryListResponse(BaseModel):
    items: list[HistoryItem]
    total: int
