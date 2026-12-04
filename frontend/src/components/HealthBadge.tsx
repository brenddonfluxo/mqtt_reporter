import { cn, formatDateTime, formatDuration, formatNumber } from "@/lib/utils"
import type { HealthDTO } from "@/types/api"

const STYLES = {
  online: {
    label: "MQTT conectado",
    box: "border-success/30 bg-success/10 text-success",
    dot: "bg-success animate-pulse",
  },
  stale: {
    label: "MQTT conectado, sem mensagens",
    box: "border-warning/30 bg-warning/10 text-warning",
    dot: "bg-warning",
  },
  offline: {
    label: "MQTT desconectado",
    box: "border-destructive/30 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
  down: {
    label: "Backend inacessível",
    box: "border-destructive/30 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
} as const

function tooltip(h: HealthDTO | null): string {
  if (!h) return "Sem dados de saúde ainda"
  return [
    `Broker: ${h.broker}`,
    `API iniciada em ${formatDateTime(h.started_at)}`,
    h.connected ? `Conectado desde ${formatDateTime(h.connected_since)}` : "Sem conexão com o broker",
    `Última mensagem: ${h.last_message_at ? `${formatDateTime(h.last_message_at)} (há ${formatDuration(h.last_message_age_s)})` : "nenhuma ainda"}`,
    `Mensagens: ${formatNumber(h.messages_total)} · tópicos: ${formatNumber(h.topics_total)} · devices: ${formatNumber(h.devices_total)}`,
    `Reconexões: ${h.reconnects}`,
    h.last_error ? `Erro: ${h.last_error}` : "",
    `Alerta "sem mensagens" após ${h.stale_after_s}s`,
  ]
    .filter(Boolean)
    .join("\n")
}

export function HealthBadge({ health, backendDown }: { health: HealthDTO | null; backendDown: boolean }) {
  const key = backendDown ? "down" : (health?.status ?? "offline")
  const s = STYLES[key]
  return (
    <div
      title={backendDown ? "Não foi possível falar com o backend" : tooltip(health)}
      className={cn("flex cursor-help items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold", s.box)}
    >
      <span className={cn("size-2.5 rounded-full", s.dot)} />
      {health || backendDown ? s.label : "Verificando..."}
    </div>
  )
}
