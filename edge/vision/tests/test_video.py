import itertools
import time

import numpy as np
import pytest

from edge_vision import video


class FakeCamera:
    """Delivers a frame every 5 ms. Unread frames wait, as in a real camera stream."""

    def __init__(self, frames: int = 1_000_000) -> None:
        self._remaining = frames
        self._next_at = time.monotonic()

    def isOpened(self) -> bool:
        return True

    def read(self) -> tuple[bool, np.ndarray | None]:
        if self._remaining == 0:
            return False, None
        self._remaining -= 1
        self._next_at += 0.005
        time.sleep(max(self._next_at - time.monotonic(), 0))
        return True, np.array([self._next_at])

    def release(self) -> None:
        pass


def test_live_camera_does_not_fall_behind(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(video.cv2, "VideoCapture", lambda _: FakeCamera())
    for frame in itertools.islice(video.read_frames("rtsp://camera", max_fps=50), 20):
        assert time.monotonic() - frame[0] < 0.1
        time.sleep(0.03)  # The AI is six times slower than the camera.


def test_live_camera_connects_again(monkeypatch: pytest.MonkeyPatch) -> None:
    cameras = [FakeCamera(frames=1), FakeCamera()]
    monkeypatch.setattr(video.cv2, "VideoCapture", lambda _: cameras.pop(0))
    monkeypatch.setattr(video, "RECONNECT_DELAY_S", 0)
    assert len(list(itertools.islice(video.read_frames("0", max_fps=1000), 3))) == 3


def test_wrong_source_fails_at_once() -> None:
    with pytest.raises(RuntimeError, match="Cannot open"):
        next(video.read_frames("no-such-file.mp4", max_fps=10))
