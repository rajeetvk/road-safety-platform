"""Sends warnings to the backend over MQTT."""

import json
import logging
from urllib.parse import urlparse

import paho.mqtt.client as mqtt

logger = logging.getLogger(__name__)


class HazardPublisher:
    """Connects in the background, so detection keeps running while offline.

    Unsent warnings are queued and delivered when the connection returns.
    """

    def __init__(self, url: str, username: str, password: str, vehicle_id: str) -> None:
        address = urlparse(url)
        self._topic = f"vehicles/{vehicle_id}/hazards"
        self._client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        self._client.username_pw_set(username, password)
        self._client.max_queued_messages_set(100)
        # The default waits up to two minutes after a long time without a connection.
        self._client.reconnect_delay_set(min_delay=1, max_delay=5)
        self._client.on_connect = self._on_connect
        self._client.connect_async(address.hostname or "localhost", address.port or 1883)

    def start(self) -> None:
        self._client.loop_start()

    def stop(self) -> None:
        self._client.disconnect()
        self._client.loop_stop()

    def publish(self, message: dict[str, object]) -> None:
        self._client.publish(self._topic, json.dumps(message), qos=1)

    @staticmethod
    def _on_connect(*args: object) -> None:
        logger.info("MQTT connection: %s", args[3])
