import { Activity, Clock, FileDown, FileText, Hash, RefreshCw, Search, Server } from "lucide-react"
import { useMemo, useState } from "react"
import { DeviceGroup } from "@/components/DeviceGroup"
import { HealthBadge } from "@/components/HealthBadge"
import { StatCard } from "@/components/StatCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMonitor } from "@/hooks/useMonitor"
import { api } from "@/services/api"
import { formatDateTime, formatDuration, formatNumber } from "@/lib/utils"

export function Dashboard() {
  const { health, devices, backendDown, refresh } = useMonitor()
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()

  const groups = useMemo(
    () =>
      (devices?.groups ?? []).map((g) => ({
        ...g,
        visible: g.devices.filter((d) => !q || `${d.id} ${d.topic} ${d.payload}`.toLowerCase().includes(q)),
      })),
    [devices, q],
  )

  const banner = backendDown
    ? "Backend inacessível: a página não está recebendo dados. Verifique se a API está rodando."
    : health?.status === "offline"
      ? `Sem conexão com o broker MQTT (${health.broker}). Os dados abaixo são os últimos recebidos.`
      : health?.status === "stale"
        ? `Conectado ao broker, mas sem mensagens há ${formatDuration(health.last_message_age_s)}. Os dados podem estar desatualizados.`
        : null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-6 py-4">
          <div className="mr-auto">
            <h1 className="text-lg font-bold tracking-tight">MQTT Manager</h1>
            <p className="text-xs text-muted-foreground">Relatório de devices · somente leitura</p>
          </div>
          <HealthBadge health={health} backendDown={backendDown} />
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {banner && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {banner}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Devices que comunicaram"
            value={formatNumber(health?.devices_total)}
            icon={Server}
            hint="Microprocessador"
            variant="ink"
          />
          <StatCard
            title="Mensagens recebidas"
            value={formatNumber(health?.messages_total)}
            icon={Activity}
            hint={health?.started_at ? `Desde ${formatDateTime(health.started_at)}` : "Desde que a API iniciou"}
          />
          <StatCard title="Tópicos monitorados" value={formatNumber(health?.topics_total)} icon={Hash} />
          <StatCard title="Última comunicação" value={formatDateTime(health?.last_message_at)} icon={Clock} compact />
        </section>

        <section className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-64 max-w-xl flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrar por device, tópico ou payload..."
              className="pl-9"
              type="search"
            />
          </div>
          <Button variant="outline" onClick={() => void refresh()} title="Recarrega a lista com os payloads mais recentes">
            <RefreshCw /> Atualizar payloads
          </Button>
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              disabled={backendDown}
              onClick={() => api.downloadReport("csv", query)}
              title={q ? "Exporta apenas os devices que correspondem ao filtro" : "Exporta todos os devices"}
            >
              <FileText /> Exportar CSV
            </Button>
            <Button
              variant="outline"
              disabled={backendDown}
              onClick={() => api.downloadReport("pdf", query)}
              title={q ? "Exporta apenas os devices que correspondem ao filtro" : "Exporta todos os devices"}
            >
              <FileDown /> Exportar PDF
            </Button>
          </div>
        </section>

        <section className="space-y-4">
          {groups.map((g) => (
            <DeviceGroup key={g.prefix} prefix={g.prefix} devices={g.visible} total={g.devices.length} filtered={!!q} />
          ))}
        </section>

        <p className="text-center text-xs text-muted-foreground">
          Lista de {formatDateTime(devices?.generated_at)} · atualizada automaticamente quando um device novo se comunica
        </p>
      </main>
    </div>
  )
}
