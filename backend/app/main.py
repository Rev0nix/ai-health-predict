"""FastAPI application entry point for AI Health Predict."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import *  # noqa: F401, F403
from app.routes import admin, assessments, auth, chatbot, history, predictions, users
from app.services.auth_service import ensure_default_admin
from app.utils.logger import logger

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables and optional admin seed on startup."""
    Base.metadata.create_all(bind=engine)
    if settings.admin_password:
        db = SessionLocal()
        try:
            ensure_default_admin(db, settings.admin_email, settings.admin_password)
        finally:
            db.close()
    logger.info("AI Health Predict API started in %s mode", settings.app_env)
    yield


app = FastAPI(
    title="AI Health Predict – Smart Healthcare Assistant API",
    description=(
        "REST API for educational ML-assisted health risk screening, BMI calculation, "
        "longitudinal health history, and preventive wellness guidance. "
        "Not a clinically validated medical diagnostic device."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    """Prevent internal stack traces from leaking in API responses."""
    logger.error("Unhandled API exception: %s", type(exc).__name__)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected server error occurred."},
    )


plots_dir = Path(__file__).resolve().parent / "ml" / "models" / "plots"
if plots_dir.exists():
    app.mount("/api/ml-plots", StaticFiles(directory=str(plots_dir)), name="ml-plots")

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(predictions.router)
app.include_router(assessments.router)
app.include_router(history.router)
app.include_router(chatbot.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["System"])
def health_check():
    """Return API health status."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
    }
