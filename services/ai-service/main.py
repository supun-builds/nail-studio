from fastapi import FastAPI

from app.api.segment import router as segment_router
from app.core.config import settings

app = FastAPI(
    title="Nail Studio AI Service",
    description="AI and computer vision service for virtual nail try-on",
    version="0.1.0",
)
app.include_router(segment_router, prefix="/api/v1")


@app.get("/")
def root():
    return {"message": "Nail Studio AI Service is running"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "ai-service",
        "model_installed": settings.model_path.is_file(),
    }
