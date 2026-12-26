"use client"

import { useState } from "react"
import { Ban, Check, IndianRupee, PackageCheck, RefreshCw, Truck } from "lucide-react"
import { PickupBlock, QcBlock } from "@/components/order-page/ReturnJourneyPanel"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useReturnActions } from "@/hooks/useRefundRequests"
import { useReturnJourney, useReturnJourneyActions } from "@/hooks/useReturnJourney"
import { cn } from "@/lib/utils"
import type { RefundCase } from "@/types/refund-case.types"
import { MoneyChoice, firstMoney, moneyBody, moneyReady } from "./MoneyChoice"
import { fmtDateTime, inr } from "./meta"

type Ask = "approve" | "refund" | "noReturn" | "reject" | "received" | "pickup" | "lower"
const PART = { GATEWAY: "Original payment (Razorpay)", WALLET: "Dealkr wallet", UPI: "UPI, paid by you" }

/** One box: what happens now, and the one button that moves the return on. */
export function NextStep({ c }: { c: RefundCase }) {
  const { flow: f, request: r } = c
  const act = useReturnActions(r.id)
  const journey = useReturnJourney(r.id)
  const move = useReturnJourneyActions(r.id)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [money, setMoney] = useState(() => firstMoney(c))
  const [text, setText] = useState("")
  const [utr, setUtr] = useState("")
  const [upiAsk, setUpiAsk] = useState(false)
  const open = (a: Ask) => { setMoney(firstMoney(c)); setText(""); setAsk(a) }
  const close = () => setAsk(null)
  const busy = act.approve.isPending || act.refund.isPending || act.reject.isPending || move.setStatus.isPending

  const back = f.pickup?.status === "RECEIVED"
  const upi = f.parts.find((p) => p.kind === "UPI" && p.status !== "DONE")
  const failed = f.parts.find((p) => p.kind !== "UPI" && p.status !== "DONE" && p.last_error)

  let title = ""
  let body = ""
  let tone = "border-primary/30 bg-primary/5"
  let main: React.ReactNode = null
  const more: React.ReactNode[] = []
  const link = (label: string, onClick: () => void, icon?: React.ReactNode) => <Button key={label} variant="outline" onClick={onClick}>{icon}{label}</Button>
  const reject = link("Reject", () => open("reject"), <Ban className="mr-1.5 h-4 w-4" />)
  const noReturn = link("Refund without return", () => open("noReturn"))
  const lower = link("Refund less", () => open("lower"))
  const approve = <Button onClick={() => open("approve")}><Check className="mr-1.5 h-4 w-4" />{back ? `Approve and refund ${inr(f.money.amount)}` : "Approve return"}</Button>

  switch (f.step) {
    case "TALK":
      title = "Talk to both sides, then decide"
      body = "Approving does not send money. The seller first collects the item. The refund is sent when the item is back."
      main = approve
      more.push(reject, noReturn)
      break
    case "APPROVED":
      title = f.team_approved ? "Waiting for the seller to arrange the pickup" : "The seller agreed. Now you approve"
      body = f.team_approved ? "The seller has a notification in the app. You can also arrange it for them." : "The seller said yes to this return. The refund needs your approval too."
      if (f.team_approved) main = <Button onClick={() => open("pickup")}><Truck className="mr-1.5 h-4 w-4" />Arrange pickup for them</Button>
      else { main = approve; more.push(link("Arrange pickup", () => open("pickup"), <Truck className="mr-1.5 h-4 w-4" />)) }
      more.push(reject, noReturn)
      break
    case "PICKUP":
      title = "The item is on its way back"
      body = f.team_approved ? "When the seller confirms the item, the refund is sent by itself." : "Approve the return now, so the refund can be sent when the item is back."
      main = f.team_approved ? <Button onClick={() => open("received")}><PackageCheck className="mr-1.5 h-4 w-4" />Item is received</Button> : approve
      more.push(link("Pickup details", () => open("pickup"), <Truck className="mr-1.5 h-4 w-4" />), reject)
      break
    case "RECEIVED":
      title = f.team_approved ? "The item is back" : "The item is back. Approve the refund"
      body = f.waiting ? f.waiting : f.auto_refund_at ? `The seller is checking it. Without a complaint the refund is sent by itself on ${fmtDateTime(f.auto_refund_at)}.` : "The seller has the item. The money goes out when you approve."
      main = f.team_approved ? <Button onClick={() => open("refund")}><IndianRupee className="mr-1.5 h-4 w-4" />Send refund now</Button> : approve
      more.push(reject)
      break
    case "PROBLEM":
      title = "The seller says something is wrong with the item"
      body = `“${f.problem}”`
      tone = "border-red-300 bg-red-50"
      main = <Button onClick={() => open("refund")}><IndianRupee className="mr-1.5 h-4 w-4" />Refund anyway</Button>
      more.push(reject, lower)
      break
    case "REFUNDING":
      title = upi ? `Pay ${inr(upi.amount)} by UPI to ${r.upi_id}` : failed ? "The refund could not be sent yet" : "The refund is being sent"
      body = upi ? "Pay it from your bank or UPI app, then save the reference number (UTR)." : failed ? `${failed.last_error}. The system tries again by itself.` : "This takes a moment."
      tone = failed || upi ? "border-amber-300 bg-amber-50" : tone
      main = upi ? (
        <span className="flex gap-2">
          <Input className="w-48 bg-white" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="UTR number" aria-label="UTR number" />
          <Button disabled={!/^[A-Za-z0-9-]{6,40}$/.test(utr.trim()) || act.upiPaid.isPending} onClick={() => setUpiAsk(true)}>I have paid</Button>
        </span>
      ) : <Button variant="outline" disabled={act.retry.isPending} onClick={() => act.retry.mutate()}><RefreshCw className="mr-1.5 h-4 w-4" />Try again now</Button>
      if (upi && failed) more.push(<Button key="retry" variant="outline" disabled={act.retry.isPending} onClick={() => act.retry.mutate()}>Send the other part again</Button>)
      break
    case "REFUNDED":
      title = `Finished. The customer got ${inr(r.amount)}`
      body = "The seller’s commission on this item is cancelled."
      tone = "border-emerald-300 bg-emerald-50"
      break
    case "REJECTED":
      title = "This return was rejected"
      body = r.admin_note ? `Message to the customer: “${r.admin_note}”` : "No money was sent."
      tone = "border-slate-200 bg-slate-50"
      break
    default:
      title = "The customer cancelled this return"
      body = "Nothing to do."
      tone = "border-slate-200 bg-slate-50"
  }

  // A lower price was sent to the customer: nothing can be refunded before they answer.
  const asked = f.money.asked
  if (asked && ["APPROVED", "PICKUP", "RECEIVED", "PROBLEM"].includes(f.step)) {
    title = asked.status === "PROPOSED" ? `Waiting for the customer to accept ${inr(asked.price)}` : "The customer has a question about the new price"
    body = asked.status === "PROPOSED" ? "The refund can be sent after they accept it in the app." : "Answer in the customer chat below. They can then accept it in the app."
    tone = "border-amber-300 bg-amber-50"
    main = null
    more.splice(0, more.length, reject, link("Change the price", () => open("lower")))
  }

  const asks: Record<Exclude<Ask, "pickup" | "lower">, { title: string; text: string; ok: string; ready: boolean; run: () => void; red?: boolean }> = {
    approve: {
      title: back ? "Approve and send the refund" : "Approve this return",
      text: back ? "The item is already back, so the money goes out now." : "No money is sent now. The seller is told to collect the item. The refund starts when it is back.",
      ok: back ? "Approve and refund" : "Approve return", ready: moneyReady(money),
      run: () => act.approve.mutate({ ...moneyBody(money), ...(text.trim() ? { note: text.trim() } : {}) }, { onSuccess: close }),
    },
    refund: {
      title: "Send the refund now", text: "The money goes to the customer and the seller does not earn from this item. This cannot be undone.",
      ok: `Send ${inr(f.money.amount)}`, ready: moneyReady(money), run: () => act.refund.mutate(moneyBody(money), { onSuccess: close }),
    },
    noReturn: {
      title: "Refund without getting the item back", text: "The customer keeps the item, and the seller does not earn from it. This cannot be undone.",
      ok: `Send ${inr(f.money.amount)}`, ready: moneyReady(money) && text.trim().length >= 5, red: true,
      run: () => act.refund.mutate({ ...moneyBody(money), withoutReturn: text.trim() }, { onSuccess: close }),
    },
    reject: {
      title: "Reject this return", text: back ? "No money is sent. Agree with the seller how the item goes back to the customer." : "No money is sent and the case is closed.",
      ok: "Reject return", ready: text.trim().length >= 3, red: true, run: () => act.reject.mutate({ adminNote: text.trim() }, { onSuccess: close }),
    },
    received: {
      title: "Does the seller have the item?", text: "Say yes only when you are sure. The refund is sent right away.",
      ok: "Yes, it is received", ready: true, run: () => move.setStatus.mutate({ status: "RECEIVED" }, { onSuccess: close }),
    },
  }
  const a = ask && ask !== "pickup" && ask !== "lower" ? asks[ask] : null

  return (
    <section className={cn("rounded-xl border-2 p-5", tone)} data-testid="next-step">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 basis-80">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
          {f.step === "PICKUP" && f.pickup && (
            <p className="mt-1 text-sm">{[f.pickup.courier, f.pickup.awb].filter(Boolean).join(" · ")}{f.pickup.tracking_url && <a className="ml-2 text-primary underline" href={f.pickup.tracking_url} target="_blank" rel="noreferrer">Track</a>}</p>
          )}
          {f.waiting && f.step !== "RECEIVED" && !asked && <p className="mt-1 text-sm font-medium text-red-700">{f.waiting}</p>}
          {f.no_return_reason && <p className="mt-1 text-sm">Refunded without the item coming back: {f.no_return_reason}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">{more}{main}</div>
      </div>
      {f.parts.length > 0 && (
        <ul className="mt-3 space-y-1 border-t pt-3 text-sm">
          {f.parts.map((p) => (
            <li key={p.kind} className="flex flex-wrap justify-between gap-2">
              <span>{PART[p.kind]}{p.reference ? <span className="ml-2 text-xs text-muted-foreground">{p.reference}</span> : null}{p.status !== "DONE" && p.kind !== "UPI" && p.last_error ? <span className="ml-2 text-xs text-red-700">{p.last_error}</span> : null}</span>
              <span className="tabular-nums"><b>{inr(p.amount)}</b> · {p.status === "DONE" ? "sent" : p.kind === "UPI" ? "waiting for you" : p.last_error ? "not sent yet" : "sending"}</span>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={a !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {a && (
            <>
              <DialogHeader><DialogTitle>{a.title}</DialogTitle><DialogDescription>{a.text}</DialogDescription></DialogHeader>
              <div className="space-y-4">
                {(ask === "approve" || ask === "refund" || ask === "noReturn") && <MoneyChoice c={c} value={money} onChange={setMoney} />}
                {(ask === "reject" || ask === "noReturn") && (
                  <div className="space-y-1.5">
                    <Label htmlFor="step-text">{ask === "reject" ? "Message to the customer" : "Why without a return?"}</Label>
                    <Textarea id="step-text" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={ask === "reject" ? "Tell the customer why" : "For example: the item never arrived"} />
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={close}>Go back</Button>
                <Button variant={a.red ? "destructive" : "default"} disabled={!a.ready || busy} onClick={a.run}>{a.ok}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={upiAsk} onOpenChange={setUpiAsk}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>You paid {inr(upi?.amount)} by UPI?</DialogTitle><DialogDescription>To {r.upi_id}, reference {utr.trim()}. The customer is told that the refund is sent.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpiAsk(false)}>Go back</Button>
            <Button disabled={act.upiPaid.isPending} onClick={() => act.upiPaid.mutate(utr.trim(), { onSettled: () => setUpiAsk(false), onSuccess: () => setUtr("") })}>Yes, it is paid</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={ask === "lower"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Refund less than {inr(r.claimed_amount)}</DialogTitle><DialogDescription>Say what is wrong and enter the lower price. The customer must accept it in the app first.</DialogDescription></DialogHeader>
          {journey.data && <QcBlock refundId={r.id} journey={journey.data} open originalPrice={r.claimed_amount} />}
        </DialogContent>
      </Dialog>

      <Dialog open={ask === "pickup"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Pickup from the customer</DialogTitle><DialogDescription>The item goes back to the seller.</DialogDescription></DialogHeader>
          {journey.data && <PickupBlock refundId={r.id} journey={journey.data} open />}
        </DialogContent>
      </Dialog>
    </section>
  )
}
