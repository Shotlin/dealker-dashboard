"use client"

import { cn } from "@/lib/utils"
import type { CaseTimelineEntry } from "@/types/refund-case.types"
import type { ReturnJourney } from "@/types/return-journey.types"
import { dayTime, money } from "./helpers"

type Props = {
  status: string
  createdAt: string
  resolvedAt?: string | null
  refundedAt?: string | null
  amount: number
  toWallet: boolean
  declineNote?: string | null
  journey?: ReturnJourney | null
  timeline?: CaseTimelineEntry[]
}

type SellerAnswer = { yes: boolean; seller: string | null; reason: string | null; at: string }

function sellerAnswers(timeline: CaseTimelineEntry[] = []): SellerAnswer[] {
  return timeline
    .filter((e) => e.party === "SELLER" && /^Seller (approved|rejected) the return/i.test(e.title))
    .map((e) => ({ yes: /approved/i.test(e.title), seller: e.actor, reason: e.body, at: e.at }))
}

function analyse(p: Props) {
  const answers = sellerAnswers(p.timeline)
  return { pk: p.journey?.pickup ?? null, qc: p.journey?.qc ?? null, answers, refunded: p.status === "APPROVED", closed: p.status === "REJECTED" || p.status === "CANCELLED" }
}

/** Plain list: who did what, and when. */
function History(p: Props) {
  const a = analyse(p)
  type Row = { at: string; who: string; what: string; note?: string | null; tone?: "yes" | "no" }
  const rows: Row[] = [{ at: p.createdAt, who: "Customer", what: "asked to return this order" }]
  for (const s of a.answers) rows.push({ at: s.at, who: s.seller ? `Seller (${s.seller})` : "Seller", what: s.yes ? "said YES — accepted the return" : "said NO — rejected the return", note: s.reason, tone: s.yes ? "yes" : "no" })
  const pk = a.pk
  if (pk?.scheduled_at || pk) rows.push({ at: pk!.events?.[0]?.at ?? pk!.scheduled_at ?? p.createdAt, who: "Pickup", what: `booked the pickup${pk!.courier_name || pk!.provider ? ` with ${pk!.courier_name || pk!.provider}` : ""}${pk!.awb ? ` (tracking ${pk!.awb})` : ""}` })
  if (pk?.picked_up_at) rows.push({ at: pk.picked_up_at, who: "Courier", what: "collected the item from the customer" })
  if (pk?.received_at) rows.push({ at: pk.received_at, who: "Seller", what: "received the item" })
  if (a.qc) rows.push({ at: a.qc.inspected_at, who: "Dealkr team", what: a.qc.revised_price != null && a.qc.revised_price !== a.qc.original_price ? `checked the item and set a new price of ${money(a.qc.revised_price)}` : "checked the item — no price change" })
  if (a.qc?.responded_at && a.qc.price_status === "ACCEPTED") rows.push({ at: a.qc.responded_at, who: "Customer", what: "accepted the new price" })
  if (a.refunded && p.refundedAt) rows.push({ at: p.refundedAt, who: "Dealkr", what: `returned ${money(p.amount)} to the customer` })
  if (a.closed && p.resolvedAt) rows.push({ at: p.resolvedAt, who: p.status === "REJECTED" ? "Dealkr team" : "Customer", what: p.status === "REJECTED" ? "declined the return" : "cancelled the return", note: p.status === "REJECTED" ? p.declineNote : null })
  rows.sort((x, y) => new Date(x.at).getTime() - new Date(y.at).getTime())
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">Who did what, and when</p>
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li key={i} className="rounded-lg border p-2.5 text-sm">
            <p><span className="font-medium">{r.who}</span> <span className={cn(r.tone === "yes" && "font-semibold text-emerald-700", r.tone === "no" && "font-semibold text-red-700")}>{r.what}</span></p>
            <p className="text-xs text-muted-foreground">{dayTime(r.at)}</p>
            {r.note && <p className="mt-1 rounded bg-muted/50 px-2 py-1 text-xs">“{r.note}”</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ReturnHistory(props: Props) {
  return <History {...props} />
}
