"""Settings, read from environment variables with safe local defaults."""

import os
from dataclasses import dataclass
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Settings:
    model_path: Path = Path(
        os.getenv("NAIL_MODEL_PATH", SERVICE_ROOT / "models" / "nails_seg_s_yolov8_v1.pt")
    )
    # Raise this if skin gets detected as nails; lower it if nails are missed.
    min_confidence: float = float(os.getenv("NAIL_MIN_CONFIDENCE", "0.35"))
    # When set, callers must send the same value in X-Internal-Token.
    # Always set it once this service is reachable from outside your machine.
    internal_token: str = os.getenv("AI_SERVICE_TOKEN", "")
    max_upload_bytes: int = 8 * 1024 * 1024
    max_side: int = 4096
    min_side: int = 200


settings = Settings()
