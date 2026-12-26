"use client"

import { NotebookPen, PhoneCall } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { CaseTimelineEntry, Party, RefundCase } from "@/types/refund-case.types"
import { PARTY, fmtDateTime, PrivateBadge } from "./meta"

function LogColumn({ party, entries }: { party: Party; entries: CaseTimelineEntry[] }) {
  const P = PARTY[party]
  return (
    <section className={cn("rounded-xl border border-t-4 bg-card p-4", P.bar)}>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><P.icon className="h-4 w-4" />About {P.label.toLowerCase()}<span className="font-normal text-muted-foreground">({entries.length})</span></h3>
      {entries.length === 0 ? <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">No calls or notes yet.</p> : (
        <ul className="space-y-3">
          {entries.map((e) => (
            <li key={e.id} className="rounded-lg border p-3">
              <p className="flex items-center gap-1.5 text-sm font-medium">{e.type === "CALL" ? <PhoneCall className="h-3.5 w-3.5 text-emerald-600" /> : <NotebookPen className="h-3.5 w-3.5 text-yellow-600" />}{e.title}</p>
              {e.body && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{e.body}</p>}
              <p className="mt-1.5 text-[11px] text-muted-foreground">{e.actor ?? "Our team"} · {fmtDateTime(e.at)}{e.meta?.minutes ? ` · ${e.meta.minutes} min` : ""}</p>
              {e.meta?.recordingUrl && <audio src={e.meta.recordingUrl} controls className="mt-2 h-8 w-full" />}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function TalksTab({ c, onCall, onNote }: { c: RefundCase; onCall: () => void; onNote: () => void }) {
  const open = c.request.status === "PENDING"
  const log = c.timeline.filter((t) => t.type === "CALL" || t.type === "NOTE").reverse()

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="flex items-center gap-2 text-base font-semibold">Calls and notes <PrivateBadge /></h2><p className="text-sm text-muted-foreground">What each side told us on the phone, and what we wrote down.</p></div>
          {open && <div className="flex gap-2"><Button size="sm" onClick={() => onCall()}><PhoneCall className="mr-1.5 h-3.5 w-3.5" />Write down a call</Button><Button size="sm" variant="outline" onClick={() => onNote()}><NotebookPen className="mr-1.5 h-3.5 w-3.5" />Add note</Button></div>}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <LogColumn party="CUSTOMER" entries={log.filter((e) => e.party === "CUSTOMER")} />
          <LogColumn party="SELLER" entries={log.filter((e) => e.party === "SELLER")} />
        </div>
        {log.some((e) => e.party !== "CUSTOMER" && e.party !== "SELLER") && (
          <div className="grid gap-5 lg:grid-cols-2">
            <LogColumn party="COURIER" entries={log.filter((e) => e.party === "COURIER")} />
            <LogColumn party="TEAM" entries={log.filter((e) => e.party === "TEAM" || !e.party)} />
          </div>
        )}
      </section>

    </div>
  )
}
