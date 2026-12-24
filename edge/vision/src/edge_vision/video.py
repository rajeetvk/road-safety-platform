"""Reads frames from a camera, a video file or a network stream."""

import logging
import threading
import time
from collections.abc import Iterator
from pathlib import Path

import cv2
import numpy as np

logger = logging.getLogger(__name__)

RECONNECT_DELAY_S = 2.0


def read_frames(source: str, max_fps: float) -> Iterator[np.ndarray]:
    """Yields frames at up to max_fps. Fails at once when the source cannot be opened."""
    if Path(source).is_file():
        return _read_file(source, max_fps)
    return _read_live(source, max_fps)


def _open(source: str) -> cv2.VideoCapture:
    capture = cv2.VideoCapture(int(source) if source.isdigit() else source)
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open video source {source}")
    return capture


def _read_file(source: str, max_fps: float) -> Iterator[np.ndarray]:
    """Plays a video at its normal speed and starts again at the end."""
    capture = _open(source)
    source_fps = capture.get(cv2.CAP_PROP_FPS) or max_fps
    frames_to_skip = max(round(source_fps / max_fps) - 1, 0)
    try:
        while True:
            started_at = time.monotonic()
            ok, frame = capture.read()
            if not ok:
                if capture.get(cv2.CAP_PROP_POS_FRAMES) == 0:
                    raise RuntimeError(f"Video file {source} has no readable pictures")
                capture.set(cv2.CAP_PROP_POS_FRAMES, 0)
                continue
            yield frame
            for _ in range(frames_to_skip):
                capture.grab()
            _wait_for_next(started_at, max_fps)
    finally:
        capture.release()


def _read_live(source: str, max_fps: float) -> Iterator[np.ndarray]:
    """Yields the newest frame of a camera. After an interruption it connects again."""
    newest = NewestFrame(_open(source))
    while True:
        started_at = time.monotonic()
        frame = newest.take()
        if frame is not None:
            yield frame
            _wait_for_next(started_at, max_fps)
            continue

        logger.warning("Lost video source %s, connecting again", source)
        time.sleep(RECONNECT_DELAY_S)
        try:
            newest = NewestFrame(_open(source))
        except RuntimeError as error:
            logger.warning("%s", error)


def _wait_for_next(started_at: float, max_fps: float) -> None:
    time.sleep(max(1 / max_fps - (time.monotonic() - started_at), 0))


class NewestFrame:
    """Reads a camera in the background and keeps only the newest frame.

    A camera delivers more frames than the AI can process. Without this, the
    unread frames would queue up, and warnings would come later and later.
    """

    def __init__(self, capture: cv2.VideoCapture) -> None:
        self._capture = capture
        self._changed = threading.Condition()
        self._frame: np.ndarray | None = None
        self._has_ended = False
        threading.Thread(target=self._read, name="camera", daemon=True).start()

    def take(self) -> np.ndarray | None:
        """Waits for a frame that was not taken before. Returns None when the source is lost."""
        with self._changed:
            self._changed.wait_for(lambda: self._frame is not None or self._has_ended)
            frame, self._frame = self._frame, None
            return frame

    def _read(self) -> None:
        ok = True
        while ok:
            ok, frame = self._capture.read()
            with self._changed:
                self._frame = frame if ok else None
                self._has_ended = not ok
                self._changed.notify()
        self._capture.release()
