"""Serves the annotated video as an MJPEG stream that any browser can show."""

from collections.abc import Iterator

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

from edge_vision.pipeline import LatestFrame

BOUNDARY = "frame"


def stream_parts(latest_frame: LatestFrame) -> Iterator[bytes]:
    number = 0
    while (item := latest_frame.wait_for_next(after=number)) is not None:
        number, jpeg = item
        header = f"--{BOUNDARY}\r\nContent-Type: image/jpeg\r\nContent-Length: {len(jpeg)}\r\n\r\n"
        yield header.encode() + jpeg + b"\r\n"


def create_app(latest_frame: LatestFrame) -> FastAPI:
    app = FastAPI(title="Edge Vision")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/stream.mjpg")
    def stream() -> StreamingResponse:
        return StreamingResponse(
            stream_parts(latest_frame),
            media_type=f"multipart/x-mixed-replace; boundary={BOUNDARY}",
            headers={"Cache-Control": "no-store"},
        )

    return app
