"use client"

import { useEffect, useState } from "react"
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { cn, formatMoney } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { QueryErrorBlock } from "@/components/shared/query-error-block"
import { useRepairSettings, useSaveRepairSettings } from "@/hooks/useRepairs"
import { useCourierRules, useDeleteCourierRule, useOrderCourierRules, useSaveCourierRule } from "@/hooks/useRepairCourier"
import { PAYER_LABEL, type CourierPayer, type CourierPrice, type CourierRule, type CourierRuleLeg } from "@/services/repair-courier.service"

const CHANNEL = { ALL: "All repairs", B2C: "Consumer repairs", B2B: "Business (bulk) repairs" } as const
type LegForm = { payer: CourierPayer; price: CourierPrice; amount: string }
type Form = { name: string; channel: CourierRule["channel"]; minTotal: string; maxTotal: string; pickup: LegForm; delivery: LegForm }
const LEG: LegForm = { payer: "CUSTOMER", price: "LIVE", amount: "100" }
const BLANK: Form = { name: "", channel: "ALL", minTotal: "", maxTotal: "", pickup: LEG, delivery: LEG }
const legForm = (l: CourierRuleLeg): LegForm => ({ payer: l.payer, price: l.price, amount: l.amount ? String(l.amount) : "" })

/** "Customer pays ₹100" / "Repair shop pays the Delhivery price" / "Dealkr pays" */
export const legText = (l: CourierRuleLeg) => l.payer === "COMPANY" ? "Dealkr pays" : `${PAYER_LABEL[l.payer]} pays ${l.price === "FIXED" ? formatMoney(l.amount) : "the Delhivery price"}`
export function appliesText(r: Pick<CourierRule, "channel" | "minTotal" | "maxTotal">) {
  const { minTotal: a, maxTotal: b } = r
  const range = a != null && b != null ? `, ${formatMoney(a)} to ${formatMoney(b)}` : a != null ? `, ${formatMoney(a)} or more` : b != null ? `, up to ${formatMoney(b)}` : ""
  return CHANNEL[r.channel] + range
}

