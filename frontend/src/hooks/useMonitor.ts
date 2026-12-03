import { useCallback, useEffect, useRef, useState } from "react"
import { api } from "@/services/api"
import type { DevicesDTO, HealthDTO } from "@/types/api"

/**
 * Healthcheck a cada `intervalMs`; a lista de devices só é recarregada
 * quando surge um device novo (health.version muda) ou no refresh manual.
 */
export function useMonitor(intervalMs = 3000) {
  const [health, setHealth] = useState<HealthDTO | null>(null)
  const [devices, setDevices] = useState<DevicesDTO | null>(null)
  const [backendDown, setBackendDown] = useState(false)
  const version = useRef(-1)

  const loadDevices = useCallback(async () => {
    const data = await api.getDevices()
    version.current = data.version
    setDevices(data)
  }, [])

  useEffect(() => {
    let alive = true
    const tick = async () => {
      try {
        const h = await api.getHealth()
        if (!alive) return
        setHealth(h)
        setBackendDown(false)
        if (h.version !== version.current) await loadDevices()
      } catch {
        if (alive) setBackendDown(true)
      }
    }
    void tick()
    const id = setInterval(tick, intervalMs)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [intervalMs, loadDevices])

  return { health, devices, backendDown, refresh: loadDevices }
}
