import { ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn, formatDateTime, formatNumber, groupLabel } from "@/lib/utils"
import type { DeviceDTO } from "@/types/api"

const PAGE_SIZE_OPTIONS = [10, 50, 100] as const

function compact(payload: string): string {
  try {
    return JSON.stringify(JSON.parse(payload))
  } catch {
    return payload
  }
}

function PayloadCell({ payload }: { payload: string }) {
  const [open, setOpen] = useState(false)
  return (
    <pre
      onClick={() => setOpen((v) => !v)}
      title={open ? "Clique para recolher" : "Clique para expandir"}
      className={cn(
        "cursor-pointer rounded-md border bg-muted px-2.5 py-1.5 font-mono text-xs leading-snug",
        open ? "whitespace-pre-wrap break-all" : "truncate",
      )}
    >
      {open ? payload : compact(payload)}
    </pre>
  )
}

interface DeviceGroupProps {
  prefix: string
  devices: DeviceDTO[]
  total: number // total sem filtro
  filtered: boolean
}

export function DeviceGroup({ prefix, devices, total, filtered }: DeviceGroupProps) {
  const [open, setOpen] = useState(true)
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZE_OPTIONS)[number]>(10)
  const [page, setPage] = useState(0)

  const pageCount = Math.max(1, Math.ceil(devices.length / pageSize))

  useEffect(() => {
    setPage(0)
  }, [devices, pageSize])

  const start = page * pageSize
  const pageDevices = devices.slice(start, start + pageSize)

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-accent/50"
      >
        <ChevronRight className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-90")} />
        <span className="text-base font-semibold">{groupLabel(prefix)}</span>
        <Badge>{filtered ? `${devices.length} / ${total}` : total}</Badge>
        <span className="font-mono text-xs text-muted-foreground">{prefix}</span>
      </button>

      {open &&
        (devices.length === 0 ? (
          <div className="border-t px-5 py-8 text-center text-sm text-muted-foreground">
            {total ? "Nenhum device corresponde ao filtro." : "Nenhum device se comunicou ainda."}
          </div>
        ) : (
          <div className="overflow-x-auto border-t">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[27%]" />
                <col className="w-[30%]" />
                <col className="w-[10%]" />
                <col className="w-[15%]" />
              </colgroup>
              <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">ID</th>
                  <th className="px-4 py-2.5 font-semibold">Tópico</th>
                  <th className="px-4 py-2.5 font-semibold">Último payload</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Comunicações</th>
                  <th className="px-4 py-2.5 font-semibold">Última comunicação</th>
                </tr>
              </thead>
              <tbody>
                {pageDevices.map((d) => (
                  <tr key={d.topic} className="border-t align-top hover:bg-accent/40">
                    <td className="break-all px-4 py-3 font-semibold">{d.id}</td>
                    <td className="break-all px-4 py-3 font-mono text-xs text-muted-foreground">{d.topic}</td>
                    <td className="px-4 py-3">
                      <PayloadCell payload={d.payload} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatNumber(d.count)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{formatDateTime(d.last_seen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex flex-wrap items-center gap-3 border-t px-5 py-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>Mostrar</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value) as (typeof PAGE_SIZE_OPTIONS)[number])}
                  className="h-8 rounded-md border border-input bg-card px-2 text-sm"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <span>por página</span>
              </div>

              <div className="ml-auto flex items-center gap-3">
                <span>
                  {start + 1}–{Math.min(start + pageSize, devices.length)} de {devices.length}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    aria-label="Página anterior"
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pageCount - 1}
                    onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                    aria-label="Próxima página"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}
    </Card>
  )
}
