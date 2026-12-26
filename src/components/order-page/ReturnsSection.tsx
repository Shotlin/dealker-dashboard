"use client"

import Link from "next/link"
import { useState } from "react"
import { Clock, PackageX, Plus, RotateCcw, ShieldCheck, Undo2, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useOrderReturnActions } from "@/hooks/useOrderReturns"
import { useReturnJourney } from "@/hooks/useReturnJourney"
import { ReturnSteps } from "@/components/refund-case/ReturnSteps"
import { ReturnHistory } from "./ReturnStages"
import { useRefundCase } from "@/hooks/useRefundCase"
import type { OrderOverview } from "@/types/order-overview.types"
import { day, money } from "./helpers"

type Refund = OrderOverview["problems"]["refunds"][number]

const STATE: Record<string, { label: string; cls: string; icon: React.ElementType; help: string }> = {
  PENDING: { label: "Open", cls: "bg-amber-50 text-amber-800 border-amber-200", icon: Clock, help: "Nothing has been refunded yet." },
  PROCESSING: { label: "Refund being sent", cls: "bg-amber-50 text-amber-800 border-amber-200", icon: Clock, help: "The refund is being processed." },
  APPROVED: { label: "Money returned", cls: "bg-emerald-50 text-emerald-800 border-emerald-200", icon: ShieldCheck, help: "The customer has been refunded." },
  REJECTED: { label: "Declined", cls: "bg-slate-100 text-slate-700 border-slate-200", icon: X, help: "No money was returned." },
  CANCELLED: { label: "Cancelled", cls: "bg-slate-100 text-slate-700 border-slate-200", icon: X, help: "The customer withdrew this request." },
}

