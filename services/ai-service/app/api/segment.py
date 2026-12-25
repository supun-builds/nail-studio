import logging
import secrets
from typing import Annotated

from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile

from app.core.config import settings
from app.schemas.segment import Nail, SegmentResponse
from app.vision.images import InvalidImage, decode_image
from app.vision.masks import bounding_box, pack_masks
from app.vision.segmenter import ModelNotInstalled, NailSegmenter, get_segmenter

router = APIRouter()
log = logging.getLogger("uvicorn.error")
MAX_NAILS = 20


def check_token(x_internal_token: Annotated[str, Header()] = "") -> None:
    if settings.internal_token and not secrets.compare_digest(
        x_internal_token.encode(), settings.internal_token.encode()
    ):
        raise HTTPException(401, "Not authorised.")


def segmenter() -> NailSegmenter:
    try:
        return get_segmenter()
    except ModelNotInstalled as error:
        log.error("%s. See the README for the download step.", error)
        raise HTTPException(503, "The nail model isn't installed yet.") from error


# A plain `def`: FastAPI runs it in a worker thread, so slow model work
# doesn't block other requests.
@router.post("/segment-nails", response_model=SegmentResponse, dependencies=[Depends(check_token)])
def segment_nails(
    image: Annotated[UploadFile, File()],
    model: Annotated[NailSegmenter, Depends(segmenter)],
):
    data = image.file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(413, "The photo is too large.")
    try:
        rgb = decode_image(data)
    except InvalidImage as error:
        raise HTTPException(422, str(error)) from error

    found = sorted(model.segment(rgb), key=lambda n: n.confidence, reverse=True)[:MAX_NAILS]
    height, width = rgb.shape[:2]
    return SegmentResponse(
        width=width,
        height=height,
        nails=[
            Nail(id=i, confidence=round(n.confidence, 3), box=bounding_box(n.mask))
            for i, n in enumerate(found, start=1)
        ],
        mask=pack_masks(found, (height, width)),
    )
