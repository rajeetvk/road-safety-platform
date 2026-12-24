"""Connects the steps: read a frame, detect, decide, warn and show."""

import logging
import threading
import time

import cv2

from edge_vision import hazards, overlay
from edge_vision.config import Settings
from edge_vision.detection import ObjectDetector
from edge_vision.publisher import HazardPublisher
from edge_vision.video import read_frames

logger = logging.getLogger(__name__)


class LatestFrame:
    """Hands the newest JPEG from the pipeline to any number of viewers."""

    def __init__(self) -> None:
        self._condition = threading.Condition()
        self._jpeg = b""
        self._number = 0

    def set(self, jpeg: bytes) -> None:
        with self._condition:
            self._jpeg = jpeg
            self._number += 1
            self._condition.notify_all()

    def wait_for_next(self, after: int, timeout_s: float = 5.0) -> tuple[int, bytes] | None:
        """Returns the next frame and its number, or None if none arrives in time."""
        with self._condition:
            if not self._condition.wait_for(lambda: self._number > after, timeout_s):
                return None
            return self._number, self._jpeg


class VisionPipeline:
    def __init__(
        self,
        settings: Settings,
        detector: ObjectDetector,
        publisher: HazardPublisher,
        latest_frame: LatestFrame,
    ) -> None:
        self._settings = settings
        self._detector = detector
        self._publisher = publisher
        self._latest_frame = latest_frame
        self._limiter = hazards.WarningLimiter()
        self._stopping = threading.Event()

    def stop(self) -> None:
        self._stopping.set()

    def run(self) -> None:
        for frame in read_frames(self._settings.video_source, self._settings.max_fps):
            if self._stopping.is_set():
                return
            height, width = frame.shape[:2]
            detections = self._detector.detect(frame)
            risks = hazards.assess(detections, width, self._settings.focal_length_ratio * height)

            for risk in risks.values():
                if self._limiter.should_send(risk, time.monotonic()):
                    logger.info("%s", risk)
                    self._publisher.publish(hazards.to_message(risk))

            ok, jpeg = cv2.imencode(".jpg", overlay.draw(frame, detections, risks))
            if ok:
                self._latest_frame.set(jpeg.tobytes())
