/**
 * Contrato da API (backend FastAPI). Somente leitura.
 *   GET /api/health  -> HealthDTO   (200 conectado, 503 desconectado; o corpo é o mesmo)
 *   GET /api/devices -> DevicesDTO
 */
export type MqttStatus = "online" | "stale" | "offline"

export interface HealthDTO {
  status: MqttStatus // online | conectado sem mensagens (stale) | offline
  connected: boolean
  broker: string
  connected_since: string | null
  last_message_at: string | null
  last_message_age_s: number | null
  stale_after_s: number
  reconnects: number
  last_error: string | null
  started_at: string
  messages_total: number
  topics_total: number
  devices_total: number
  /** incrementa quando um device novo aparece; o front só recarrega a lista quando muda */
  version: number
  checked_at: string
}

export interface DeviceDTO {
  id: string
  topic: string
  payload: string // último payload (JSON formatado ou texto)
  count: number // quantas vezes comunicou
  first_seen: string
  last_seen: string
}

export interface DeviceGroupDTO {
  prefix: string // ex.: /microprocessador_ve_norteshopping
  devices: DeviceDTO[]
}

export interface DevicesDTO {
  version: number
  generated_at: string
  groups: DeviceGroupDTO[]
}
