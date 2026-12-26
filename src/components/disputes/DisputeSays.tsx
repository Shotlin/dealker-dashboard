"use client"

/**
 * The two sides of a dispute, the same everywhere in the dashboard: customer in red, vendor in yellow.
 * Each box is also labelled in words, so colour is never the only signal.
 */

import Link from "next/link"
import { useState } from "react"
import { Paperclip } from "lucide-react"
import { StepBadge } from "@/components/refund-case/ReturnSteps"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAddVendorNote, useDispute } from "@/hooks/useDisputes"
import { usePermissions } from "@/hooks/usePermissions"
import type { Dispute, DisputeEntity, Said } from "@/services/disputes.service"
import { cn, formatDateTime, formatMoney } from "@/lib/utils"

export const SOURCE_LABEL: Record<string, string> = { RETAIL: "Retail", AUCTION: "Auction", REPAIR: "Repair", B2B: "B2B vendor", SUPPORT: "Support" }

const TONE = {
  customer: { box: "border-red-400 bg-red-50", title: "text-red-700" },
  vendor: { box: "border-yellow-400 bg-yellow-100", title: "text-yellow-800" },
}

function Entry({ said }: { said: Said }) {
  return (
    <li className="text-sm text-foreground">
      {said.label && <span className="font-medium">{said.label}{said.text ? ": " : ""}</span>}
      <span className="whitespace-pre-wrap break-words">{said.text}</span>
      <span className="ml-2 whitespace-nowrap text-[11px] text-muted-foreground">{formatDateTime(said.at)}</span>
      {said.evidence?.map((e, i) =>
        e.url ? (
          <a key={e.url} href={e.url} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-0.5 text-xs underline">
            <Paperclip className="h-3 w-3" aria-hidden />Proof {i + 1}
          </a>
        ) : null,
      )}
    </li>
  )
}

function Box({ side, who, entries, empty }: { side: "customer" | "vendor"; who: string; entries: Said[]; empty: string }) {
  return (
    <div className={cn("rounded-lg border-l-4 px-3 py-2", TONE[side].box)} data-testid={`${side}-says`}>
      <p className={cn("text-xs font-semibold uppercase tracking-wide", TONE[side].title)}>{who}</p>
      {entries.length === 0 ? <p className="text-sm italic text-muted-foreground">{empty}</p> : (
        <ul className="mt-1 space-y-1">{entries.map((s, i) => <Entry key={i} said={s} />)}</ul>
      )}
    </div>
  )
}

function VendorNoteDialog({ dispute, open, onOpenChange }: { dispute: Dispute; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [note, setNote] = useState("")
  const [vendorId, setVendorId] = useState("")
  const save = useAddVendorNote()
  const many = dispute.vendors.length > 1
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>What did the vendor say? · {dispute.reference}</DialogTitle>
          <DialogDescription>Record what the vendor told you on a call or chat. It is saved with your name and shown in yellow.</DialogDescription>
        </DialogHeader>
        {many && (
          <Select value={vendorId} onValueChange={setVendorId}>
            <SelectTrigger aria-label="Vendor"><SelectValue placeholder="Choose the vendor" /></SelectTrigger>
            <SelectContent>{dispute.vendors.map((v) => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
          </Select>
        )}
        <Textarea rows={4} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder="Vendor's explanation…" aria-label="Vendor's explanation" />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={save.isPending || note.trim().length < 3 || (many && !vendorId)}
            onClick={() => save.mutate({ type: dispute.entity_type, id: dispute.id, note: note.trim(), vendorId: vendorId || undefined }, { onSuccess: () => { setNote(""); onOpenChange(false) } })}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function DisputeCard({ dispute: d, showHeader = true }: { dispute: Dispute; showHeader?: boolean }) {
  const [adding, setAdding] = useState(false)
  const { can } = usePermissions()
  return (
    <section className={cn("space-y-2 rounded-xl border bg-white p-4", d.is_open && "border-red-300")} data-testid="dispute-card">
      {showHeader && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">{SOURCE_LABEL[d.source]}</span>
          <Link href={d.link} className="text-sm font-semibold hover:underline">{d.title} · {d.reference}</Link>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", d.is_open ? "bg-red-600 text-white" : "bg-muted text-muted-foreground")}>
            {d.is_open ? "Open" : "Closed"}
          </span>
          {d.step && <StepBadge step={d.step} />}
          {Boolean(d.unread) && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">{d.unread} new message{d.unread === 1 ? "" : "s"}</span>}
          <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(d.raised_at)}{d.amount ? ` · ${formatMoney(d.amount)}` : ""}</span>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Customer: <span className="font-medium text-foreground">{d.customer.name ?? "—"}</span>{d.customer.phone ? ` (${d.customer.phone})` : ""}
        {" · "}Vendor:{" "}
        {d.vendors.length === 0 ? "not assigned" : d.vendors.map((v, i) => (
          <span key={v.id}>{i > 0 && ", "}<Link href={`/disputes?vendorId=${v.id}`} className="font-medium text-foreground underline">{v.name}</Link>{v.phone ? ` (${v.phone})` : ""}</span>
        ))}
      </p>
      <div className="grid gap-2 md:grid-cols-2">
        <Box side="customer" who={d.source === "B2B" ? "Buyer says" : "Customer says"} entries={d.customer_says} empty="No reason written." />
        <Box side="vendor" who="Vendor says" entries={d.vendor_says} empty="Vendor hasn’t replied yet." />
      </div>
      {d.resolution && <p className="text-xs text-muted-foreground">Resolution: {d.resolution}</p>}
      <div className="flex justify-end gap-2">
        {can("alerts.manage") && d.vendors.length > 0 && <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>Add vendor’s answer from a call</Button>}
        {showHeader && <Button size="sm" asChild><Link href={d.link}>{d.entity_type === "refund_request" ? "Open and talk" : "Open"}</Link></Button>}
      </div>
      <VendorNoteDialog dispute={d} open={adding} onOpenChange={setAdding} />
    </section>
  )
}

/** Drop onto any record page. Shows `fallback` (default: nothing) while loading, without access, or with no dispute. */
export function DisputeFor({ type, id, fallback = null }: { type: DisputeEntity; id: string; fallback?: React.ReactNode }) {
  const { data } = useDispute(type, id)
  return data ? <DisputeCard dispute={data} showHeader={false} /> : <>{fallback}</>
}

/** One-line red / yellow preview for notification rows. */
export function ComplaintPreview({ complaint: c }: { complaint: import("@/services/alerts.service").AlertComplaint }) {
  return (
    <div className="mt-1 space-y-1" data-testid="alert-complaint">
      <p className="text-[11px] text-muted-foreground">{c.reference} · Vendor: {c.vendor_names.join(", ") || "not assigned"}</p>
      {c.customer_says && (
        <p className="line-clamp-2 rounded border-l-4 border-red-400 bg-red-50 px-2 py-1 text-xs">
          <span className="font-semibold text-red-700">Customer: </span>{c.customer_says.text}
        </p>
      )}
      <p className="line-clamp-2 rounded border-l-4 border-yellow-400 bg-yellow-100 px-2 py-1 text-xs">
        <span className="font-semibold text-yellow-800">Vendor: </span>{c.vendor_says?.text ?? "No reply yet"}
      </p>
    </div>
  )
}
