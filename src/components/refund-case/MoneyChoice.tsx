"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import type { RefundTo } from "@/types/refund-request.types"
import type { RefundCase } from "@/types/refund-case.types"
import { inr } from "./meta"

export interface Money { to: RefundTo; upi: string }

const UPI = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/

/** The ways this customer can get the money, in plain words. */
export function moneyWays({ online, other }: { online: number; other: number }): { v: RefundTo; t: string; d: string }[] {
  const way: { v: RefundTo; t: string; d: string }[] = []
  if (online > 0) way.push({ v: "original", t: "Back the way they paid", d: `${inr(online)} to their card, UPI or bank by Razorpay (5 to 7 days)${other > 0 ? `, and ${inr(other)} paid in cash or wallet to their Dealkr wallet` : ""}.` })
  if (other > 0) way.push({ v: "upi", t: "To their UPI ID", d: `${online > 0 ? `${inr(online)} by Razorpay, and you` : "You"} pay ${inr(other)} by UPI yourself, then save the reference number here.` })
  way.push({ v: "wallet", t: "Dealkr wallet", d: `${inr(online + other)} at once. They can use it for their next order.` })
  return way
}

export function firstMoney(c: RefundCase): Money {
  const ways = moneyWays(c.flow.money)
  const want = c.request.preferred_destination
  return { to: ways.some((w) => w.v === want) ? want : ways[0].v, upi: c.request.upi_id ?? "" }
}

export const moneyReady = (m: Money) => m.to !== "upi" || UPI.test(m.upi.trim())
export const moneyBody = (m: Money) => ({ refundTo: m.to, ...(m.to === "upi" ? { upiId: m.upi.trim() } : {}) })

export function MoneyChoice({ c, value, onChange }: { c: RefundCase; value: Money; onChange: (m: Money) => void }) {
  return (
    <div className="space-y-2">
      <Label>How does the customer get {inr(c.flow.money.amount)}?</Label>
      <RadioGroup value={value.to} onValueChange={(v) => onChange({ ...value, to: v as RefundTo })} className="gap-2">
        {moneyWays(c.flow.money).map((o) => (
          <label key={o.v} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3", value.to === o.v && "border-primary bg-primary/5")}>
            <RadioGroupItem value={o.v} className="mt-0.5" />
            <span><span className="block text-sm font-medium">{o.t}</span><span className="block text-xs text-muted-foreground">{o.d}</span></span>
          </label>
        ))}
      </RadioGroup>
      {value.to === "upi" && (
        <Input value={value.upi} onChange={(e) => onChange({ ...value, upi: e.target.value })} placeholder="Customer’s UPI ID, e.g. name@bank" aria-label="Customer’s UPI ID" />
      )}
    </div>
  )
}
