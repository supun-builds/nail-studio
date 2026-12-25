"""Finds nails in a photo.

Everything else depends only on `NailSegmenter`, so replacing the model later
means writing one new class here and changing `get_segmenter`.
"""

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from threading import Lock
from typing import Protocol

import numpy as np

from app.core.config import settings


@dataclass
class NailMask:
    mask: np.ndarray  # bool, same height and width as the photo
    confidence: float


class NailSegmenter(Protocol):
    def segment(self, rgb: np.ndarray) -> list[NailMask]: ...


class ModelNotInstalled(RuntimeError):
    pass


class YoloNailSegmenter:
    def __init__(self, weights: Path, min_confidence: float):
        if not weights.is_file():
            raise ModelNotInstalled(f"No model file at {weights}")
        # Imported here so the service starts fast and tests don't need PyTorch.
        from ultralytics import YOLO

        self._model = YOLO(str(weights), task="segment")
        self._min_confidence = min_confidence
        self._lock = Lock()  # a YOLO object must not be shared by two threads at once

    def segment(self, rgb: np.ndarray) -> list[NailMask]:
        with self._lock:
            result = self._model.predict(
                np.ascontiguousarray(rgb[..., ::-1]),  # Ultralytics expects BGR
                conf=self._min_confidence,
                retina_masks=True,  # masks at photo resolution, so smoother edges
                verbose=False,
            )[0]
        if result.masks is None:
            return []
        masks = result.masks.data.cpu().numpy() > 0.5
        scores = result.boxes.conf.cpu().numpy()
        return [NailMask(m, float(s)) for m, s in zip(masks, scores) if m.any()]


@lru_cache(maxsize=1)
def get_segmenter() -> NailSegmenter:
    return YoloNailSegmenter(settings.model_path, settings.min_confidence)