function RefundCard({ r, orderId }: { r: Refund; orderId: string }) {
  const st = STATE[r.status] ?? STATE.PENDING
  const open = ["PENDING", "PROCESSING"].includes(r.status)
  const approved = r.status === "APPROVED"
  void orderId
  const journeyQ = useReturnJourney(r.id)
  const caseQ = useRefundCase(r.id)
  const qc = journeyQ.data?.qc ?? null
  const refundNow = qc?.price_status === "ACCEPTED" && qc.revised_price != null ? qc.revised_price : r.computed_amount
  const stageProps = { status: r.status, createdAt: r.created_at, resolvedAt: r.resolved_at, refundedAt: r.refunded_at, amount: r.resolved_amount ?? refundNow,
    toWallet: r.refund_destination === "WALLET", declineNote: r.admin_notes, journey: journeyQ.data, timeline: caseQ.data?.timeline }

  return (
    <div className="space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-base font-semibold"><Undo2 className="h-4 w-4" />{r.scope === "FULL_ORDER" ? "Return of the whole order" : "Return of some items"}</p>
          <p className="text-xs text-muted-foreground">Started by {r.source === "ADMIN" ? "your team" : "the customer"} on {day(r.created_at)}</p>
        </div>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", st.cls)}><st.icon className="h-3.5 w-3.5" />{st.label}</span>
      </div>

      {caseQ.data?.flow && <ReturnSteps step={caseQ.data.flow.step} />}

      <div className="rounded-lg bg-muted/50 p-3 text-sm">
        <p className="text-xs font-medium text-muted-foreground">Why the customer wants to return it</p>
        <p className="mt-0.5">“{r.reason}”</p>
      </div>

      {r.evidence && r.evidence.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Photos and video the customer sent</p>
          <div className="flex flex-wrap gap-2">
            {r.evidence.map((e, k) => e.kind === "VIDEO"
              ? <video key={k} src={e.url} controls preload="metadata" className="h-32 rounded-lg border bg-black" />
              : <a key={k} href={e.url} target="_blank" rel="noreferrer"><img src={e.url} alt={`Customer photo ${k + 1}`} className="h-32 rounded-lg border bg-white object-contain" /></a>)}
          </div>
        </div>
      )}

      {r.items && r.items.length > 0 && (
        <ul className="divide-y rounded-lg border text-sm">
          {r.items.map((i, k) => <li key={k} className="flex justify-between gap-3 p-2.5"><span><PackageX className="mr-1.5 inline h-3.5 w-3.5 text-muted-foreground" />{i.quantity} × {i.name}</span><span className="tabular-nums">{money(i.total)}</span></li>)}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Amount to refund</p>
          <p className="text-xl font-semibold tabular-nums">{money(r.resolved_amount ?? refundNow)}</p>
          <p className="text-xs text-muted-foreground">{approved ? `Sent to ${r.refund_destination === "WALLET" ? "the customer’s Dealkr wallet (instantly)" : "the original payment method (5–7 working days)"}` : "Sent to the customer after the item is back."}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">What the seller loses</p>
          <p className="text-xl font-semibold tabular-nums">{approved ? money(r.seller_reversal) : "—"}</p>
          <p className="text-xs text-muted-foreground">{approved ? "Taken back from the seller’s balance (their sale minus Dealkr’s commission)." : "After the refund the seller earns nothing from these items."}</p>
        </div>
      </div>

      <ReturnHistory {...stageProps} />

      {r.admin_notes && <p className="rounded-lg bg-muted/50 p-3 text-sm"><span className="text-xs font-medium text-muted-foreground">Your team’s note: </span>{r.admin_notes}</p>}

      <Button asChild><Link href={`/refund-requests/${r.id}`}>{open ? "Open and talk" : "See the whole return"}</Link></Button>
    </div>
  )
}

function StartReturnDialog({ d, open, onClose }: { d: OrderOverview; open: boolean; onClose: () => void }) {
  const { create } = useOrderReturnActions()
  const [scope, setScope] = useState<"FULL_ORDER" | "ITEMS">("FULL_ORDER")
  const [picked, setPicked] = useState<string[]>([])
  const [reason, setReason] = useState("")
  const [dest, setDest] = useState<"WALLET" | "RAZORPAY">("WALLET")
  const items = d.sellers.flatMap((s) => s.items.map((i) => ({ ...i, seller: s.vendor.name })))
  const amount = scope === "FULL_ORDER" ? d.payment.breakdown.total : items.filter((i) => picked.includes(i.id)).reduce((t, i) => t + i.subtotal, 0)
  const ready = reason.trim().length >= 3 && (scope === "FULL_ORDER" || picked.length > 0)
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Start a return for this customer</DialogTitle>
          <DialogDescription>Use this when the customer asked you by phone or chat. It appears below as an open return.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <RadioGroup value={scope} onValueChange={(v) => setScope(v as typeof scope)} className="grid grid-cols-2 gap-2">
            {([["FULL_ORDER", "Whole order"], ["ITEMS", "Only some items"]] as const).map(([v, t]) => (
              <Label key={v} htmlFor={`sc-${v}`} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 font-normal has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                <RadioGroupItem id={`sc-${v}`} value={v} />{t}
              </Label>
            ))}
          </RadioGroup>
          {scope === "ITEMS" && (
            <ul className="divide-y rounded-lg border">
              {items.map((i) => (
                <li key={i.id}>
                  <Label className="flex cursor-pointer items-center gap-3 p-3 font-normal">
                    <Checkbox checked={picked.includes(i.id)} onCheckedChange={(c) => setPicked((p) => (c ? [...p, i.id] : p.filter((x) => x !== i.id)))} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{i.name}</span><span className="text-xs text-muted-foreground">{i.quantity} × {money(i.unit_price)} · sold by {i.seller}</span></span>
                    <span className="text-sm tabular-nums">{money(i.subtotal)}</span>
                  </Label>
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-1.5"><Label>Reason *</Label><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What did the customer say? e.g. Screen arrived cracked." /></div>
          <div className="space-y-1.5">
            <Label>Refund to</Label>
            <RadioGroup value={dest} onValueChange={(v) => setDest(v as typeof dest)} className="grid grid-cols-2 gap-2">
              {([["WALLET", "Dealkr wallet"], ["RAZORPAY", "Original payment"]] as const).map(([v, t]) => (
                <Label key={v} htmlFor={`ds-${v}`} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 font-normal has-[:checked]:border-primary has-[:checked]:bg-primary/5"><RadioGroupItem id={`ds-${v}`} value={v} />{t}</Label>
              ))}
            </RadioGroup>
          </div>
          <p className="rounded-lg bg-muted/50 p-3 text-sm">Refund amount: <b className="tabular-nums">{money(amount)}</b></p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={!ready || create.isPending} onClick={() => create.mutate({ orderId: d.order.id, scope, reason: reason.trim(), orderItemIds: scope === "ITEMS" ? picked : undefined, destination: dest }, { onSuccess: onClose })}>Start return</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ReturnsSection({ d }: { d: OrderOverview }) {
  const [starting, setStarting] = useState(false)
  const refunds = d.problems.refunds
  const canStart = refunds.every((r) => !["PENDING", "PROCESSING", "APPROVED"].includes(r.status)) && !["CANCELLED"].includes(d.order.status)
  const pending = refunds.filter((r) => ["PENDING", "PROCESSING"].includes(r.status)).length

  return (
    <Card className={cn("shadow-none", pending > 0 && "border-amber-300")}>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><RotateCcw className="h-4 w-4" />Returns & refunds
          {pending > 0 && <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">{pending} open</Badge>}
        </CardTitle>
        {canStart && <Button size="sm" variant="outline" onClick={() => setStarting(true)}><Plus className="mr-1.5 h-3.5 w-3.5" />Start a return</Button>}
      </CardHeader>
      <CardContent className="space-y-4">
        {refunds.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-center">
            <Undo2 className="h-7 w-7 text-muted-foreground/60" />
            <p className="text-sm font-medium">No return or refund on this order</p>
            <p className="max-w-sm text-xs text-muted-foreground">If the customer wants to send something back, they ask in the app — or you can start it for them above.</p>
          </div>
        ) : refunds.map((r) => <RefundCard key={r.id} r={r} orderId={d.order.id} />)}
      </CardContent>
      <StartReturnDialog key={starting ? "o" : "c"} d={d} open={starting} onClose={() => setStarting(false)} />
    </Card>
  )
}
