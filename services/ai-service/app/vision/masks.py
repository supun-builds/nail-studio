"""Pack all nail masks into one small PNG that the browser can colour from."""

import base64

import cv2
import numpy as np

from app.vision.segmenter import NailMask


def bounding_box(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.where(mask)
    x, y = int(xs.min()), int(ys.min())
    return x, y, int(xs.max()) - x + 1, int(ys.max()) - y + 1


def soft_outline(mask: np.ndarray, rounding: float, edge: float, inset: float) -> np.ndarray:
    """Coverage 0-255 with rounded corners and an edge `edge` pixels wide.

    The area stays the same apart from `inset`, the pixels kept clear of the skin.
    """
    blurred = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), rounding)
    area = np.count_nonzero(mask)
    # Keeping the `area` strongest pixels means small nails can't vanish.
    level = np.partition(blurred, -area, axis=None)[-area]
    # A blurred straight edge rises by 1 / (sqrt(2 pi) * rounding) per pixel, so this
    # is the distance to the outline. Using it directly avoids a stair-stepped edge.
    distance = (blurred - level) * np.sqrt(2 * np.pi) * rounding
    return (np.clip((distance - inset) / edge + 0.5, 0, 1) * 255).round().astype(np.uint8)


def pack_masks(nails: list[NailMask], shape: tuple[int, int]) -> str:
    height, width = shape
    coverage = np.zeros(shape, np.uint8)
    ids = np.zeros(shape, np.uint8)

    for nail_id, nail in enumerate(nails, start=1):
        x, y, w, h = bounding_box(nail.mask)
        # Both are in proportion to the nail, so polish doesn't look cut out.
        rounding = max(0.6, min(w, h) * 0.06)
        edge = max(1.5, min(w, h) * 0.05)
        # Painted nails stop just short of the cuticle. Tiny nails have no room for it.
        inset = min(w, h) * 0.01 if min(w, h) >= 20 else 0
        pad = int(rounding * 4 + edge) + 1
        rows = slice(max(0, y - pad), min(height, y + h + pad))
        cols = slice(max(0, x - pad), min(width, x + w + pad))
        soft = soft_outline(nail.mask[rows, cols], rounding, edge, inset)
        wins = soft > coverage[rows, cols]
        coverage[rows, cols][wins] = soft[wins]
        ids[rows, cols][wins] = nail_id

    # OpenCV writes channels as blue, green, red.
    ok, png = cv2.imencode(".png", np.dstack([np.zeros_like(ids), ids, coverage]))
    if not ok:
        raise RuntimeError("Could not encode the mask")
    return "data:image/png;base64," + base64.b64encode(png).decode()
