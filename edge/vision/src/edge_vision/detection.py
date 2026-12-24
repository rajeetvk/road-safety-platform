"""Finds road users in an image with a YOLO model running on ONNX Runtime."""

from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

# The COCO classes that matter on a road, out of the 80 the model knows.
ROAD_CLASSES = {
    0: "person",
    1: "bicycle",
    2: "car",
    3: "motorcycle",
    5: "bus",
    7: "truck",
    16: "dog",
    19: "cow",
}
PADDING_COLOR = (114, 114, 114)


@dataclass(frozen=True)
class Detection:
    """An object in the image. Coordinates are pixels from the top left."""

    label: str
    confidence: float
    x1: float
    y1: float
    x2: float
    y2: float

    @property
    def center_x(self) -> float:
        return (self.x1 + self.x2) / 2

    @property
    def height(self) -> float:
        return self.y2 - self.y1


@dataclass(frozen=True)
class Letterbox:
    """How an image was scaled and padded to fit the square model input."""

    scale: float
    pad_x: int
    pad_y: int


def letterbox(image: np.ndarray, size: int) -> tuple[np.ndarray, Letterbox]:
    """Fits an image into a square without changing its proportions."""
    height, width = image.shape[:2]
    scale = size / max(height, width)
    new_width, new_height = round(width * scale), round(height * scale)
    pad_x, pad_y = (size - new_width) // 2, (size - new_height) // 2

    canvas = np.full((size, size, 3), PADDING_COLOR, dtype=np.uint8)
    resized = cv2.resize(image, (new_width, new_height))
    canvas[pad_y : pad_y + new_height, pad_x : pad_x + new_width] = resized
    return canvas, Letterbox(scale, pad_x, pad_y)


def parse_output(rows: np.ndarray, box: Letterbox, min_confidence: float) -> list[Detection]:
    """Converts model rows (x1, y1, x2, y2, confidence, class) to detections."""
    detections = []
    for x1, y1, x2, y2, confidence, class_id in rows:
        label = ROAD_CLASSES.get(int(class_id))
        if label is None or confidence < min_confidence:
            continue
        detections.append(
            Detection(
                label=label,
                confidence=float(confidence),
                x1=float((x1 - box.pad_x) / box.scale),
                y1=float((y1 - box.pad_y) / box.scale),
                x2=float((x2 - box.pad_x) / box.scale),
                y2=float((y2 - box.pad_y) / box.scale),
            )
        )
    return detections


class ObjectDetector:
    def __init__(self, model_path: Path, min_confidence: float) -> None:
        if not model_path.exists():
            raise FileNotFoundError(
                f"{model_path} is missing. Run: python scripts/prepare_assets.py"
            )
        self._session = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
        model_input = self._session.get_inputs()[0]
        self._input_name = model_input.name
        self._input_size = int(model_input.shape[2])
        self._min_confidence = min_confidence

    def detect(self, image: np.ndarray) -> list[Detection]:
        square, box = letterbox(image, self._input_size)
        rgb = cv2.cvtColor(square, cv2.COLOR_BGR2RGB)
        tensor = rgb.astype(np.float32).transpose(2, 0, 1)[np.newaxis] / 255
        output = self._session.run(None, {self._input_name: tensor})[0]
        return parse_output(output[0], box, self._min_confidence)