function LegFields({ id, title, hint, leg, onChange }: { id: string; title: string; hint: string; leg: LegForm; onChange: (l: LegForm) => void }) {
  const free = leg.payer === "COMPANY"
  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-payer`}>Who pays</Label>
        <Select value={leg.payer} onValueChange={(v) => onChange({ ...leg, payer: v as CourierPayer })}>
          <SelectTrigger id={`${id}-payer`}><SelectValue /></SelectTrigger>
          <SelectContent>{(["CUSTOMER", "VENDOR", "COMPANY"] as const).map((p) => <SelectItem key={p} value={p}>{PAYER_LABEL[p]}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {!free && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-price`}>Price</Label>
            <Select value={leg.price} onValueChange={(v) => onChange({ ...leg, price: v as CourierPrice })}>
              <SelectTrigger id={`${id}-price`}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="LIVE">Delhivery price</SelectItem><SelectItem value="FIXED">Fixed price</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-amount`}>{leg.price === "FIXED" ? "Fixed price (₹)" : "Backup price (₹)"}</Label>
            <Input id={`${id}-amount`} type="number" min={1} step="0.01" value={leg.amount} onChange={(e) => onChange({ ...leg, amount: e.target.value })} />
            {leg.price === "LIVE" && <p className="text-xs text-muted-foreground">Used only when Delhivery does not give a price.</p>}
          </div>
        </>
      )}
    </fieldset>
  )
}

function RuleDialog({ rule, open, onClose }: { rule: CourierRule | null; open: boolean; onClose: () => void }) {
  const save = useSaveCourierRule()
  const [f, setF] = useState<Form>(BLANK)
  useEffect(() => {
    if (open) setF(rule ? { name: rule.name, channel: rule.channel, minTotal: rule.minTotal == null ? "" : String(rule.minTotal), maxTotal: rule.maxTotal == null ? "" : String(rule.maxTotal), pickup: legForm(rule.pickup), delivery: legForm(rule.delivery) } : BLANK)
  }, [open, rule])
  const leg = (l: LegForm): CourierRuleLeg => ({ payer: l.payer, price: l.price, amount: l.payer === "COMPANY" ? 0 : Number(l.amount) })
  const submit = () => {
    if (f.name.trim().length < 2) return toast.error("Give the rule a name")
    for (const [name, l] of [["Pickup", f.pickup], ["Delivery", f.delivery]] as const) {
      if (l.payer !== "COMPANY" && !(Number(l.amount) > 0)) return toast.error(`${name}: enter a price above zero`)
    }
    save.mutate({ id: rule?.id ?? null, body: { name: f.name.trim(), channel: f.channel, minTotal: f.minTotal === "" ? null : Number(f.minTotal), maxTotal: f.maxTotal === "" ? null : Number(f.maxTotal), pickup: leg(f.pickup), delivery: leg(f.delivery) } }, { onSuccess: onClose })
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{rule ? "Edit rule" : "New rule"}</DialogTitle><DialogDescription>Applies to repairs booked after you save. Repairs already booked keep their price.</DialogDescription></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="rule-name">Rule name</Label><Input id="rule-name" maxLength={80} value={f.name} placeholder="Customer pays pickup" onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="rule-for">For</Label>
            <Select value={f.channel} onValueChange={(v) => setF({ ...f, channel: v as Form["channel"] })}><SelectTrigger id="rule-for"><SelectValue /></SelectTrigger>
              <SelectContent>{(Object.keys(CHANNEL) as Form["channel"][]).map((k) => <SelectItem key={k} value={k}>{CHANNEL[k]}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="rule-min">Repair price from (₹)</Label><Input id="rule-min" type="number" min={0} value={f.minTotal} placeholder="Any" onChange={(e) => setF({ ...f, minTotal: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="rule-max">Repair price up to (₹)</Label><Input id="rule-max" type="number" min={0} value={f.maxTotal} placeholder="Any" onChange={(e) => setF({ ...f, maxTotal: e.target.value })} /></div>
          <LegFields id="pickup" title="Pickup" hint="Customer to repair shop" leg={f.pickup} onChange={(pickup) => setF({ ...f, pickup })} />
          <LegFields id="delivery" title="Delivery" hint="Repair shop back to customer" leg={f.delivery} onChange={(delivery) => setF({ ...f, delivery })} />
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={save.isPending} onClick={submit}>{save.isPending ? "Saving…" : "Save rule"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CourierRules({ canEdit }: { canEdit: boolean }) {
  const settings = useRepairSettings()
  const saveSettings = useSaveRepairSettings()
  const q = useCourierRules()
  const save = useSaveCourierRule()
  const del = useDeleteCourierRule()
  const order = useOrderCourierRules()
  const [edit, setEdit] = useState<CourierRule | null>(null)
  const [open, setOpen] = useState(false)
  if (q.isError) return <QueryErrorBlock error={q.error} onRetry={() => q.refetch()} />
  if (q.isLoading || settings.isLoading) return <Skeleton className="h-64 w-full" />
  const rules = q.data ?? []
  const on = settings.data?.courierChargesEnabled === true
  const move = (i: number, by: number) => {
    const ids = rules.map((r) => r.id)
    ;[ids[i], ids[i + by]] = [ids[i + by], ids[i]]
    order.mutate(ids)
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        <div className="min-w-0 max-w-2xl">
          <Label htmlFor="courier-on" className="text-sm font-semibold">Charge for pickup & delivery</Label>
          <p className="text-sm text-muted-foreground">{on ? "On. New bookings use the first rule below that fits." : "Off. Dealkr pays every courier and nobody is charged."}</p>
        </div>
        <Switch id="courier-on" checked={on} disabled={!canEdit || saveSettings.isPending} onCheckedChange={(v) => saveSettings.mutate({ courierChargesEnabled: v })} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Rules are checked from top to bottom. The first one that fits is used.</p>
        {canEdit && <Button onClick={() => { setEdit(null); setOpen(true) }}><Plus /> Add rule</Button>}
      </div>

      <ol className="space-y-2">
        {rules.map((r, i) => (
          <li key={r.id} className={cn("rounded-xl border bg-card p-4", !r.isActive && "bg-muted/40")}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate font-medium">{r.name}{!r.isActive && <span className="ml-2 text-xs font-normal text-muted-foreground">Off</span>}</p>
                <p className="text-xs text-muted-foreground">{appliesText(r)}</p>
              </div>
              {canEdit && (
                <div className="flex items-center gap-1">
                  <Switch aria-label={`Use rule ${r.name}`} className="mr-2" checked={r.isActive} disabled={save.isPending} onCheckedChange={(v) => save.mutate({ id: r.id, body: { isActive: v } })} />
                  <Button variant="ghost" size="icon" aria-label={`Move ${r.name} up`} disabled={i === 0 || order.isPending} onClick={() => move(i, -1)}><ArrowUp /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Move ${r.name} down`} disabled={i === rules.length - 1 || order.isPending} onClick={() => move(i, 1)}><ArrowDown /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Edit ${r.name}`} onClick={() => { setEdit(r); setOpen(true) }}><Pencil /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${r.name}`} className="text-destructive" disabled={del.isPending} onClick={() => { if (window.confirm(`Delete the rule “${r.name}”? Repairs already booked keep their price.`)) del.mutate(r.id) }}><Trash2 /></Button>
                </div>
              )}
            </div>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {([["Pickup", r.pickup], ["Delivery", r.delivery]] as const).map(([l, x]) => (
                <div key={l} className="flex flex-wrap justify-between gap-x-3 rounded-lg bg-muted/50 px-3 py-2"><dt className="text-muted-foreground">{l}</dt><dd className="font-medium">{legText(x)}</dd></div>
              ))}
            </dl>
          </li>
        ))}
        <li className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">When no rule fits, Dealkr pays both the pickup and the delivery.</li>
      </ol>
      <p className="text-xs text-muted-foreground">The customer sees the charge before booking and it never goes up later. A repair shop that sends its own courier pays that courier directly and is not charged here.</p>
      <RuleDialog rule={edit} open={open} onClose={() => setOpen(false)} />
    </section>
  )
}
