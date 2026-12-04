"""Cliente MQTT SOMENTE LEITURA (subscribe). Esta aplicação nunca publica no broker.

As mensagens são acumuladas em memória e gravadas no SQLite em lote (a cada
FLUSH_INTERVAL_S), para suportar muitas mensagens por segundo sem um commit por mensagem."""

import json
import logging
import threading
import time
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime

import paho.mqtt.client as mqtt

from app.config import Settings
from app.repository import Repository, split_topic
from app.schemas import HealthDTO

log = logging.getLogger("mqtt")


def utc_iso(ts: float | None = None) -> str:
    dt = datetime.fromtimestamp(ts, UTC) if ts else datetime.now(UTC)
    return dt.isoformat(timespec="seconds")


def format_payload(raw: bytes) -> str:
    text = raw.decode("utf-8", errors="replace")
    try:
        return json.dumps(json.loads(text), ensure_ascii=False, indent=2)
    except ValueError:
        return text


@dataclass
class _Pending:
    raw: bytes
    count: int
    first: str
    last: str


class MqttService:
    def __init__(self, settings: Settings, repo: Repository):
        self.s, self.repo = settings, repo
        self._buf: dict[str, _Pending] = {}
        self._buf_lock = threading.Lock()
        self._stop = threading.Event()
        self._flusher = threading.Thread(target=self._flush_loop, name="flusher", daemon=True)

        self.started_at = utc_iso()
        self.messages_total = 0
        self.last_message_ts: float | None = None
        self.connected_since: float | None = None
        self.last_error: str | None = None
        self.reconnects = 0
        self._ever_connected = False

        c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"mqtt-manager-ro-{uuid.uuid4().hex[:8]}")
        if settings.mqtt_user:
            c.username_pw_set(settings.mqtt_user, settings.mqtt_pass)
        c.on_connect, c.on_disconnect = self._on_connect, self._on_disconnect
        c.on_connect_fail, c.on_message = self._on_connect_fail, self._on_message
        c.reconnect_delay_set(1, 30)
        self.client = c

    # ---- ciclo de vida ----
    def start(self) -> None:
        self._flusher.start()
        self.client.connect_async(self.s.mqtt_host, self.s.mqtt_port, keepalive=60)
        self.client.loop_start()

    def stop(self) -> None:
        self.client.loop_stop()
        self.client.disconnect()
        self._stop.set()
        self._flusher.join(timeout=5)
        self._flush()  # grava o que sobrou

    # ---- callbacks do paho ----
    def _on_connect(self, client, _userdata, _flags, rc, _props=None) -> None:
        if rc.is_failure:
            self.last_error = f"conexão recusada: {rc}"
            log.error(self.last_error)
            return
        if self._ever_connected:
            self.reconnects += 1
        self._ever_connected = True
        self.connected_since, self.last_error = time.time(), None
        log.info("conectado a %s:%s", self.s.mqtt_host, self.s.mqtt_port)
        client.subscribe(self.s.mqtt_subscribe_topic, 0)  # SOMENTE subscribe

    def _on_disconnect(self, _client, _userdata, _flags, rc, _props=None) -> None:
        self.connected_since = None
        log.warning("desconectado (%s); reconectando...", rc)

    def _on_connect_fail(self, _client, _userdata) -> None:
        self.last_error = f"falha ao conectar em {self.s.mqtt_host}:{self.s.mqtt_port}"
        log.error(self.last_error)

    def _on_message(self, _client, _userdata, msg) -> None:
        now = utc_iso()
        with self._buf_lock:
            p = self._buf.get(msg.topic)
            if p is None:
                self._buf[msg.topic] = _Pending(msg.payload, 1, now, now)
            else:
                p.raw, p.count, p.last = msg.payload, p.count + 1, now
            self.messages_total += 1
            self.last_message_ts = time.time()

    # ---- gravação em lote ----
    def _flush_loop(self) -> None:
        while not self._stop.wait(self.s.flush_interval_s):
            self._flush()

    def _flush(self) -> None:
        with self._buf_lock:
            batch, self._buf = self._buf, {}
        if not batch:
            return
        try:
            rows = []
            for topic, p in batch.items():
                prefix, dev = split_topic(topic, self.s.prefixes)
                rows.append((topic, prefix, dev, format_payload(p.raw), p.count, p.first, p.last))
            self.repo.upsert_batch(rows)
        except Exception:
            log.exception("falha ao gravar no SQLite; mensagens devolvidas ao buffer")
            with self._buf_lock:
                for topic, p in batch.items():
                    cur = self._buf.get(topic)
                    if cur is None:
                        self._buf[topic] = p
                    else:
                        cur.count, cur.first = cur.count + p.count, p.first

    # ---- healthcheck ----
    def health(self) -> HealthDTO:
        now = time.time()
        connected = self.client.is_connected()
        devices, topics, db_last = self.repo.stats(self.s.prefixes)

        age = None if self.last_message_ts is None else now - self.last_message_ts
        if not connected:
            status = "offline"
        elif age is None:
            status = "stale" if now - (self.connected_since or now) >= self.s.stale_after_s else "online"
        else:
            status = "stale" if age > self.s.stale_after_s else "online"

        last_at = utc_iso(self.last_message_ts) if self.last_message_ts else db_last
        if age is None and db_last:
            age = max(0.0, now - datetime.fromisoformat(db_last).timestamp())

        return HealthDTO(
            status=status,
            connected=connected,
            broker=f"{self.s.mqtt_host}:{self.s.mqtt_port}",
            connected_since=utc_iso(self.connected_since) if connected and self.connected_since else None,
            last_message_at=last_at,
            last_message_age_s=None if age is None else int(age),
            stale_after_s=self.s.stale_after_s,
            reconnects=self.reconnects,
            last_error=self.last_error,
            started_at=self.started_at,
            messages_total=self.messages_total,
            topics_total=topics,
            devices_total=devices,
            version=devices,  # só muda quando um device novo aparece
            checked_at=utc_iso(now),
        )
