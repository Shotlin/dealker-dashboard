"use client"

/**
 * Partial payment settings for an auction — same card, wording and rules as the product form
 * (ListingForm): pay a part now, the rest on delivery.
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

export type PartialType = "PERCENT" | "FLAT"
export interface PartialPaymentValue { on: boolean; type: PartialType; value: string }
export const emptyPartial: PartialPaymentValue = { on: false, type: "PERCENT", value: "" }

/** Returns an error message, or null when the setting is valid (or switched off). */
export function validatePartial(p: PartialPaymentValue, price: number): string | null {
  if (!p.on) return null
  const v = Number(p.value)
  if (!(v > 0)) return "Enter the partial payment amount or percentage"
  if (p.type === "PERCENT" && v > 100) return "Percentage cannot exceed 100"
  if (p.type === "FLAT" && price > 0 && v >= price) return "Flat advance must be less than the price"
  return null
}

/** Request-body fragment shared by create and update. */
export const partialPayload = (p: PartialPaymentValue) => ({
  partialPaymentEnabled: p.on,
  partialType: p.type,
  partialValue: p.on ? Number(p.value || 0) : 0,
})

export function PartialPaymentCard({ value, onChange, price, globallyEnabled }: {
  value: PartialPaymentValue
  onChange: (v: PartialPaymentValue) => void
  /** Starting price — used for the live preview and the flat-amount check. */
  price: number
  /** Global Payments setting; only pass when known. `false` shows the heads-up note. */
  globallyEnabled?: boolean
}) {
  const set = <K extends keyof PartialPaymentValue>(k: K, v: PartialPaymentValue[K]) => onChange({ ...value, [k]: v })
  const v = Number(value.value) || 0
  const now = value.type === "PERCENT" ? Math.min(price, (price * v) / 100) : Math.min(price, v)
  return (
    <Card className="shadow-none">
      <CardHeader><CardTitle className="text-base">Partial payment (pay a part now, rest on delivery)</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border p-3">
          <span className="text-sm font-medium">Allow partial payment on this auction</span>
          <Switch aria-label="Allow partial payment on this auction" checked={value.on} onCheckedChange={(x) => set("on", x)} />
        </div>
        {value.on && globallyEnabled === false && (
          <p role="note" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Customers won’t see this option until partial payment is enabled globally in Settings → Payments.</p>
        )}
        {value.on && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-sm">Advance type</Label>
                <div className="inline-flex rounded-lg border p-0.5">
                  {(["PERCENT", "FLAT"] as const).map((t) => (
                    <button key={t} type="button" onClick={() => set("type", t)}
                      className={`rounded-md px-4 py-1.5 text-sm font-medium ${value.type === t ? "bg-emerald-600 text-white" : "text-muted-foreground"}`}>
                      {t === "PERCENT" ? "% Percentage" : "₹ Flat amount"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="mb-1.5 block text-sm">{value.type === "PERCENT" ? "Percentage of price (%)" : "Flat amount per unit (₹)"}</Label>
                <Input type="number" min={0} aria-label="Partial payment value" value={value.value} onChange={(e) => set("value", e.target.value)} placeholder={value.type === "PERCENT" ? "e.g. 10" : "e.g. 500"} />
              </div>
            </div>
            {price > 0 && v > 0 && (
              <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                Customer pays <b>₹{now.toLocaleString("en-IN")}</b> now · <b>₹{(price - now).toLocaleString("en-IN")}</b> on delivery
                <span className="block text-xs">Based on the starting price; the final amount follows the winning bid.</span>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** Small list/detail badge: "Partial payment: 20% now". */
export function PartialBadge({ enabled, type, value }: { enabled?: boolean | null; type?: PartialType | null; value?: number | string | null }) {
  const v = Number(value)
  if (!enabled || !(v > 0)) return null
  return (
    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
      Partial payment: {type === "FLAT" ? `₹${v.toLocaleString("en-IN")}` : `${v}%`} now
    </span>
  )
}
