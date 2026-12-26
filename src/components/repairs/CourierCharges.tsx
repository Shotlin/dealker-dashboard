"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { cn, formatMoney } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { QueryErrorBlock } from "@/components/shared/query-error-block"
import { useDebounce } from "@/hooks/useDebounce"
import { useCourierChargeAction, useCourierCharges } from "@/hooks/useRepairCourier"
import { PAYER_LABEL, TRIP_LABEL, type CourierCharge } from "@/services/repair-courier.service"
import { fmtDay } from "./repair-ui"

const shopOwes = (c: CourierCharge) => c.shopOwes > 0 && !c.shopPaidAt && !["WAIVED", "CANCELLED"].includes(c.status)

export function chargeStatus(c: CourierCharge): { label: string; tone: string } {
  const amber = "bg-amber-50 text-amber-800", green = "bg-emerald-50 text-emerald-700", grey = "bg-muted text-muted-foreground"
  if (c.payer === "CUSTOMER" && shopOwes(c)) return { label: "Cash with shop", tone: amber }
  return {
    PLANNED: { label: "Not booked yet", tone: grey }, DUE: { label: "To collect", tone: amber }, PAID: { label: "Paid", tone: green }, WAIVED: { label: "Removed", tone: grey },
    COVERED: { label: "Paid by Dealkr", tone: grey }, NOT_USED: { label: "Shop’s own courier", tone: grey }, CANCELLED: { label: "Cancelled", tone: grey },
  }[c.status]
}
export function ChargeStatus({ c }: { c: CourierCharge }) {
  const s = chargeStatus(c)
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", s.tone)}>{s.label}</span>
}

const canWaive = (c: CourierCharge) => (c.payer === "CUSTOMER" ? c.status === "DUE" : c.payer === "VENDOR" && (shopOwes(c) || c.status === "PLANNED"))

