"use client"

/** Lead fee + commission per vendor deal type, and what each vendor has paid or owes. */

import { ConfirmRateChange } from "@/components/money/ConfirmRateChange"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Plus, Trash2 } from "lucide-react"
import { DataList } from "@/components/shared/data-list"
import { QueryErrorBlock } from "@/components/shared/query-error-block"
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDebounce } from "@/hooks/useDebounce"
import { dealFeesApi } from "@/services/deal-fees.service"
import type { DealCharge, DealFeeSetting } from "@/services/deal-fees.service"

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n)

const message = (e: unknown, fallback: string) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback

const HELP: Record<string, string> = {
  SELL: "Charged to the vendor whose offer the customer accepted. Customer details stay hidden until the lead fee is paid.",
  REPAIR: "Charged to the repair shop the customer chose. Customer details stay hidden until the lead fee is paid.",
  BULK_REPAIR: "Worked out per device and added up. Devices that are not repaired carry no commission.",
  AUCTION: "No lead fee. When on, this commission replaces the order commission rules for auction sales.",
  DEMAND: "Vendor to vendor: charged to the seller whose offer the buying vendor accepted. Both contacts stay hidden until the lead fee is paid.",
}

interface LeadRow { upTo: string; fee: string }
interface CommRow { upTo: string; type: "PERCENT" | "FLAT"; value: string }

const toLead = (s: DealFeeSetting): LeadRow[] => s.leadSlabs.map((x) => ({ upTo: x.upTo == null ? "" : String(x.upTo), fee: String(x.fee) }))
const toComm = (s: DealFeeSetting): CommRow[] => s.commissionSlabs.map((x) => ({ upTo: x.upTo == null ? "" : String(x.upTo), type: x.type, value: String(x.value) }))

