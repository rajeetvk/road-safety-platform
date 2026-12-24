"""Settings, read from environment variables or the .env file in the repo root."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

SERVICE_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = SERVICE_DIR.parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=REPO_DIR / ".env", extra="ignore")

    vehicle_id: str = "TRK-101"

    # A camera number ("0"), a video file, or an RTSP address.
    video_source: str = str(SERVICE_DIR / "assets" / "road.mp4")
    model_path: Path = SERVICE_DIR / "assets" / "yolo26n.onnx"
    min_confidence: float = 0.4
    max_fps: float = 10.0

    # Focal length divided by image height. Measure it once per camera model.
    focal_length_ratio: float = 1.2

    mqtt_url: str = "mqtt://localhost:1883"
    mqtt_username: str = ""
    mqtt_password: str = ""

    stream_host: str = "127.0.0.1"
    stream_port: int = 8090
