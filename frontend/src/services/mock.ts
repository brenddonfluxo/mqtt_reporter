import type { DeviceDTO, DevicesDTO, HealthDTO, MqttStatus } from "@/types/api"

/**
 * Dados zerados para ajustar o visual sem backend.
 *   ?estado=online|stale|offline  -> muda o indicador de saúde (padrão: online)
 *   ?demo=1                       -> mostra alguns devices de exemplo
 */
const PREFIXES = [
  "/microprocessador_qavac_norteshopping",
  "/microprocessador_utan_norteshopping",
  "/microprocessador_ve_norteshopping",
]

const params = () => new URLSearchParams(window.location.search)
const isDemo = () => params().get("demo") === "1"

function sample(prefix: string): DeviceDTO[] {
  if (!isDemo()) return []
  const now = Date.now()
  const ago = (s: number) => new Date(now - s * 1000).toISOString()
  const dev = (id: string, count: number, ageS: number, extra: object): DeviceDTO => ({
    id,
    topic: `${prefix}/${id}/attrs`,
    count,
    first_seen: ago(ageS + 3600),
    last_seen: ago(ageS),
    payload: JSON.stringify({ epoch: 1796203809, description: id.toUpperCase(), ...extra }, null, 2),
  })
  if (prefix.includes("qavac"))
    return [dev("qavac2c21_cdiatuada", 2, 40, { value: 1, unit: "" }), dev("qavac2c21_falhaalim", 2, 95, { value: 0, unit: "" })]
  if (prefix.includes("utan"))
    return [
      dev("utan04_co2amb", 15, 12, { value: 412, unit: "ppm" }),
      dev("utan04_press_retorno", 122, 3, { value: 85.4, unit: "Pa" }),
      dev("uta2c21_ve_caudal", 1528, 1, { value: 3120, unit: "m3/h" }),
    ]
  return [
    dev("ve_cor_p1y_com", 2, 25, { value: 1, unit: "" }),
    dev("ve_lixlav_com", 2, 61, { value: 0, unit: "" }),
  ]
}

export function mockDevices(): DevicesDTO {
  const groups = PREFIXES.map((prefix) => ({ prefix, devices: sample(prefix) }))
  return { version: isDemo() ? 1 : 0, generated_at: new Date().toISOString(), groups }
}

export function mockHealth(): HealthDTO {
  const estado = (params().get("estado") as MqttStatus | null) ?? "online"
  const devices = mockDevices().groups.flatMap((g) => g.devices)
  const connected = estado !== "offline"
  const lastMsg = devices.length ? Math.min(...devices.map((d) => Date.parse(d.last_seen))) : null
  return {
    status: estado,
    connected,
    broker: "193.126.59.110:31883",
    connected_since: connected ? new Date(Date.now() - 5 * 60_000).toISOString() : null,
    last_message_at: lastMsg ? new Date(lastMsg).toISOString() : null,
    last_message_age_s: estado === "stale" ? 240 : lastMsg ? Math.round((Date.now() - lastMsg) / 1000) : null,
    stale_after_s: 120,
    reconnects: 0,
    last_error: estado === "offline" ? "falha ao conectar" : null,
    messages_total: devices.reduce((n, d) => n + d.count, 0),
    topics_total: devices.length,
    devices_total: devices.length,
    version: isDemo() ? 1 : 0,
    checked_at: new Date().toISOString(),
  }
}
