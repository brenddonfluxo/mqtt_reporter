import { ChevronRight } from "lucide-react"
import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Pagination } from "@/components/ui/pagination"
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
        "cursor-pointer rounded-lg border bg-muted px-2.5 py-1.5 font-mono text-xs leading-snug",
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
        className="flex w-full items-center gap-3 px-7 py-5 text-left hover:bg-muted/60"
      >
        <ChevronRight className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-90")} />
        <span className="text-base font-semibold">{groupLabel(prefix)}</span>
        <Badge>{filtered ? `${devices.length} / ${total}` : total}</Badge>
        <span className="font-mono text-xs text-muted-foreground">{prefix}</span>
      </button>

      {open &&
        (devices.length === 0 ? (
          <div className="border-t px-7 py-10 text-center text-sm text-muted-foreground">
            {total ? "Nenhum device corresponde ao filtro." : "Nenhum device se comunicou ainda."}
          </div>
        ) : (
          <div>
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
                    <th className="px-5 py-3.5 font-semibold">ID</th>
                    <th className="px-5 py-3.5 font-semibold">Tópico</th>
                    <th className="px-5 py-3.5 font-semibold">Último payload</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Comunicações</th>
                    <th className="px-5 py-3.5 font-semibold">Última comunicação</th>
                  </tr>
                </thead>
                <tbody>
                  {pageDevices.map((d) => (
                    <tr key={d.topic} className="border-t align-top hover:bg-muted/40">
                      <td className="break-all px-5 py-4 font-semibold">{d.id}</td>
                      <td className="break-all px-5 py-4 font-mono text-xs text-muted-foreground">{d.topic}</td>
                      <td className="px-5 py-4">
                        <PayloadCell payload={d.payload} />
                      </td>
                      <td className="px-5 py-4 text-right tabular-nums">{formatNumber(d.count)}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted-foreground">
                        {formatDateTime(d.last_seen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              pageCount={pageCount}
              pageSize={pageSize}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              total={devices.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => setPageSize(size as (typeof PAGE_SIZE_OPTIONS)[number])}
            />
          </div>
        ))}
    </Card>
  )
}
