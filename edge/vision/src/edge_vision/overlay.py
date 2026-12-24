"""Draws detections and warnings on a video frame."""

from collections.abc import Iterable, Mapping

import cv2
import numpy as np

from edge_vision.detection import Detection
from edge_vision.hazards import Risk, Severity, Side

FONT = cv2.FONT_HERSHEY_SIMPLEX
BOX_COLOR = (90, 200, 90)  # Colours are blue, green, red.
RISK_COLORS: dict[Severity, tuple[int, int, int]] = {
    "WARNING": (0, 170, 255),
    "CRITICAL": (50, 50, 230),
}
SIDE_POSITION: dict[Side, float] = {"LEFT": 0.0, "FRONT": 1 / 3, "RIGHT": 2 / 3}


def draw(
    frame: np.ndarray, detections: Iterable[Detection], risks: Mapping[Side, Risk]
) -> np.ndarray:
    image = frame.copy()
    for item in detections:
        top_left = (round(item.x1), round(item.y1))
        cv2.rectangle(image, top_left, (round(item.x2), round(item.y2)), BOX_COLOR, 2)
        text = f"{item.label} {item.confidence:.0%}"
        position = (top_left[0], max(top_left[1] - 6, 14))
        # A dark outline keeps the text readable on any background.
        cv2.putText(image, text, position, FONT, 0.5, (0, 0, 0), 4, cv2.LINE_AA)
        cv2.putText(image, text, position, FONT, 0.5, BOX_COLOR, 1, cv2.LINE_AA)

    height, width = image.shape[:2]
    for side, risk in risks.items():
        left = round(width * SIDE_POSITION[side])
        bottom_right = (left + width // 3, height)
        cv2.rectangle(image, (left, height - 30), bottom_right, RISK_COLORS[risk.severity], -1)
        text = f"{side} {risk.label} {risk.distance_m:.0f} m"
        cv2.putText(image, text, (left + 8, height - 10), FONT, 0.55, (255, 255, 255), 2)
    return image
