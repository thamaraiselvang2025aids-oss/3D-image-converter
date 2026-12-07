from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import export, generation, health, models, upload
from app.config import settings
from app.core.errors import register_exception_handlers
from app.core.logging import logger
from app.db.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.ensure_directories()
    init_db()
    logger.info("Transform2Shape API started (env=%s)", settings.APP_ENV)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    description="AI-Powered Image to 3D Model Generation Platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

app.include_router(health.router)
app.include_router(upload.router)
app.include_router(generation.router)
app.include_router(models.router)
app.include_router(export.router)
