import numpy as np
import pytest

from edge_vision.detection import letterbox, parse_output


def test_letterbox_keeps_proportions_and_boxes_map_back_to_the_image() -> None:
    image = np.zeros((360, 640, 3), dtype=np.uint8)
    square, box = letterbox(image, 320)
    assert square.shape == (320, 320, 3)
    assert (box.scale, box.pad_x, box.pad_y) == (0.5, 0, 70)

    # A box covering the whole image content, in model coordinates.
    rows = np.array([[0, 70, 320, 250, 0.9, 2]])
    [car] = parse_output(rows, box, min_confidence=0.4)
    assert (car.x1, car.y1, car.x2, car.y2) == pytest.approx((0, 0, 640, 360))
    assert car.label == "car"


def test_parse_output_drops_uncertain_and_irrelevant_objects() -> None:
    _, box = letterbox(np.zeros((320, 320, 3), dtype=np.uint8), 320)
    rows = np.array(
        [
            [0, 0, 10, 10, 0.39, 2],  # A car, but below the confidence limit.
            [0, 0, 10, 10, 0.95, 56],  # A chair.
            [0, 0, 10, 10, 0.80, 0],
        ]
    )
    assert [d.label for d in parse_output(rows, box, min_confidence=0.4)] == ["person"]
