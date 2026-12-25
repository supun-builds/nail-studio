"""Finds nails in a photo.

Everything else depends only on `NailSegmenter`, so replacing the model later
means writing one new class here and changing `get_segmenter`.
"""

from collections.abc import Callable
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


MAX_REFINED = 20  # keeps one photo's work bounded
CROP_REACH = 3.0  # from the nail's centre, in nail lengths; the model needs some finger around it
SAME_NAIL = 0.6  # overlap needed to trust the closer look

Predict = Callable[[list[np.ndarray]], list[list[NailMask]]]


def overlap(a: np.ndarray, b: np.ndarray) -> float:
    return np.count_nonzero(a & b) / max(1, np.count_nonzero(a | b))


def refine_masks(image: np.ndarray, nails: list[NailMask], predict: Predict) -> list[NailMask]:
    """Look at each nail again, zoomed in.

    The model draws masks on a coarse grid, so in a whole-hand photo one grid cell
    can be 8 pixels wide and the edge near the cuticle is a guess. A crop around
    the nail gets a much finer grid. If the closer look disagrees, keep the first.
    """
    height, width = image.shape[:2]
    refined = sorted(nails, key=lambda nail: nail.confidence, reverse=True)
    windows: dict[int, tuple[slice, slice]] = {}
    for i, nail in enumerate(refined[:MAX_REFINED]):
        ys, xs = np.where(nail.mask)
        reach = int(max(np.ptp(xs), np.ptp(ys)) * CROP_REACH) + 1
        x, y = int(xs.min() + xs.max()) // 2, int(ys.min() + ys.max()) // 2
        rows = slice(max(0, y - reach), min(height, y + reach))
        cols = slice(max(0, x - reach), min(width, x + reach))
        # The photo is already a close-up: a crop would add no detail.
        if max(rows.stop - rows.start, cols.stop - cols.start) < 0.8 * max(height, width):
            windows[i] = (rows, cols)
    if not windows:
        return refined

    found = predict([image[window] for window in windows.values()])
    for (i, window), candidates in zip(windows.items(), found, strict=True):
        first = refined[i].mask[window]
        best = max(candidates, key=lambda nail: overlap(nail.mask, first), default=None)
        if best is not None and overlap(best.mask, first) >= SAME_NAIL:
            mask = np.zeros((height, width), bool)
            mask[window] = best.mask
            refined[i] = NailMask(mask, refined[i].confidence)
    return refined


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
        image = np.ascontiguousarray(rgb[..., ::-1])  # Ultralytics expects BGR
        with self._lock:
            return refine_masks(image, self._predict([image])[0], self._predict)

    def _predict(self, images: list[np.ndarray]) -> list[list[NailMask]]:
        results = self._model.predict(
            [np.ascontiguousarray(image) for image in images],
            conf=self._min_confidence,
            retina_masks=True,  # masks at photo resolution, so smoother edges
            verbose=False,
        )
        return [self._nails(result) for result in results]

    @staticmethod
    def _nails(result) -> list[NailMask]:
        if result.masks is None:
            return []
        masks = result.masks.data.cpu().numpy() > 0.5
        scores = result.boxes.conf.cpu().numpy()
        return [NailMask(m, float(s)) for m, s in zip(masks, scores) if m.any()]


@lru_cache(maxsize=1)
def get_segmenter() -> NailSegmenter:
    return YoloNailSegmenter(settings.model_path, settings.min_confidence)
