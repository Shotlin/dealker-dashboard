"use client"

import { useState } from "react"
import Link from "next/link"
import { Calculator, Truck } from "lucide-react"
import { formatMoney } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useDeliveryPricing, useDeliveryRate, useSaveDeliveryPricing } from "@/hooks/useDeliveryPricing"
import { useCourierRules } from "@/hooks/useRepairCourier"
import { useRepairSettings, useSaveRepairSettings } from "@/hooks/useRepairs"
import { usePermissions } from "@/hooks/usePermissions"
import type { CourierLeg, DeliveryFlow, DeliveryPricing } from "@/services/courier.service"

const FLOW: Record<DeliveryFlow, string> = { RETAIL: "Retail orders", WHOLESALE: "Wholesale orders in the customer app" }
const ROW = "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"

function FlowRow({ p, canEdit, canSwitchOn }: { p: DeliveryPricing; canEdit: boolean; canSwitchOn: boolean }) {
  const save = useSaveDeliveryPricing()
  const [backup, setBackup] = useState(String(p.backupPrice))
  const live = p.mode === "COURIER"
  const price = Number(backup)
  const changed = price !== p.backupPrice
  const valid = price > 0 && price <= 5000
  return (
    <div className={ROW}>
      <div className="min-w-0 flex-1 basis-56">
        <Label htmlFor={`live-${p.flow}`} className="text-sm font-semibold">{FLOW[p.flow]}</Label>
        <p className="text-sm text-muted-foreground">{live ? "Customer pays the live Delhivery price." : "Customer pays your own price."}</p>
      </div>
      {live && (
        <div className="flex items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor={`backup-${p.flow}`} className="text-xs text-muted-foreground">Backup price (₹)</Label>
            <Input id={`backup-${p.flow}`} type="number" min={1} max={5000} step="0.01" className="h-9 w-28" disabled={!canEdit} value={backup} onChange={(e) => setBackup(e.target.value)} />
          </div>
          {changed && <Button size="sm" className="h-9" disabled={!valid || save.isPending} onClick={() => save.mutate({ ...p, backupPrice: price })}>Save</Button>}
        </div>
      )}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Delhivery price</span>
        <Switch id={`live-${p.flow}`} checked={live} disabled={!canEdit || save.isPending || (!live && !canSwitchOn)} onCheckedChange={(on) => save.mutate({ ...p, mode: on ? "COURIER" : "OWN" })} />
      </div>
    </div>
  )
}

function RepairRow({ canEdit }: { canEdit: boolean }) {
  const settings = useRepairSettings()
  const save = useSaveRepairSettings()
  const rules = useCourierRules()
  if (!settings.data) return null
  const on = settings.data.courierChargesEnabled === true
  const active = rules.data?.filter((r) => r.isActive).length
  return (
    <div className={ROW}>
      <div className="min-w-0 flex-1 basis-56">
        <Label htmlFor="live-repair" className="text-sm font-semibold">Repair pickup and delivery</Label>
        <p className="text-sm text-muted-foreground">
          {active === 0 ? "No rule yet, so nobody is charged. Add a rule to choose who pays and which price." : on ? "On. Your rules decide who pays and which price." : "Off. Dealkr pays the courier."}
        </p>
      </div>
      <Button variant="outline" size="sm" asChild><Link href="/repairs/courier-charges?tab=rules">{active === 0 ? "Add rule" : "Who pays"}</Link></Button>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Charge</span>
        <Switch id="live-repair" checked={on} disabled={!canEdit || save.isPending || (!on && !active)} onCheckedChange={(v) => save.mutate({ courierChargesEnabled: v })} />
      </div>
    </div>
  )
}

