import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "medium" })
const numberFmt = new Intl.NumberFormat("pt-BR")

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? "—" : dateTime.format(d)
}

export function formatNumber(n: number | null | undefined): string {
  return numberFmt.format(n ?? 0)
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return "—"
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}min ${seconds % 60}s`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}min`
}

/** Prefixos cujo nome de exibição não segue o padrão "microprocessador_X_...". */
const GROUP_LABEL_OVERRIDES: Record<string, string> = {
  "pge/tunel_vento": "TÚNEL VENTO",
}

/** "/microprocessador_qavac_norteshopping" -> "QAVAC" */
export function groupLabel(prefix: string): string {
  if (prefix in GROUP_LABEL_OVERRIDES) return GROUP_LABEL_OVERRIDES[prefix]
  const match = /microprocessador_([^_]+)_/.exec(prefix)
  return (match?.[1] ?? prefix.replace(/^\//, "")).toUpperCase()
}
