import type { LucideIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  title: string
  value: string
  hint?: string
  icon: LucideIcon
  compact?: boolean // valor menor (ex.: datas)
  /** "surface" = card claro padrão; "ink" = destaque escuro */
  variant?: "surface" | "ink"
}

export function StatCard({ title, value, hint, icon: Icon, compact, variant = "surface" }: StatCardProps) {
  const ink = variant === "ink"
  return (
    <Card variant={variant}>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className={ink ? "text-ink-muted" : undefined}>{title}</CardTitle>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            ink ? "bg-ink-foreground/10 text-ink-foreground" : "bg-accent text-accent-foreground",
          )}
        >
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent>
        <div className={cn("font-bold tabular-nums", compact ? "text-xl" : "text-3xl")}>{value}</div>
        {hint && <div className={cn("mt-1 text-xs", ink ? "text-ink-muted" : "text-muted-foreground")}>{hint}</div>}
      </CardContent>
    </Card>
  )
}
