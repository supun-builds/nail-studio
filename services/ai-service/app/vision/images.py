"""Turn untrusted uploaded bytes into a clean RGB array, or refuse them."""

import io
import warnings

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import settings


class InvalidImage(ValueError):
    """The message is safe to show to a user."""


def decode_image(data: bytes) -> np.ndarray:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            # `formats` checks the real file contents, not the file extension.
            image = Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"])
        # The header gives the size, so huge images are refused before decoding.
        if max(image.size) > settings.max_side:
            raise InvalidImage(f"The photo is larger than {settings.max_side}px on one side.")
        if min(image.size) < settings.min_side:
            raise InvalidImage("The photo is too small to find nails in.")
        image = ImageOps.exif_transpose(image)
        return np.asarray(image.convert("RGB"))
    except InvalidImage:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError, ValueError) as error:
        raise InvalidImage("That file isn't a readable JPEG, PNG or WebP photo.") from error
