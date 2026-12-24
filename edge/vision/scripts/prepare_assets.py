"""Creates the model and sample video that the vision service needs.

Run once: python scripts/prepare_assets.py
Needs the "export" extra: pip install -e ".[export]"
"""

import shutil
import tempfile
import urllib.request
from pathlib import Path

ASSETS_DIR = Path(__file__).resolve().parents[1] / "assets"
MODEL_NAME = "yolo26n"
MODEL_INPUT_SIZE = 640

# Traffic sample from Intel's sample-videos repository.
VIDEO_URL = (
    "https://github.com/intel-iot-devkit/sample-videos/raw/master/person-bicycle-car-detection.mp4"
)


def export_model(target: Path) -> None:
    """Downloads the PyTorch weights and converts them to ONNX."""
    from ultralytics import YOLO

    with tempfile.TemporaryDirectory() as folder:
        model = YOLO(str(Path(folder) / f"{MODEL_NAME}.pt"))
        exported = model.export(format="onnx", imgsz=MODEL_INPUT_SIZE, simplify=False)
        shutil.move(exported, target)


def download_video(target: Path) -> None:
    urllib.request.urlretrieve(VIDEO_URL, target)


def main() -> None:
    ASSETS_DIR.mkdir(exist_ok=True)
    steps = {
        ASSETS_DIR / f"{MODEL_NAME}.onnx": export_model,
        ASSETS_DIR / "road.mp4": download_video,
    }
    for target, create in steps.items():
        if target.exists():
            print(f"{target.name} already exists")
            continue
        create(target)
        print(f"Created {target}")


if __name__ == "__main__":
    main()
