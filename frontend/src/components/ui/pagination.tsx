import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"

interface PaginationProps {
  page: number
  pageCount: number
  pageSize: number
  pageSizeOptions: readonly number[]
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export function Pagination({
  page,
  pageCount,
  pageSize,
  pageSizeOptions,
  total,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const start = page * pageSize

  return (
    <div className="flex flex-wrap items-center gap-3 border-t px-7 py-4 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <span>Mostrar</span>
        <Select value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
          {pageSizeOptions.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </Select>
        <span>por página</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <span>
          {total === 0 ? 0 : start + 1}–{Math.min(start + pageSize, total)} de {total}
        </span>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => onPageChange(Math.max(0, page - 1))}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount - 1}
            onClick={() => onPageChange(Math.min(pageCount - 1, page + 1))}
            aria-label="Próxima página"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  )
}
