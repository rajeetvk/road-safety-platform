import re
from uuid import UUID

import pytest

from edge_vision.detection import Detection
from edge_vision.hazards import Risk, WarningLimiter, assess, severity_of, side_of, to_message

IMAGE_WIDTH = 900
FOCAL_LENGTH_PX = 600.0


def car(center_x: float, distance_m: float) -> Detection:
    """A car, sized the way it looks from the given distance."""
    height = 1.5 * FOCAL_LENGTH_PX / distance_m
    return Detection("car", 0.9, center_x - 50, 0, center_x + 50, height)


@pytest.mark.parametrize(("center_x", "side"), [(100, "LEFT"), (450, "FRONT"), (800, "RIGHT")])
def test_side_of(center_x: float, side: str) -> None:
    assert side_of(car(center_x, 5), IMAGE_WIDTH) == side


@pytest.mark.parametrize(
    ("distance_m", "severity"), [(4.9, "CRITICAL"), (9.9, "WARNING"), (10.1, None)]
)
def test_severity_of(distance_m: float, severity: str | None) -> None:
    assert severity_of(distance_m) == severity


def test_assess_keeps_the_closest_object_per_side_and_ignores_far_ones() -> None:
    cars = [car(100, 9), car(120, 4), car(450, 50), car(800, 8)]
    risks = assess(cars, IMAGE_WIDTH, FOCAL_LENGTH_PX)
    assert {side: (r.severity, round(r.distance_m)) for side, r in risks.items()} == {
        "LEFT": ("CRITICAL", 4),
        "RIGHT": ("WARNING", 8),
    }


def test_limiter_repeats_only_when_worse_or_after_a_pause() -> None:
    limiter = WarningLimiter(repeat_after_s=5)
    warning = Risk("LEFT", "WARNING", 8, "car")
    critical = Risk("LEFT", "CRITICAL", 4, "car")

    assert limiter.should_send(warning, now_s=0)
    assert not limiter.should_send(warning, now_s=1)
    assert limiter.should_send(critical, now_s=2)
    assert not limiter.should_send(warning, now_s=3)
    assert limiter.should_send(warning, now_s=7)


def test_message_has_the_format_the_backend_expects() -> None:
    message = to_message(Risk("LEFT", "CRITICAL", 4.04, "car"))
    UUID(str(message.pop("id")))
    assert re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z", str(message.pop("detectedAt")))
    assert message == {
        "side": "LEFT",
        "severity": "CRITICAL",
        "source": "CAMERA",
        "distanceM": 4.0,
        "objectLabel": "car",
    }