function RateCalculator() {
  const rate = useDeliveryRate()
  const [f, setF] = useState({ shopPin: "", customerPin: "", weight: "500", cod: "" })
  const [trip, setTrip] = useState<CourierLeg>("FORWARD")
  const set = (k: keyof typeof f, v: string) => { rate.reset(); setF({ ...f, [k]: v }) }
  const pin = (v: string) => v.replace(/\D/g, "").slice(0, 6)
  const ok = f.shopPin.length === 6 && f.customerPin.length === 6 && Number(f.weight) > 0
  return (
    <form className="space-y-3 rounded-xl bg-muted/40 p-4" onSubmit={(e) => { e.preventDefault(); if (ok) rate.mutate({ shopPin: f.shopPin, customerPin: f.customerPin, weightGrams: Number(f.weight), trip, cod: trip === "FORWARD" ? Number(f.cod) || 0 : 0 }) }}>
      <p className="flex items-center gap-2 text-sm font-semibold"><Calculator className="h-4 w-4 text-primary" aria-hidden /> Check a Delhivery price</p>
      <div className="grid grid-cols-2 items-end gap-3 xl:grid-cols-5">
        <div className="space-y-1.5"><Label htmlFor="rate-shop">Shop pincode</Label><Input id="rate-shop" inputMode="numeric" placeholder="110085" value={f.shopPin} onChange={(e) => set("shopPin", pin(e.target.value))} /></div>
        <div className="space-y-1.5"><Label htmlFor="rate-customer">Customer pincode</Label><Input id="rate-customer" inputMode="numeric" placeholder="700001" value={f.customerPin} onChange={(e) => set("customerPin", pin(e.target.value))} /></div>
        <div className="space-y-1.5"><Label htmlFor="rate-weight">Weight (g)</Label><Input id="rate-weight" type="number" min={1} max={30000} value={f.weight} onChange={(e) => set("weight", e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="rate-trip">Trip</Label>
          <Select value={trip} onValueChange={(v) => { rate.reset(); setTrip(v as CourierLeg) }}><SelectTrigger id="rate-trip"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="FORWARD">Shop to customer</SelectItem><SelectItem value="REVERSE">Customer to shop</SelectItem></SelectContent></Select></div>
        <div className="space-y-1.5"><Label htmlFor="rate-cod">Cash to collect (₹)</Label><Input id="rate-cod" type="number" min={0} placeholder="0" disabled={trip === "REVERSE"} value={f.cod} onChange={(e) => set("cod", e.target.value)} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={!ok || rate.isPending}>{rate.isPending ? "Checking…" : "Check price"}</Button>
        <p className="text-sm" aria-live="polite">
          {rate.data?.price ? <><b className="text-lg tabular-nums">{formatMoney(rate.data.price)}</b> <span className="text-muted-foreground">incl. GST</span></> : rate.data ? <span className="text-destructive">{rate.data.reason}</span> : null}
        </p>
      </div>
    </form>
  )
}

/** One place to choose, for each kind of order, between Dealkr's own delivery price and Delhivery's live price. */
export function DeliveryPricingCard({ feeOn }: { feeOn: boolean }) {
  const { can } = usePermissions()
  const q = useDeliveryPricing()
  const ready = q.data?.delhivery.available === true
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Truck className="h-5 w-5 text-primary" aria-hidden />
          <div>
            <CardTitle className="text-lg">Delivery price</CardTitle>
            <CardDescription>Switch on to charge the real Delhivery price. Switch off to charge your own price. Changes save at once.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {q.isLoading && <Skeleton className="h-40 w-full" />}
        {q.isError && <p role="alert" className="text-sm text-destructive">Delivery prices could not be loaded. <button type="button" className="underline" onClick={() => q.refetch()}>Try again</button></p>}
        {q.data && (
          <>
            {!ready && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Delhivery is not connected. <Link href="/shipping" className="underline">Connect it</Link> to use live prices.</p>}
            {ready && q.data.delhivery.testMode && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Delhivery is in test mode, so these are not real prices.</p>}
            {!feeOn && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">The delivery fee is switched off below, so delivery is free for every order.</p>}
            {[...q.data.flows].sort((a, b) => a.flow.localeCompare(b.flow)).map((p) => <FlowRow key={`${p.flow}-${p.backupPrice}`} p={p} canEdit={can("shipping_providers.manage")} canSwitchOn={ready} />)}
            {can("repairs.view") && <RepairRow canEdit={can("repairs.settings")} />}
            <div className={ROW}>
              <div><p className="text-sm font-semibold">Vendor B2B orders, demand deals, auctions, sell phone and returns</p><p className="text-sm text-muted-foreground">Dealkr pays the courier. Each order shows its Delhivery cost.</p></div>
            </div>
            <p className="text-xs text-muted-foreground">The backup price is used only when Delhivery gives no price. Live prices are rounded up to a full rupee and are for prepaid parcels: Delhivery’s extra fee on cash orders is paid by Dealkr.</p>
            {ready && <RateCalculator />}
          </>
        )}
      </CardContent>
    </Card>
  )
}
