"use client"

/**
 * The default commission on product orders: one GLOBAL rule for all channels. Category and vendor
 * rules in the list below override it.
 */

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCommissionRules, useSaveCommissionRule } from "@/hooks/useMoney"
import { ConfirmRateChange, pctText } from "@/components/money/ConfirmRateChange"

export function ProductCommissionDefault() {
  const rules = useCommissionRules({ scope: "GLOBAL", channel: "ALL", search: "", page: 1, limit: 5 })
  const save = useSaveCommissionRule()
  const rule = rules.data?.data?.find((r) => r.is_active)
  const [draft, setDraft] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const value = draft ?? (rule ? String(Number(rule.commission_pct)) : "")
  const pct = Number(value)
  const invalid = value.trim() === "" || !(pct >= 0 && pct <= 100)

  const submit = () =>
    save.mutate(
      rule
        ? { id: rule.id, commissionPct: pct }
        : { scope: "GLOBAL", channel: "ALL", commissionPct: pct, platformChargeFlat: 0, platformChargePct: 0, taxPct: 0 },
      { onSuccess: () => { setDraft(null); setConfirming(false) } },
    )

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div>
        <p className="text-sm font-semibold">Default commission on product orders</p>
        <p className="text-xs text-muted-foreground">
          {rules.isLoading ? "Loading…"
            : rule ? "Applies to every product order (B2C and B2B) unless a category or vendor rule below says otherwise."
            : "Not set. Until you save one, customer orders use each shop's own rate and wholesale orders use the B2B rate."}
        </p>
        <p className="mt-1 text-xs font-medium text-amber-700">
          A saved default replaces every shop&apos;s own rate on customer orders, even if it is lower.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Input aria-label="Default commission percent" className="h-9 w-28" inputMode="decimal" placeholder="%" value={value} onChange={(e) => setDraft(e.target.value)} />
        <span className="text-sm text-muted-foreground">%</span>
        <Button size="sm" disabled={invalid || save.isPending || draft === null} onClick={() => setConfirming(true)}>Save default</Button>
      </div>
      <ConfirmRateChange
        open={confirming}
        title="Change the default commission?"
        rows={[{ label: "Default commission", before: rule ? pctText(rule.commission_pct) : "Not set", after: pctText(pct) }]}
        pending={save.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={submit}
      />
      <p className="text-xs text-muted-foreground">
        Taken from the first online payment, so only the rest reaches the vendor wallet. What that payment cannot cover
        (cash the vendor collects) shows as a vendor due under “Sell, repair &amp; auction fees”.
      </p>
    </div>
  )
}
