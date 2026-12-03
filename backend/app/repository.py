"""Persistência em SQLite: apenas o ESTADO ATUAL de cada tópico (último payload,
contagem de comunicações, primeira e última comunicação)."""

import sqlite3
import threading
from pathlib import Path

from app.schemas import DeviceDTO, DeviceGroupDTO

SCHEMA = """
CREATE TABLE IF NOT EXISTS topic_state (
    topic      TEXT PRIMARY KEY,
    prefix     TEXT NOT NULL,
    device_id  TEXT NOT NULL,
    payload    TEXT NOT NULL,
    count      INTEGER NOT NULL,
    first_seen TEXT NOT NULL,
    last_seen  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_topic_state_prefix ON topic_state(prefix);
"""

UPSERT = """
INSERT INTO topic_state (topic, prefix, device_id, payload, count, first_seen, last_seen)
VALUES (?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(topic) DO UPDATE SET
    payload   = excluded.payload,
    count     = topic_state.count + excluded.count,
    last_seen = excluded.last_seen
"""


def split_topic(topic: str) -> tuple[str, str]:
    """'/microprocessador_ve_x/ve_cor/attrs' -> ('/microprocessador_ve_x', 've_cor')."""
    parts = topic.split("/")
    if topic.startswith("/"):
        return "/" + parts[1], parts[2] if len(parts) > 2 else ""
    return parts[0], parts[1] if len(parts) > 1 else ""


class Repository:
    def __init__(self, path: str, reset: bool = False):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(path, check_same_thread=False)
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.executescript(SCHEMA)
        if reset:
            self._conn.execute("DELETE FROM topic_state")
        self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def upsert_batch(self, rows: list[tuple]) -> None:
        """rows: (topic, prefix, device_id, payload, count_delta, first_seen, last_seen)"""
        with self._lock:
            self._conn.executemany(UPSERT, rows)
            self._conn.commit()

    def stats(self, prefixes: list[str]) -> tuple[int, int, str | None]:
        """(devices, topics, última comunicação) dos prefixos monitorados."""
        marks = ",".join("?" * len(prefixes))
        with self._lock:
            row = self._conn.execute(
                f"SELECT COUNT(DISTINCT prefix || '|' || device_id), COUNT(*), MAX(last_seen) "
                f"FROM topic_state WHERE prefix IN ({marks}) AND device_id <> ''",
                prefixes,
            ).fetchone()
        return row[0], row[1], row[2]

    def list_devices(self, prefixes: list[str], q: str = "") -> list[DeviceGroupDTO]:
        """Um item por device (ID) em cada prefixo; filtra por ID, tópico ou payload."""
        marks = ",".join("?" * len(prefixes))
        with self._lock:
            rows = self._conn.execute(
                f"SELECT topic, prefix, device_id, payload, count, first_seen, last_seen "
                f"FROM topic_state WHERE prefix IN ({marks}) AND device_id <> ''",
                prefixes,
            ).fetchall()

        devices: dict[tuple[str, str], dict] = {}
        for topic, prefix, dev_id, payload, count, first, last in rows:
            d = devices.get((prefix, dev_id))
            if d is None:
                devices[(prefix, dev_id)] = {
                    "id": dev_id,
                    "topic": topic,
                    "payload": payload,
                    "count": count,
                    "first_seen": first,
                    "last_seen": last,
                }
                continue
            d["count"] += count
            d["first_seen"] = min(d["first_seen"], first)
            if last > d["last_seen"]:  # device com vários tópicos: vale o mais recente
                d.update(topic=topic, payload=payload, last_seen=last)

        needle = q.strip().lower()
        groups = []
        for prefix in prefixes:
            items = sorted((v for (p, _), v in devices.items() if p == prefix), key=lambda v: v["id"])
            if needle:
                items = [v for v in items if needle in f"{v['id']} {v['topic']} {v['payload']}".lower()]
            groups.append(DeviceGroupDTO(prefix=prefix, devices=[DeviceDTO(**v) for v in items]))
        return groups
