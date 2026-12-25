import base64
import io

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.api.segment import segmenter
from app.core import config
from app.vision.masks import pack_masks
from app.vision.segmenter import NailMask
from main import app


class TwoNails:
    def segment(self, rgb):
        masks = []
        for x in (50, 200):
            mask = np.zeros(rgb.shape[:2], bool)
            mask[100:160, x : x + 40] = True
            masks.append(NailMask(mask, 0.9))
        return masks


class NoNails:
    def segment(self, rgb):
        return []


@pytest.fixture
def client():
    app.dependency_overrides[segmenter] = TwoNails
    yield TestClient(app)
    app.dependency_overrides.clear()


def photo(size=(400, 300), fmt="JPEG", **save):
    buffer = io.BytesIO()
    Image.new("RGB", size, (200, 160, 140)).save(buffer, fmt, **save)
    return buffer.getvalue()


def post(client, data, **kwargs):
    return client.post("/api/v1/segment-nails", files={"image": ("hand.jpg", data)}, **kwargs)


def test_health(client):
    assert client.get("/health").json()["status"] == "healthy"


def test_mask_marks_each_nail_and_nothing_else(client):
    body = post(client, photo()).json()
    assert (body["width"], body["height"]) == (400, 300)
    assert [n["box"] for n in body["nails"]] == [[50, 100, 40, 60], [200, 100, 40, 60]]
    png = base64.b64decode(body["mask"].split(",")[1])
    mask = np.asarray(Image.open(io.BytesIO(png)))
    assert mask[130, 70, 0] == 255 and mask[130, 70, 1] == 1
    assert mask[130, 220, 0] == 255 and mask[130, 220, 1] == 2
    assert mask[20, 20].sum() == 0


def test_no_nails_is_a_normal_empty_answer(client):
    app.dependency_overrides[segmenter] = NoNails
    response = post(client, photo())
    assert response.status_code == 200 and response.json()["nails"] == []


def test_phone_rotation_is_applied(client):
    exif = Image.Exif()
    exif[0x0112] = 6
    body = post(client, photo(exif=exif)).json()
    assert (body["width"], body["height"]) == (300, 400)


@pytest.mark.parametrize("data", [b"not an image", photo(fmt="GIF"), photo()[:300], photo((50, 50)), photo((5000, 300))])
def test_bad_images_are_refused(client, data):
    assert post(client, data).status_code == 422


def test_oversized_upload_is_refused(client):
    assert post(client, b"x" * (config.settings.max_upload_bytes + 1)).status_code == 413


def test_missing_model_gives_a_clear_error(client, monkeypatch, tmp_path):
    from app.vision import segmenter as module

    app.dependency_overrides.clear()
    module.get_segmenter.cache_clear()
    monkeypatch.setattr(module, "settings", config.Settings(model_path=tmp_path / "none.pt"))
    assert post(client, photo()).status_code == 503


def test_token_is_required_when_set(client, monkeypatch):
    from app.api import segment

    monkeypatch.setattr(segment, "settings", config.Settings(internal_token="secret"))
    assert post(client, photo()).status_code == 401
    assert post(client, photo(), headers={"X-Internal-Token": "secret"}).status_code == 200


def coverage(mask):
    png = base64.b64decode(pack_masks([NailMask(mask, 0.9)], mask.shape).split(",")[1])
    return np.asarray(Image.open(io.BytesIO(png)))[..., 0].astype(float) / 255


def test_tc_idea_1_004_corners_are_rounded_and_area_is_kept():
    mask = np.zeros((200, 200), bool)
    mask[50:150, 60:140] = True
    result = coverage(mask)
    assert result[50, 60] == 0 and result[149, 139] == 0  # sharp corners are gone
    assert result[100, 100] == 1
    assert abs(result.sum() - mask.sum()) < 0.05 * mask.sum()


@pytest.mark.parametrize("w, h", [(1, 1), (2, 30), (30, 2), (4, 4)])
def test_tc_idea_1_005_tiny_nails_do_not_vanish(w, h):
    mask = np.zeros((60, 60), bool)
    mask[10 : 10 + h, 10 : 10 + w] = True
    assert coverage(mask).max() >= 0.5


def test_tc_idea_1_005_nail_touching_the_photo_edge():
    mask = np.zeros((100, 100), bool)
    mask[0:60, 0:40] = True
    result = coverage(mask)
    assert result[30, 20] == 1 and result[90, 90] == 0
