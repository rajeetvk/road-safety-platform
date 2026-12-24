"""Reads frames from a camera, a video file or a network stream."""

import time
from collections.abc import Iterator
from pathlib import Path

import cv2
import numpy as np


def read_frames(source: str, max_fps: float) -> Iterator[np.ndarray]:
    """Yields frames at up to max_fps. A video file starts again at the end."""
    is_file = Path(source).is_file()
    capture = cv2.VideoCapture(int(source) if source.isdigit() else source)
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open video source {source}")

    # Skip file frames so that the video still plays at its normal speed.
    source_fps = capture.get(cv2.CAP_PROP_FPS) or max_fps
    frames_to_skip = max(round(source_fps / max_fps) - 1, 0) if is_file else 0
    frame_interval_s = 1 / max_fps

    try:
        while True:
            started_at = time.monotonic()
            ok, frame = capture.read()
            if not ok:
                if not is_file:
                    raise RuntimeError(f"Lost video source {source}")
                capture.set(cv2.CAP_PROP_POS_FRAMES, 0)
                continue
            yield frame
            for _ in range(frames_to_skip):
                capture.grab()
            time.sleep(max(frame_interval_s - (time.monotonic() - started_at), 0))
    finally:
        capture.release()
