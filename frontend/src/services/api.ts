import axios from "axios"
import type { DevicesDTO, HealthDTO } from "@/types/api"

const baseURL = import.meta.env.VITE_API_URL ?? "/api"
const http = axios.create({ baseURL, timeout: 10_000 })

export type ReportFormat = "csv" | "pdf"

export const api = {
  async getHealth(): Promise<HealthDTO> {
    // 503 = backend no ar, mas sem conexão com o broker MQTT (o corpo traz o detalhe)
    const { data } = await http.get<HealthDTO>("/health", {
      validateStatus: (s) => s === 200 || s === 503,
    })
    return data
  },

  async getDevices(): Promise<DevicesDTO> {
    const { data } = await http.get<DevicesDTO>("/devices")
    return data
  },

  /** Baixa o relatório (o servidor responde com Content-Disposition: attachment). */
  downloadReport(format: ReportFormat, q = ""): void {
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""
    window.location.assign(`${baseURL}/report/${format}${qs}`)
  },
}
