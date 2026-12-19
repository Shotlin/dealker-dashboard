"use client"

/**
 * App Diagnostics — every customer-app device that reported in, and a live timeline of one
 * device (startup steps, API calls, errors, screens). Used to see why a phone is stuck.
 */

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, RefreshCw, Smartphone } from "lucide-react"

import api from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

interface Device {
  device_id: string
  session_id: string
  app_version: string | null
  platform: string | null
  ip: string | null
  last_seen: string
  last_event: string
  screen: string | null
  user_name: string | null
  user_phone: string | null
  events: number
  errors: number
  loops: number
}

interface DiagEvent {
  id: string
  session_id: string
  app_version: string | null
  event: string
  level: "debug" | "info" | "warn" | "error"
  data: Record<string, unknown>
  client_at: string | null
  created_at: string
}

const ago = (iso: string) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.round(s / 60)}m ago`
  return `${Math.round(s / 3600)}h ago`
}
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })

const LEVEL_STYLE: Record<string, string> = {
  error: "bg-red-50 text-red-700 border-red-200",
  warn: "bg-amber-50 text-amber-700 border-amber-200",
  info: "bg-slate-50 text-slate-600 border-slate-200",
  debug: "bg-slate-50 text-slate-400 border-slate-200",
}

/** One line a person can read: "GET /theme/... → 200 in 63 ms". */
function summary(e: DiagEvent): string {
  const d = e.data ?? {}
  const v = (k: string) => (d[k] == null ? "" : String(d[k]))
  switch (e.event) {
    case "api":
      return `${v("method")} ${v("path")} → ${v("status") || v("errorType") || "no reply"} in ${v("ms")} ms${d.error ? ` · ${v("error")}` : ""}`
    case "startup_step":
      return `${v("step")} took ${v("ms")} ms${d.error ? ` · FAILED: ${v("error")}` : ""}`
    case "route":
      return `Opened ${v("route")}`
    case "heartbeat":
      return `Alive on ${v("route") || "?"} (${v("uptimeS")} s since launch)`
    case "refetch_loop":
      return `STUCK RELOADING: ${v("method")} ${v("path")} ${v("countIn30s")}× in 30 s on ${v("route")}`
    case "sections_changed":
      return `Home sections changed (${v("tab")}, ${v("sections")} sections) → screen reloads`
    case "app_start":
      return `App started · ${v("os")} · ${v("api")}`
    case "splash":
      return `Splash: ${Object.entries(d).map(([k, x]) => `${k}=${x}`).join(", ")}`
    case "lifecycle":
      return `App ${v("state")} on ${v("route")}`
    default:
      return d.error ? v("error") : JSON.stringify(d).slice(0, 200)
  }
}

export default function AppDiagnosticsPage() {
  const [search, setSearch] = useState("")
  const [hours, setHours] = useState(24)
  const [selected, setSelected] = useState<string | null>(null)
  const [live, setLive] = useState(true)
  const [onlyProblems, setOnlyProblems] = useState(false)

  const devices = useQuery({
    queryKey: ["app-diagnostics", "devices", search, hours],
    queryFn: async () =>
      (await api.get<{ data: Device[] }>("/admin/app-diagnostics/devices", { params: { search, hours } })).data.data,
    refetchInterval: live ? 10_000 : false,
  })
  const events = useQuery({
    queryKey: ["app-diagnostics", "events", selected],
    queryFn: async () =>
      (await api.get<{ data: DiagEvent[] }>(`/admin/app-diagnostics/devices/${selected}/events`, { params: { limit: 500 } })).data.data,
    enabled: !!selected,
    refetchInterval: live ? 5_000 : false,
  })
  const device = devices.data?.find((d) => d.device_id === selected)
  const shown = useMemo(
    () => (events.data ?? []).filter((e) => !onlyProblems || e.level === "error" || e.level === "warn"),
    [events.data, onlyProblems],
  )

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">App diagnostics</h1>
          <p className="text-sm text-muted-foreground">
            Customer-app phones report startup steps, API calls, errors and the screen they are on. Pick a phone to watch it live.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={live} onCheckedChange={setLive} /> Live
          </label>
          <Button variant="outline" size="sm" onClick={() => { devices.refetch(); events.refetch() }}>
            <RefreshCw className="mr-1 h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
        <Card className="shadow-none">
          <CardContent className="space-y-3 p-3">
            <div className="flex gap-2">
              <Input placeholder="Phone number, name, device id or IP" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select
                className="rounded-md border bg-background px-2 text-sm"
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                aria-label="Time window"
              >
                <option value={1}>1 h</option>
                <option value={24}>24 h</option>
                <option value={168}>7 days</option>
              </select>
            </div>
            {devices.isError && <p className="text-sm text-red-600">Could not load devices. Is the backend updated?</p>}
            {devices.data?.length === 0 && <p className="text-sm text-muted-foreground">No phone has reported yet. Install the new APK and open it.</p>}
            <div className="max-h-[70vh] space-y-2 overflow-y-auto">
              {devices.data?.map((d) => (
                <button
                  key={d.device_id}
                  type="button"
                  onClick={() => setSelected(d.device_id)}
                  className={`w-full rounded-lg border p-3 text-left hover:bg-muted/50 ${selected === d.device_id ? "border-primary ring-1 ring-primary" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate text-sm font-medium">{d.user_name || d.user_phone || "Signed out"}</span>
                    {d.user_phone && d.user_name && <span className="text-xs text-muted-foreground">{d.user_phone}</span>}
                    <span className="ml-auto text-xs text-muted-foreground">{ago(d.last_seen)}</span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {d.app_version} · {d.platform} · on {d.screen || "?"} · {d.device_id}
                  </p>
                  <div className="mt-1 flex gap-1">
                    {d.loops > 0 && <Badge variant="outline" className={LEVEL_STYLE.error}>Stuck reloading</Badge>}
                    {d.errors > 0 && <Badge variant="outline" className={LEVEL_STYLE.error}>{d.errors} errors</Badge>}
                    <Badge variant="outline">{d.events} events</Badge>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="space-y-3 p-3">
            {!selected ? (
              <p className="p-6 text-sm text-muted-foreground">Pick a phone on the left.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{device?.user_name || device?.user_phone || selected}</p>
                  <span className="text-xs text-muted-foreground">{device?.app_version} · IP {device?.ip}</span>
                  <label className="ml-auto flex items-center gap-2 text-xs">
                    <Switch checked={onlyProblems} onCheckedChange={setOnlyProblems} /> Only errors and warnings
                  </label>
                </div>
                {(device?.loops ?? 0) > 0 && (
                  <p className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-700">
                    <AlertTriangle className="h-4 w-4" /> This phone kept re-asking for the same data. Look for “STUCK RELOADING” below.
                  </p>
                )}
                <div className="max-h-[70vh] overflow-y-auto rounded-md border">
                  <table className="w-full text-xs">
                    <tbody>
                      {shown.map((e) => (
                        <tr key={e.id} className="border-b align-top last:border-0">
                          <td className="whitespace-nowrap px-2 py-1.5 tabular-nums text-muted-foreground">{time(e.client_at ?? e.created_at)}</td>
                          <td className="px-2 py-1.5">
                            <Badge variant="outline" className={LEVEL_STYLE[e.level] ?? LEVEL_STYLE.info}>{e.event}</Badge>
                          </td>
                          <td className="w-full px-2 py-1.5">
                            <span className="break-all">{summary(e)}</span>
                            {typeof e.data?.stack === "string" && (
                              <details>
                                <summary className="cursor-pointer text-muted-foreground">stack</summary>
                                <pre className="whitespace-pre-wrap text-[10px]">{e.data.stack}</pre>
                              </details>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {events.isLoading && <p className="p-3 text-sm text-muted-foreground">Loading…</p>}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
