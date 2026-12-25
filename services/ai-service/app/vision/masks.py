"""Pack all nail masks into one small PNG that the browser can colour from."""

import base64

import cv2
import numpy as np

from app.vision.segmenter import NailMask


def bounding_box(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.where(mask)
    x, y = int(xs.min()), int(ys.min())
    return x, y, int(xs.max()) - x + 1, int(ys.max()) - y + 1


def pack_masks(nails: list[NailMask], shape: tuple[int, int]) -> str:
    height, width = shape
    coverage = np.zeros(shape, np.uint8)
    ids = np.zeros(shape, np.uint8)

    for nail_id, nail in enumerate(nails, start=1):
        x, y, w, h = bounding_box(nail.mask)
        # Soften the edge in proportion to the nail, so polish doesn't look cut out.
        sigma = max(0.6, min(w, h) * 0.02)
        pad = int(sigma * 4) + 1
        rows = slice(max(0, y - pad), min(height, y + h + pad))
        cols = slice(max(0, x - pad), min(width, x + w + pad))
        soft = cv2.GaussianBlur(nail.mask[rows, cols].astype(np.uint8) * 255, (0, 0), sigma)
        wins = soft > coverage[rows, cols]
        coverage[rows, cols][wins] = soft[wins]
        ids[rows, cols][wins] = nail_id

    # OpenCV writes channels as blue, green, red.
    ok, png = cv2.imencode(".png", np.dstack([np.zeros_like(ids), ids, coverage]))
    if not ok:
        raise RuntimeError("Could not encode the mask")
    return "data:image/png;base64," + base64.b64encode(png).decode()
