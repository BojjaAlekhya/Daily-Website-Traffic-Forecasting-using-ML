"""Default ASGI entrypoint re-exporting the FastAPI app from predict_service."""

from predict_service import app

__all__ = ["app"]