function SectionCard({ setting }: { setting: DealFeeSetting }) {
  const qc = useQueryClient()
  const auction = setting.section === "AUCTION"
  const [lead, setLead] = useState<LeadRow[]>(() => toLead(setting))
  const [comm, setComm] = useState<CommRow[]>(() => toComm(setting))
  const [grace, setGrace] = useState(String(setting.graceDays))
  const [cap, setCap] = useState(setting.leadCap == null ? "" : String(setting.leadCap))

  const save = useMutation({
    mutationFn: (body: Partial<DealFeeSetting>) => dealFeesApi.save(setting.section, body),
    onSuccess: (next) => {
      toast.success(`${next.label} saved`)
      qc.invalidateQueries({ queryKey: ["deal-fees"] })
    },
    onError: (e) => toast.error(message(e, "Could not save")),
  })

  const [confirming, setConfirming] = useState(false)
  const upToText = (u: string) => (u.trim() === "" ? "any price" : `≤ ₹${u}`)
  const leadText = (rows: LeadRow[]) => rows.map((r) => `${upToText(r.upTo)}: ₹${r.fee}`).join(", ") || "none"
  const commText = (rows: CommRow[]) => rows.map((r) => `${upToText(r.upTo)}: ${r.type === "FLAT" ? `₹${r.value}` : `${r.value}%`}`).join(", ") || "none"
  const before = {
    lead: leadText(toLead(setting)), comm: commText(toComm(setting)),
    grace: `${setting.graceDays} days`, cap: setting.leadCap == null ? "no limit" : `₹${setting.leadCap}`,
  }
  const after = {
    lead: leadText(lead), comm: commText(comm),
    grace: `${grace} days`, cap: cap.trim() === "" ? "no limit" : `₹${cap}`,
  }
  const saveRates = () => {
    const upTo = (v: string) => (v.trim() === "" ? null : Number(v))
    save.mutate({
      ...(auction ? {} : { leadSlabs: lead.map((r) => ({ upTo: upTo(r.upTo), fee: Number(r.fee) })), graceDays: Number(grace) }),
      ...(setting.section === "BULK_REPAIR" ? { leadCap: cap.trim() === "" ? null : Number(cap) } : {}),
      commissionSlabs: comm.map((r) => ({ upTo: upTo(r.upTo), type: r.type, value: Number(r.value) })),
    }, { onSuccess: () => setConfirming(false) })
  }

  const toggle = (enabled: boolean) => {
    if (enabled && !auction && !window.confirm(`Turn on ${setting.label}? Vendors must have the new app, or they cannot pay and their new deals stay locked.`)) return
    save.mutate({ enabled })
  }

  return (
    <section className="rounded-lg border p-4 space-y-4" data-testid={`deal-fee-${setting.section}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{setting.label}</h3>
          <p className="text-xs text-muted-foreground">{HELP[setting.section]}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={setting.enabled ? "default" : "outline"}>{setting.enabled ? "On" : "Off"}</Badge>
          <Switch checked={setting.enabled} disabled={save.isPending} onCheckedChange={toggle} aria-label={`${setting.label} on or off`} />
        </div>
      </div>

      {!auction && (
        <div className="space-y-2">
          <Label className="text-xs font-semibold">Lead fee (paid first, to see the customer)</Label>
          {lead.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 text-xs">
              <span className="w-20 text-muted-foreground">Price up to ₹</span>
              <Input className="h-8 w-28" inputMode="decimal" placeholder="any" value={r.upTo} aria-label={`Lead price limit ${i + 1}`}
                onChange={(e) => setLead(lead.map((x, j) => (j === i ? { ...x, upTo: e.target.value } : x)))} />
              <span className="text-muted-foreground">fee ₹</span>
              <Input className="h-8 w-24" inputMode="decimal" value={r.fee} aria-label={`Lead fee ${i + 1}`}
                onChange={(e) => setLead(lead.map((x, j) => (j === i ? { ...x, fee: e.target.value } : x)))} />
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Remove slab" onClick={() => setLead(lead.filter((_, j) => j !== i))}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setLead([...lead, { upTo: "", fee: "99" }])}><Plus className="h-3.5 w-3.5 mr-1" />Price slab</Button>
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-xs font-semibold">Commission {auction ? "(taken from the sale)" : "(after the deal is completed)"}</Label>
        {comm.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="w-20 text-muted-foreground">Price up to ₹</span>
            <Input className="h-8 w-28" inputMode="decimal" placeholder="any" value={r.upTo} aria-label={`Commission price limit ${i + 1}`}
              onChange={(e) => setComm(comm.map((x, j) => (j === i ? { ...x, upTo: e.target.value } : x)))} />
            <Select value={r.type} onValueChange={(v) => setComm(comm.map((x, j) => (j === i ? { ...x, type: v as CommRow["type"] } : x)))}>
              <SelectTrigger className="h-8 w-28" aria-label={`Commission type ${i + 1}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PERCENT">Percent</SelectItem>
                <SelectItem value="FLAT">Flat ₹</SelectItem>
              </SelectContent>
            </Select>
            <Input className="h-8 w-24" inputMode="decimal" value={r.value} aria-label={`Commission value ${i + 1}`}
              onChange={(e) => setComm(comm.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
            <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Remove slab" onClick={() => setComm(comm.filter((_, j) => j !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
        <Button size="sm" variant="ghost" onClick={() => setComm([...comm, { upTo: "", type: "PERCENT", value: "5" }])}><Plus className="h-3.5 w-3.5 mr-1" />Price slab</Button>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          {!auction && (
            <div className="space-y-1">
              <Label className="text-xs" htmlFor={`grace-${setting.section}`}>Days to pay commission</Label>
              <Input id={`grace-${setting.section}`} className="h-8 w-28" inputMode="numeric" value={grace} onChange={(e) => setGrace(e.target.value)} />
            </div>
          )}
          {setting.section === "BULK_REPAIR" && (
            <div className="space-y-1">
              <Label className="text-xs" htmlFor="cap">Most lead fee per lot (₹)</Label>
              <Input id="cap" className="h-8 w-32" inputMode="decimal" placeholder="no limit" value={cap} onChange={(e) => setCap(e.target.value)} />
            </div>
          )}
        </div>
        <Button size="sm" disabled={save.isPending} onClick={() => setConfirming(true)}>Save rates</Button>
      </div>
      <p className="text-xs text-muted-foreground">New rates apply to deals accepted from now on. Deals already accepted keep their old rates.</p>
      <ConfirmRateChange
        open={confirming}
        title={`Change ${setting.label} rates?`}
        rows={[
          ...(auction ? [] : [{ label: "Lead fee", before: before.lead, after: after.lead }]),
          { label: "Commission", before: before.comm, after: after.comm },
          ...(auction ? [] : [{ label: "Days to pay", before: before.grace, after: after.grace }]),
          ...(setting.section === "BULK_REPAIR" ? [{ label: "Most lead fee per lot", before: before.cap, after: after.cap }] : []),
        ]}
        note="Applies to deals accepted from now on. Deals already accepted keep their old rates."
        pending={save.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={saveRates}
      />
    </section>
  )
}

type Action = { charge: DealCharge; action: "WAIVE" | "MARK_PAID" | "REFUND"; part: "LEAD" | "COMMISSION" }
const ACTION_TITLE = { WAIVE: "Waive", MARK_PAID: "Mark as paid", REFUND: "Record lead fee refund" }

export function DealFees() {
  const qc = useQueryClient()
  const [status, setStatus] = useState("all")
  const [section, setSection] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const q = useDebounce(search, 300)
  const [pending, setPending] = useState<Action | null>(null)
  const [note, setNote] = useState("")

  const settings = useQuery({ queryKey: ["deal-fees", "settings"], queryFn: dealFeesApi.settings })
  const charges = useQuery({ queryKey: ["deal-fees", "charges", status, section, q, page], queryFn: () => dealFeesApi.charges({ status, section, q, page }) })
  const act = useMutation({
    mutationFn: (a: Action) => dealFeesApi.act(a.charge.id, { action: a.action, part: a.part, note }),
    onSuccess: () => {
      toast.success("Saved")
      setPending(null)
      setNote("")
      qc.invalidateQueries({ queryKey: ["deal-fees"] })
    },
    onError: (e) => toast.error(message(e, "Could not save")),
  })

  const actions = (c: DealCharge) => {
    const list: Array<[string, Action["action"], Action["part"]]> = []
    if (c.leadStatus === "DUE" && !c.cancelled) list.push(["Waive lead", "WAIVE", "LEAD"], ["Lead paid", "MARK_PAID", "LEAD"])
    if (c.leadStatus === "PAID") list.push(["Refund lead", "REFUND", "LEAD"])
    if (c.commissionStatus === "DUE") list.push(["Commission paid", "MARK_PAID", "COMMISSION"], ["Waive commission", "WAIVE", "COMMISSION"])
    return (
      <div className="flex flex-wrap gap-1">
        {list.map(([label, action, part]) => (
          <Button key={label} size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setPending({ charge: c, action, part })}>{label}</Button>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {settings.isLoading ? <LoadingSkeleton variant="table" /> : settings.isError ? (
        <QueryErrorBlock error={settings.error} onRetry={() => settings.refetch()} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {settings.data?.map((s) => <SectionCard key={`${s.section}-${s.updatedAt}`} setting={s} />)}
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-semibold">Vendor fees and dues</h3>
        {charges.data && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            {([
              ["Lead fees collected", charges.data.summary.leadCollected],
              ["Commission collected", charges.data.summary.commissionCollected],
              ["Commission due", charges.data.summary.commissionDue],
              ["Overdue", charges.data.summary.commissionOverdue],
            ] as const).map(([label, value]) => (
              <div key={label} className="rounded-md bg-muted/40 p-3">
                <div className="text-xs text-muted-foreground">{label}</div>
                <div className="font-semibold">{inr(value)}</div>
              </div>
            ))}
          </div>
        )}
        {!!charges.data?.needsReview.length && (
          <div className="rounded-md border border-destructive/40 p-3 text-xs space-y-1">
            <div className="font-semibold text-destructive">Payments to refund by hand</div>
            {charges.data.needsReview.map((r) => (
              <div key={r.orderId}>{r.vendorName} · {inr(r.amount)} · {r.paymentId ?? r.orderId} — {r.note}</div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Input className="h-9 w-[220px] text-xs" placeholder="Search vendor, deal number…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1) }}>
            <SelectTrigger className="h-9 w-[180px] text-xs" aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All deals</SelectItem>
              <SelectItem value="lead_unpaid">Lead fee not paid</SelectItem>
              <SelectItem value="commission_due">Commission due</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
          <Select value={section || "all"} onValueChange={(v) => { setSection(v === "all" ? "" : v); setPage(1) }}>
            <SelectTrigger className="h-9 w-[170px] text-xs" aria-label="Filter by type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="SELL">Sell requests</SelectItem>
              <SelectItem value="REPAIR">Repair requests</SelectItem>
              <SelectItem value="BULK_REPAIR">Bulk repair</SelectItem>
              <SelectItem value="DEMAND">Demand (vendor to vendor)</SelectItem>
              <SelectItem value="PRODUCT">Product orders</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {charges.isLoading ? <LoadingSkeleton variant="table" /> : charges.isError ? (
          <QueryErrorBlock error={charges.error} onRetry={() => charges.refetch()} />
        ) : (
          <DataList
            rows={charges.data?.items ?? []}
            rowKey={(c) => c.id}
            emptyMessage="No charges yet. They appear when a customer accepts a vendor while a section is on."
            columns={[
              { id: "vendor", header: "Vendor", cell: (c) => <span className="text-sm font-medium">{c.vendorName}</span> },
              { id: "deal", header: "Deal", cell: (c) => <div className="text-sm">{c.dealCode}<div className="text-xs text-muted-foreground">{c.sectionLabel} · {c.title}</div></div> },
              { id: "amount", header: "Price", cell: (c) => <span className="text-sm">{inr(c.dealAmount)}</span> },
              { id: "lead", header: "Lead fee", cell: (c) => c.leadStatus === "FREE" && !c.leadFee ? <span className="text-sm text-muted-foreground">—</span> : <div className="text-sm">{inr(c.leadFee)}<div><Badge variant="outline">{c.cancelled && c.leadStatus === "DUE" ? "CANCELLED" : c.leadStatus}</Badge></div></div> },
              {
                id: "commission", header: "Commission",
                cell: (c) => (
                  <div className="text-sm">
                    {c.commissionStatus === "PENDING" ? "After completion" : c.commissionStatus === "NONE" ? "—" : inr(c.commission)}
                    {c.commissionStatus !== "PENDING" && c.commissionStatus !== "NONE" && (
                      <div><Badge variant={c.overdue ? "destructive" : "outline"}>{c.overdue ? "OVERDUE" : c.commissionStatus}</Badge></div>
                    )}
                    {c.paidInApp > 0 && <div className="text-xs text-muted-foreground">Customer paid {inr(c.paidInApp)} to Dealkr</div>}
                  </div>
                ),
              },
              { id: "actions", header: "", cell: actions },
            ]}
          />
        )}
        {charges.data && charges.data.pages > 1 && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            Page {charges.data.page} of {charges.data.pages}
            <Button variant="ghost" size="sm" disabled={page >= charges.data.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </div>

      <Dialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{pending ? ACTION_TITLE[pending.action] : ""}</DialogTitle></DialogHeader>
          {pending && (
            <div className="space-y-2 text-sm">
              <p>
                {pending.charge.vendorName} · {pending.charge.dealCode} · {pending.part === "LEAD" ? "lead fee" : "commission"}{" "}
                {inr(pending.part === "LEAD" ? pending.charge.leadFee : pending.charge.commission)}
              </p>
              <p className="text-xs text-muted-foreground">This only records it. No money is moved: send or collect any money yourself.</p>
              <Label className="text-xs" htmlFor="fee-note">Reason</Label>
              <Input id="fee-note" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
            <Button disabled={note.trim().length < 3 || act.isPending} onClick={() => pending && act.mutate(pending)}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
