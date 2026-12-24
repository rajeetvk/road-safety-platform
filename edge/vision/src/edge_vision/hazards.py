"""Decides which detections are a collision risk.

This runs on the vehicle, so a warning never waits for the internet.
"""

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Literal
from uuid import uuid4

from edge_vision.detection import Detection

Side = Literal["LEFT", "FRONT", "RIGHT"]
Severity = Literal["WARNING", "CRITICAL"]

# Typical real heights in metres, used to estimate distance from one camera.
OBJECT_HEIGHT_M = {
    "person": 1.7,
    "bicycle": 1.1,
    "car": 1.5,
    "motorcycle": 1.2,
    "bus": 3.2,
    "truck": 3.2,
    "dog": 0.6,
    "cow": 1.5,
}
WARNING_DISTANCE_M = 10.0
CRITICAL_DISTANCE_M = 5.0


@dataclass(frozen=True)
class Risk:
    side: Side
    severity: Severity
    distance_m: float
    label: str


def estimate_distance_m(detection: Detection, focal_length_px: float) -> float:
    """Pinhole camera model: an object twice as far away looks half as tall."""
    return OBJECT_HEIGHT_M[detection.label] * focal_length_px / max(detection.height, 1.0)


def side_of(detection: Detection, image_width: int) -> Side:
    """Splits the image into three equal parts: left, front and right."""
    position = detection.center_x / image_width
    if position < 1 / 3:
        return "LEFT"
    return "RIGHT" if position > 2 / 3 else "FRONT"


def severity_of(distance_m: float) -> Severity | None:
    if distance_m <= CRITICAL_DISTANCE_M:
        return "CRITICAL"
    return "WARNING" if distance_m <= WARNING_DISTANCE_M else None


def assess(
    detections: Iterable[Detection], image_width: int, focal_length_px: float
) -> dict[Side, Risk]:
    """Returns the closest dangerous object on each side."""
    risks: dict[Side, Risk] = {}
    for detection in detections:
        distance_m = estimate_distance_m(detection, focal_length_px)
        severity = severity_of(distance_m)
        if severity is None:
            continue
        side = side_of(detection, image_width)
        if side not in risks or distance_m < risks[side].distance_m:
            risks[side] = Risk(side, severity, distance_m, detection.label)
    return risks


@dataclass
class WarningLimiter:
    """Stops one object from causing a new warning on every video frame.

    A side is reported again when the danger increases or after a pause.
    """

    repeat_after_s: float = 5.0
    _last: dict[Side, tuple[Severity, float]] = field(default_factory=dict)

    def should_send(self, risk: Risk, now_s: float) -> bool:
        previous = self._last.get(risk.side)
        if previous is not None:
            severity, sent_at_s = previous
            got_worse = severity == "WARNING" and risk.severity == "CRITICAL"
            if not got_worse and now_s - sent_at_s < self.repeat_after_s:
                return False
        self._last[risk.side] = (risk.severity, now_s)
        return True


def to_message(risk: Risk) -> dict[str, object]:
    """Builds the message defined by hazardReportSchema in packages/contracts."""
    detected_at = datetime.now(UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return {
        "id": str(uuid4()),
        "side": risk.side,
        "severity": risk.severity,
        "source": "CAMERA",
        "distanceM": round(risk.distance_m, 1),
        "objectLabel": risk.label,
        "detectedAt": detected_at,
    }
