"use client"

import { useState } from "react"
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react"
import type { DeviceQcRow } from "@/types/device-qc.types"

/** Per-device IMEI, battery, score, invoice link and the expandable sectioned checklist report. */
export function DeviceQcTable({ devices }: { devices: DeviceQcRow[] }) {
  const [open, setOpen] = useState<string | null>(null)
  if (!devices.length) return <p className="text-sm text-muted-foreground">No devices recorded.</p>
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm" aria-label="Devices">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
          <tr><th className="p-2">Unit</th><th className="p-2">IMEI</th><th className="p-2">Battery</th><th className="p-2">Score</th><th className="p-2">Invoice</th><th className="p-2">Checklist</th></tr>
        </thead>
        <tbody>
          {devices.map((d, i) => {
            const id = String(d.unit_no ?? d.unitNo ?? i + 1)
            const report = d.checklist_report ?? d.checklistReport ?? null
            const invoiceUrl = d.invoice_url ?? d.invoiceUrl ?? null
            const battery = d.battery_health ?? d.batteryHealth
            const isOpen = open === id
            return (
              <tr key={id} className="border-t align-top">
                <td className="p-2 font-medium">{id}</td>
                <td className="p-2 font-mono text-xs">{d.imei ?? d.imeiMasked ?? "—"}</td>
                <td className="p-2">{battery != null ? `${battery}%` : "—"}</td>
                <td className="p-2">{d.score ?? "—"}</td>
                <td className="p-2">
                  {invoiceUrl
                    ? <a href={invoiceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Invoice <ExternalLink className="h-3 w-3" /></a>
                    : (d.hasInvoice ?? d.has_invoice) ? "Uploaded" : <span className="text-muted-foreground">None</span>}
                </td>
                <td className="p-2">
                  {report ? (
                    <div>
                      <button type="button" onClick={() => setOpen(isOpen ? null : id)} aria-expanded={isOpen}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                        {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        {report.passed} passed · {report.failed} to note
                      </button>
                      {isOpen && (
                        <div className="mt-2 space-y-2">
                          {report.sections.map((s) => (
                            <div key={s.key}>
                              <p className="text-xs font-semibold">{s.title}</p>
                              <ul className="text-xs">
                                {s.items.map((it) => (
                                  <li key={it.key} className={it.ok === false ? "text-red-600" : "text-muted-foreground"}>
                                    {it.ok === false ? "✗" : it.ok ? "✓" : "–"} {it.label}: {it.value}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : <span className="text-muted-foreground">—</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
