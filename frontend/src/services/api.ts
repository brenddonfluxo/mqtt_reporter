import axios from "axios"
import type { DevicesDTO, HealthDTO } from "@/types/api"
import { mockDevices, mockHealth } from "./mock"

// Padrão: API real em /api. Para ajustar o visual sem backend: VITE_USE_MOCK=true
export const useMock = import.meta.env.VITE_USE_MOCK === "true"

const baseURL = import.meta.env.VITE_API_URL ?? "/api"
const http = axios.create({ baseURL, timeout: 10_000 })

export type ReportFormat = "csv" | "pdf"

export const api = {
  async getHealth(): Promise<HealthDTO> {
    if (useMock) return mockHealth()
    // 503 = backend no ar, mas sem conexão com o broker MQTT (o corpo traz o detalhe)
    const { data } = await http.get<HealthDTO>("/health", {
      validateStatus: (s) => s === 200 || s === 503,
    })
    return data
  },

  async getDevices(): Promise<DevicesDTO> {
    if (useMock) return mockDevices()
    const { data } = await http.get<DevicesDTO>("/devices")
    return data
  },

  /** Baixa o relatório (o servidor responde com Content-Disposition: attachment). */
  downloadReport(format: ReportFormat, q = ""): void {
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""
    window.location.assign(`${baseURL}/report/${format}${qs}`)
  },
}
