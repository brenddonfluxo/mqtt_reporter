import type { LucideIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface StatCardProps {
  title: string
  value: string
  hint?: string
  icon: LucideIcon
  compact?: boolean // valor menor (ex.: datas)
}

export function StatCard({ title, value, hint, icon: Icon, compact }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{title}</CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className={compact ? "text-xl font-bold tabular-nums" : "text-3xl font-bold tabular-nums"}>{value}</div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  )
}
