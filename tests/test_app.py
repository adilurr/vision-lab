"""Pytest tests for the FastAPI object detection service."""

import io
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

from app.main import MAX_UPLOAD_BYTES, app, create_app

# Locate the small sample image stored alongside this test file.
SAMPLE_IMAGE_PATH = Path(__file__).parent / "sample.png"


def test_health() -> None:
    """GET /health should return HTTP 200 and status ok."""
    # Using TestClient as a context manager runs FastAPI's startup lifespan.
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_detect_valid_image() -> None:
    """POST /detect should return dimensions, inference time, and detections."""
    with TestClient(app) as client:
        with SAMPLE_IMAGE_PATH.open("rb") as image_file:
            response = client.post(
                "/detect",
                files={"file": ("sample.png", image_file, "image/png")},
            )

    assert response.status_code == 200
    body = response.json()
    assert body["width"] == 128
    assert body["height"] == 128
    assert isinstance(body["inference_time_ms"], float)
    assert body["inference_time_ms"] >= 0
    assert "confidence_threshold" in body
    assert isinstance(body["detections"], list)

    # Verify the structure of any detections returned by the model.
    for detection in body["detections"]:
        assert isinstance(detection["label"], str)
        assert isinstance(detection["score"], float)
        assert isinstance(detection["box"], list)
        assert len(detection["box"]) == 4


def test_detect_invalid_file() -> None:
    """POST /detect should return HTTP 400 when given a non-image file."""
    with TestClient(app) as client:
        response = client.post(
            "/detect",
            files={"file": ("not_an_image.txt", b"hello world", "text/plain")},
        )

    assert response.status_code == 400
    assert "valid image" in response.json()["detail"].lower()


def test_detect_unsupported_image_format() -> None:
    """POST /detect should reject image formats other than JPEG, PNG, and WebP."""
    gif_buffer = io.BytesIO()
    Image.new("RGB", (32, 32), color="red").save(gif_buffer, format="GIF")
    gif_buffer.seek(0)

    with TestClient(app) as client:
        response = client.post(
            "/detect",
            files={"file": ("sample.gif", gif_buffer, "image/gif")},
        )

    assert response.status_code == 400
    assert "jpeg, png, and webp" in response.json()["detail"].lower()


def test_detect_file_too_large() -> None:
    """POST /detect should return HTTP 413 for uploads larger than 5 MB."""
    oversized_bytes = b"a" * (MAX_UPLOAD_BYTES + 1)

    with TestClient(app) as client:
        response = client.post(
            "/detect",
            files={"file": ("large.png", oversized_bytes, "image/png")},
        )

    assert response.status_code == 413
    assert "5 mb" in response.json()["detail"].lower()


def test_cors_origins_and_no_wildcard(monkeypatch) -> None:
    """CORS should allow localhost:5173 and ALLOWED_ORIGINS, never '*'."""
    monkeypatch.setenv(
        "ALLOWED_ORIGINS", "https://frontend.example.com, *"
    )
    configured_app = create_app()

    with TestClient(configured_app) as client:
        dev_res = client.get(
            "/health", headers={"Origin": "http://localhost:5173"}
        )
        prod_res = client.get(
            "/health", headers={"Origin": "https://frontend.example.com"}
        )
        blocked_res = client.get(
            "/health", headers={"Origin": "https://other.example.com"}
        )

    assert dev_res.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert (
        prod_res.headers.get("access-control-allow-origin")
        == "https://frontend.example.com"
    )
    assert "access-control-allow-origin" not in blocked_res.headers
