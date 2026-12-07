"""Object detection helper using a pretrained torchvision model on CPU."""

import io
import os
import time
from typing import Any

import torch
from PIL import Image, UnidentifiedImageError
from torchvision.models.detection import (
    FasterRCNN_MobileNet_V3_Large_FPN_Weights,
    fasterrcnn_mobilenet_v3_large_fpn,
)
from torchvision.transforms.functional import to_tensor

# Only allow JPEG, PNG, and WebP images (checked via Pillow's decoded format).
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


def get_confidence_threshold() -> float:
    """Read the confidence threshold from CONFIDENCE_THRESHOLD (default 0.5)."""
    raw_value = os.getenv("CONFIDENCE_THRESHOLD", "0.5")
    try:
        threshold = float(raw_value)
    except ValueError as exc:
        raise ValueError(
            f"CONFIDENCE_THRESHOLD must be a number between 0 and 1, got {raw_value!r}."
        ) from exc

    if not 0.0 <= threshold <= 1.0:
        raise ValueError(
            f"CONFIDENCE_THRESHOLD must be between 0.0 and 1.0, got {threshold}."
        )
    return threshold


class ObjectDetector:
    """Wraps a pretrained Faster R-CNN MobileNetV3 model for CPU inference."""

    def __init__(self) -> None:
        # Load the default pretrained weights and their matching class label list.
        weights = FasterRCNN_MobileNet_V3_Large_FPN_Weights.DEFAULT
        self.labels: list[str] = weights.meta["categories"]

        # Load the model on CPU and switch it to evaluation mode for inference.
        self.device = torch.device("cpu")
        self.model = fasterrcnn_mobilenet_v3_large_fpn(weights=weights)
        self.model.to(self.device)
        self.model.eval()

    def detect_from_bytes(
        self, image_bytes: bytes, confidence_threshold: float
    ) -> dict[str, Any]:
        """Validate image format, run detection, and return metadata + detections."""
        # Open and decode the image, enforcing JPEG/PNG/WebP format.
        try:
            with Image.open(io.BytesIO(image_bytes)) as img:
                if img.format not in ALLOWED_IMAGE_FORMATS:
                    raise ValueError(
                        "Unsupported image format. Only JPEG, PNG, and WebP are allowed."
                    )
                img.load()
                width, height = img.size
                rgb_image = img.convert("RGB")
        except (UnidentifiedImageError, OSError) as exc:
            raise ValueError(
                "Uploaded file is not a valid image. Please upload a JPEG, PNG, or WebP image."
            ) from exc

        # Convert PIL image (H x W x 3, 0-255) into a float tensor (3 x H x W, 0.0-1.0).
        image_tensor = to_tensor(rgb_image).to(self.device)

        # Measure only the model forward pass so inference_time_ms is accurate.
        start_time = time.perf_counter()
        with torch.no_grad():
            outputs = self.model([image_tensor])
        inference_time_ms = round((time.perf_counter() - start_time) * 1000, 2)

        prediction = outputs[0]
        boxes = prediction["boxes"].tolist()
        scores = prediction["scores"].tolist()
        label_ids = prediction["labels"].tolist()

        # Keep only detections that meet or exceed the configured confidence threshold.
        detections: list[dict[str, Any]] = []
        for box, score, label_id in zip(boxes, scores, label_ids):
            if score < confidence_threshold:
                continue

            label_name = (
                self.labels[label_id]
                if 0 <= label_id < len(self.labels)
                else str(label_id)
            )
            detections.append(
                {
                    "label": label_name,
                    "score": round(float(score), 4),
                    "box": [round(float(coord), 2) for coord in box],
                }
            )

        return {
            "width": width,
            "height": height,
            "inference_time_ms": inference_time_ms,
            "detections": detections,
        }