/** "Remove charge" / "Mark as received" with a reason. */
export function ChargeActions({ c }: { c: CourierCharge }) {
  const act = useCourierChargeAction()
  const [action, setAction] = useState<"WAIVE" | "RECEIVED" | null>(null)
  const [note, setNote] = useState("")
  if (!canWaive(c) && !shopOwes(c)) return null
  const close = () => { setAction(null); setNote("") }
  return (
    <>
      <div className="flex flex-wrap justify-end gap-1">
        {shopOwes(c) && <Button size="sm" variant="outline" className="h-7" onClick={() => setAction("RECEIVED")}>Mark received</Button>}
        {canWaive(c) && <Button size="sm" variant="ghost" className="h-7" onClick={() => setAction("WAIVE")}>Remove charge</Button>}
      </div>
      <Dialog open={!!action} onOpenChange={(o) => { if (!o) close() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{action === "WAIVE" ? `Remove the ${TRIP_LABEL[c.leg].toLowerCase()} charge?` : "Mark as received"}</DialogTitle>
            <DialogDescription>{action === "WAIVE" ? `${PAYER_LABEL[c.payer]} will not pay it. Dealkr covers the courier.` : `The shop paid ${formatMoney(c.shopOwes)} outside its Dealkr wallet. Nothing more is taken from the wallet.`}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5"><Label htmlFor="charge-note">Reason</Label><Input id="charge-note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></div>
          <DialogFooter><Button variant="outline" onClick={close}>Cancel</Button>
            <Button disabled={act.isPending || note.trim().length < 3} onClick={() => act.mutate({ id: c.id, action: action!, note: note.trim() }, { onSuccess: close })}>{action === "WAIVE" ? "Remove charge" : "Mark received"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

const ALL = "all"
const PAYERS = [[ALL, "Everyone"], ["CUSTOMER", "Customer pays"], ["VENDOR", "Repair shop pays"], ["COMPANY", "Dealkr pays"]] as const
const STATUSES = [[ALL, "Any status"], ["DUE", "To collect"], ["SHOP_DUE", "Shop owes Dealkr"], ["PAID", "Paid"], ["COVERED", "Paid by Dealkr"], ["PLANNED", "Not booked yet"], ["WAIVED", "Removed"], ["NOT_USED", "Shop’s own courier"], ["CANCELLED", "Cancelled"]] as const

export function CourierCharges({ onOpen, canAct }: { onOpen: (repairId: string) => void; canAct: boolean }) {
  const [search, setSearch] = useState("")
  const [payer, setPayer] = useState<string>(ALL)
  const [status, setStatus] = useState<string>(ALL)
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [page, setPage] = useState(1)
  const q = useDebounce(search, 300)
  const list = useCourierCharges({ q, payer: payer === ALL ? "" : payer, status: status === ALL ? "" : status, from, to, page })
  const set = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1) }
  if (list.isError) return <QueryErrorBlock error={list.error} onRetry={() => list.refetch()} />
  const s = list.data?.summary
  const cards = s && [
    ["Courier cost", s.courierCost, s.costUnknown ? `${s.costUnknown} without a price` : "Charged by Delhivery"],
    ["Customers paid", s.customerPaid, s.customerDue > 0 ? `${formatMoney(s.customerDue)} to collect` : "Nothing to collect"],
    ["Repair shops paid", s.shopPaid, s.shopDue > 0 ? `${formatMoney(s.shopDue)} still owed` : "Nothing owed"],
    [s.dealkrPaid >= 0 ? "Paid by Dealkr" : "Left over", Math.abs(s.dealkrPaid), "Cost minus what came in"],
  ] as Array<[string, number, string]> | undefined
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards ? cards.map(([l, v, sub]) => (
          <div key={l} className="min-w-0 rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">{l}</p><p className="mt-1 text-xl font-semibold tabular-nums">{formatMoney(v)}</p><p className="mt-0.5 text-xs text-muted-foreground">{sub}</p></div>
        )) : Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-0 flex-1 basis-56"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden /><Input className="pl-8" aria-label="Search charges" placeholder="Repair code, customer, shop or AWB" value={search} onChange={(e) => set(setSearch)(e.target.value)} /></div>
        <Select value={payer} onValueChange={set(setPayer)}><SelectTrigger className="w-44" aria-label="Who pays"><SelectValue /></SelectTrigger><SelectContent>{PAYERS.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select>
        <Select value={status} onValueChange={set(setStatus)}><SelectTrigger className="w-44" aria-label="Status"><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select>
        <Input type="date" className="w-40" aria-label="From date" value={from} max={to || undefined} onChange={(e) => set(setFrom)(e.target.value)} />
        <Input type="date" className="w-40" aria-label="To date" value={to} min={from || undefined} onChange={(e) => set(setTo)(e.target.value)} />
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground"><tr>
            {["Repair", "Trip", "Shop", "Who pays", "Charged", "Courier cost", "Status", ""].map((h) => <th key={h} scope="col" className={cn("px-3 py-2.5 font-medium", ["Charged", "Courier cost"].includes(h) && "text-right")}>{h}</th>)}
          </tr></thead>
          <tbody>
            {list.isLoading && <tr><td colSpan={8} className="p-3"><Skeleton className="h-40 w-full" /></td></tr>}
            {list.data?.items.map((c) => (
              <tr key={c.id} className="border-b align-top last:border-0">
                <td className="px-3 py-2.5"><button type="button" className="font-medium text-primary hover:underline" onClick={() => onOpen(c.requestId)}>{c.code}</button><p className="text-xs text-muted-foreground">{c.customer} · {fmtDay(c.createdAt)}</p></td>
                <td className="px-3 py-2.5">{TRIP_LABEL[c.leg]}{c.awb && <p className="font-mono text-[11px] text-muted-foreground">AWB {c.awb}</p>}</td>
                <td className="px-3 py-2.5">{c.shop ?? "—"}</td>
                <td className="px-3 py-2.5">{PAYER_LABEL[c.payer]}<p className="text-xs text-muted-foreground">{c.ruleName ?? "No rule"}</p></td>
                <td className="px-3 py-2.5 text-right tabular-nums">{c.payer === "COMPANY" || c.status === "PLANNED" ? "—" : formatMoney(c.amount)}{c.priceSource === "BACKUP" && <p className="text-xs text-amber-700">Backup price</p>}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{c.courierCost == null ? "—" : formatMoney(c.courierCost)}{c.weightGrams != null && <p className="text-xs text-muted-foreground">{c.weightGrams} g</p>}</td>
                <td className="px-3 py-2.5"><ChargeStatus c={c} />{c.note && <p className="mt-1 max-w-[220px] text-xs text-muted-foreground">{c.note}</p>}</td>
                <td className="px-3 py-2.5">{canAct && <ChargeActions c={c} />}</td>
              </tr>
            ))}
            {list.data && !list.data.items.length && <tr><td colSpan={8} className="px-3 py-10 text-center text-muted-foreground">No courier charges match. They appear when a customer books a repair with pickup & delivery.</td></tr>}
          </tbody>
        </table>
      </div>
      {list.data && list.data.pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm"><span className="text-muted-foreground">Page {list.data.page} of {list.data.pages}</span>
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={page >= list.data.pages} onClick={() => setPage(page + 1)}>Next</Button></div>
      )}
    </section>
  )
}
