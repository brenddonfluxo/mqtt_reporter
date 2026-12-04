"""DTOs da API (contrato espelhado em frontend/src/types/api.ts)."""

from typing import Literal

from pydantic import BaseModel


class HealthDTO(BaseModel):
    status: Literal["online", "stale", "offline"]  # stale = conectado, mas sem mensagens
    connected: bool
    broker: str
    connected_since: str | None
    last_message_at: str | None
    last_message_age_s: int | None
    stale_after_s: int
    reconnects: int
    last_error: str | None
    started_at: str  # quando o processo da API iniciou (não muda entre reconexões ao broker)
    messages_total: int  # mensagens recebidas desde que a API iniciou
    topics_total: int
    devices_total: int
    version: int  # muda quando um device novo aparece
    checked_at: str


class DeviceDTO(BaseModel):
    id: str
    topic: str
    payload: str  # último payload (JSON formatado ou texto)
    count: int  # quantas vezes comunicou
    first_seen: str
    last_seen: str


class DeviceGroupDTO(BaseModel):
    prefix: str
    devices: list[DeviceDTO]


class DevicesDTO(BaseModel):
    version: int
    generated_at: str
    groups: list[DeviceGroupDTO]
