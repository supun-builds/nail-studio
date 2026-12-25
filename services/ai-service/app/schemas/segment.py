from pydantic import BaseModel


class Nail(BaseModel):
    id: int  # 1-based; matches the green channel of the mask
    confidence: float
    box: tuple[int, int, int, int]  # x, y, width, height in image pixels


class SegmentResponse(BaseModel):
    width: int
    height: int
    nails: list[Nail]
    # PNG data URL, same size as the image.
    # Red = how strongly the pixel is covered (soft edges), green = nail id.
    mask: str
