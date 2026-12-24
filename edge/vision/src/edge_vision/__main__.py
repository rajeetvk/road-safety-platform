"""Entry point: python -m edge_vision"""

import logging
import os
import threading

import uvicorn

from edge_vision.config import Settings
from edge_vision.detection import ObjectDetector
from edge_vision.pipeline import LatestFrame, VisionPipeline
from edge_vision.publisher import HazardPublisher
from edge_vision.server import create_app

logger = logging.getLogger("edge_vision")


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    settings = Settings()
    latest_frame = LatestFrame()
    detector = ObjectDetector(settings.model_path, settings.min_confidence)
    publisher = HazardPublisher(
        settings.mqtt_url, settings.mqtt_username, settings.mqtt_password, settings.vehicle_id
    )
    pipeline = VisionPipeline(settings, detector, publisher, latest_frame)

    def run_pipeline() -> None:
        try:
            pipeline.run()
        except Exception:
            # Without the pipeline there are no warnings, so do not pretend to be healthy.
            logger.exception("Vision pipeline failed")
            os._exit(1)

    publisher.start()
    threading.Thread(target=run_pipeline, name="pipeline", daemon=True).start()
    logger.info("Video: http://localhost:%s/stream.mjpg", settings.stream_port)
    try:
        uvicorn.run(
            create_app(latest_frame),
            host=settings.stream_host,
            port=settings.stream_port,
            log_level="warning",
            timeout_graceful_shutdown=1,
        )
    finally:
        pipeline.stop()
        publisher.stop()


if __name__ == "__main__":
    main()
