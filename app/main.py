"""FastAPI service exposing /health, /detect, and /metrics endpoints."""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator

from app.detector import ObjectDetector, get_confidence_threshold

# Limit uploads to 5 MB so large files cannot exhaust server memory.
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def get_allowed_origins() -> list[str]:
    """Return allowed CORS origins from ALLOWED_ORIGINS plus Vite dev origins."""
    origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
    raw_origins = os.getenv("ALLOWED_ORIGINS", "")

    for origin in raw_origins.split(","):
        cleaned = origin.strip().rstrip("/")
        # Ignore empty entries and never allow a wildcard origin.
        if cleaned and cleaned != "*" and cleaned not in origins:
            origins.append(cleaned)

    return origins


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the object detection model once when the server starts."""
    app.state.detector = ObjectDetector()
    yield


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    application = FastAPI(
        title="Object Detection API",
        description="Simple CPU object detection service using FastAPI and torchvision.",
        lifespan=lifespan,
    )

    # Allow browser requests only from explicitly listed frontend origins.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=get_allowed_origins(),
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    # Attach Prometheus middleware and expose request metrics at GET /metrics.
    Instrumentator().instrument(application).expose(application)

    @application.get("/health")
    def health_check() -> dict[str, str]:
        """Return service health status."""
        return {"status": "ok"}

    @application.post("/detect")
    async def detect_objects(
        request: Request, file: UploadFile = File(...)
    ) -> dict[str, object]:
        """Validate an uploaded image and return detections, size, and timing."""
        # Read up to MAX_UPLOAD_BYTES + 1 so oversized uploads are rejected early.
        image_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        if len(image_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail="File is too large. Maximum allowed size is 5 MB.",
            )

        try:
            threshold = get_confidence_threshold()
        except ValueError as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc

        detector: ObjectDetector = request.app.state.detector
        try:
            result = detector.detect_from_bytes(image_bytes, threshold)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

        return {
            "confidence_threshold": threshold,
            "width": result["width"],
            "height": result["height"],
            "inference_time_ms": result["inference_time_ms"],
            "detections": result["detections"],
        }

    return application


app = create_app()
