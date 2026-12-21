"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { AlertTriangle, ArrowLeft, Banknote, Boxes, CalendarClock, FileText, Phone, Smartphone, Store, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { BalanceReminder } from "@/components/orders/BalanceReminder"
import { PackingProofs } from "@/components/orders/PackingProofs"
import { DelhiveryPanel } from "@/components/courier/DelhiveryPanel"
import { CancelOrderDialog, DispatchDialog, ReceiveDialog } from "@/components/b2b/AdminActions"
import { ResolveDialog } from "@/components/b2b/OrdersTab"
import { OrderStatusBadge, PayState, dateTime } from "@/components/b2b/shared"
import { useB2bMutations, useB2bOrder } from "@/hooks/useB2bAdmin"
import { b2bAdminApi } from "@/services/b2b.admin.service"
import { formatMoney } from "@/lib/utils"
import type { B2bOrder } from "@/types/b2b.admin.types"

const EVENT_LABEL: Record<string, string> = {
  POSTED: "Requirement posted", PAID: "Buyer paid — held in escrow", PACKED: "Packed", DISPATCHED: "Dispatched", DELIVERED: "Delivered",
  RECEIVED: "Buyer confirmed receipt", DISPUTED: "Dispute raised", DISPUTE_RESOLVED: "Dispute resolved", CANCELLED: "Cancelled", AWARDED: "Order created",
}
const label = (t: string) => EVENT_LABEL[t] ?? t.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())

/** One vendor-to-vendor order: who, what, money, devices, shipping, timeline — and every admin control for it. */
export default function B2bOrderPage({ params }: { params: { id: string } }) {
  const { data: d, isLoading, isError } = useB2bOrder(params.id)
  const { setOrderStatus } = useB2bMutations()
  const [dispatching, setDispatching] = useState<B2bOrder | null>(null)
  const [receiving, setReceiving] = useState<B2bOrder | null>(null)
  const [cancelling, setCancelling] = useState<B2bOrder | null>(null)
  const [resolving, setResolving] = useState<B2bOrder | null>(null)

  if (isLoading) return <div className="mx-auto max-w-[1400px] space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-36" /><Skeleton className="h-96" /></div>
  if (isError || !d) return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="text-lg font-semibold">We couldn’t find this order</p>
      <p className="mb-4 text-sm text-muted-foreground">It may have been removed, or the link is wrong.</p>
      <Button asChild><Link href="/orders/b2b">Back to B2B orders</Link></Button>
    </div>
  )

  const raw = d.order
  const o: B2bOrder = {
    ...raw,
    product_name: d.requirement.product_name,
    requirement_number: d.requirement.requirement_number,
    seller_name: d.seller.name ?? "Seller",
    buyer_name: d.buyer.name ?? "Dealkr",
    thumbnail_url: d.requirement.thumbnail_url ?? null,
  }
  const balanceDue = Number(o.balance_due ?? 0)
  const open = ["PAID", "PACKED", "DISPATCHED", "DELIVERED"].includes(o.status)
  const openInvoice = async (download: boolean) => {
    try {
      const blob = await b2bAdminApi.invoice(o.id, download)
      const url = URL.createObjectURL(blob)
      if (download) { const a = document.createElement("a"); a.href = url; a.download = `${o.order_number}-invoice`; a.click() } else window.open(url, "_blank")
    } catch { toast.error("No invoice has been uploaded for this order yet") }
  }
  const attention: string[] = []
  if (o.status === "DISPUTED") attention.push(`Dispute: ${o.dispute_reason ?? "the buyer raised a problem"} — decide who gets the money.`)
  if (o.status === "PENDING_PAYMENT") attention.push("The buyer has not paid yet. Stock is reserved for 45 minutes.")
  if (balanceDue > 0 && !o.balance_paid_at && ["DISPATCHED", "DELIVERED"].includes(o.status)) attention.push(`Balance of ${formatMoney(balanceDue)} is still due from the buyer.`)
  if (o.status === "PAID") attention.push("Paid — waiting for the seller to pack and dispatch.")

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5">
      <Button variant="ghost" size="sm" asChild><Link href="/orders/b2b"><ArrowLeft className="mr-1.5 h-4 w-4" />All B2B orders</Link></Button>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Order {o.order_number}</h1>
        <OrderStatusBadge status={o.status} />
        <PayState status={o.payment_status} />
        <span className="text-sm text-muted-foreground">Placed {dateTime(o.created_at)}</span>
      </div>

      <Card className="border-primary/20 bg-primary/5 shadow-none">
        <CardContent className="space-y-4 p-5">
          <p className="text-base leading-relaxed">
            <b>{o.buyer_name}</b> bought <b>{o.quantity} × {o.product_name}</b> from <b>{o.seller_name}</b> for <b>{formatMoney(o.subtotal)}</b>.
            {" "}Dealkr keeps {formatMoney(o.commission_amount)} ({o.commission_percent}%); the seller gets <b>{formatMoney(o.seller_payable)}</b>.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: Boxes, k: "Units", v: `${o.quantity} unit${o.quantity === 1 ? "" : "s"}` },
              { icon: Banknote, k: "Order total", v: formatMoney(o.subtotal) },
              { icon: Truck, k: "Shipping", v: o.fulfilment_type === "PICKUP" ? "Pickup" : o.awb ? `${o.courier_name} · ${o.awb}` : "Not shipped" },
              { icon: CalendarClock, k: "Received", v: o.received_at ? dateTime(o.received_at) : "Not yet" },
            ].map(({ icon: Icon, k, v }) => (
              <div key={k} className="flex items-center gap-2.5 rounded-lg bg-white/80 p-3">
                <Icon className="h-4 w-4 text-primary" /><div className="min-w-0"><p className="text-[11px] text-muted-foreground">{k}</p><p className="truncate text-sm font-medium">{v}</p></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {attention.length > 0 && (
        <Card className="border-amber-300 bg-amber-50 shadow-none">
          <CardContent className="space-y-1.5 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-900"><AlertTriangle className="h-4 w-4" />Needs your attention</p>
            <ul className="list-disc space-y-1 pl-6 text-sm text-amber-900">{attention.map((a, i) => <li key={i}>{a}</li>)}</ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Card className="shadow-none">
            <CardHeader className="pb-2"><CardTitle className="text-base">Controls</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {o.status === "DISPUTED" && <Button onClick={() => setResolving(o)}>Resolve dispute…</Button>}
              {o.status === "PAID" && <Button variant="outline" disabled={setOrderStatus.isPending} onClick={() => setOrderStatus.mutate({ id: o.id, status: "PACKED" })}>Mark packed</Button>}
              {["PAID", "PACKED"].includes(o.status) && <Button onClick={() => setDispatching(o)}>Dispatch…</Button>}
              {o.status === "DISPATCHED" && <Button variant="outline" disabled={setOrderStatus.isPending} onClick={() => setOrderStatus.mutate({ id: o.id, status: "DELIVERED" })}>Mark delivered</Button>}
              {["DISPATCHED", "DELIVERED"].includes(o.status) && <Button onClick={() => setReceiving(o)}>Confirm receipt…</Button>}
              {["PAID", "PACKED"].includes(o.status) && <Button variant="outline" className="text-red-600" onClick={() => setCancelling(o)}>Cancel &amp; refund…</Button>}
              <Button variant="outline" onClick={() => openInvoice(false)}><FileText className="mr-1.5 h-4 w-4" />View invoice</Button>
              <Button variant="ghost" onClick={() => openInvoice(true)}>Download invoice</Button>
              {!open && !["DISPUTED"].includes(o.status) && <p className="self-center text-sm text-muted-foreground">No action needed — this order is {o.status.replace(/_/g, " ").toLowerCase()}.</p>}
            </CardContent>
          </Card>

          {balanceDue > 0 && !o.balance_paid_at && (
            <BalanceReminder kind="b2b" orderId={o.id} balanceDue={o.balance_due} reminderCount={o.balance_reminder_count} lastReminderAt={o.last_balance_reminder_at} />
          )}

          <Card className="shadow-none">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Smartphone className="h-4 w-4" />Devices in this order</CardTitle></CardHeader>
            <CardContent className="p-0">
              {d.devices.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No individual devices are attached (bulk or new stock).</p> : (
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Device</TableHead><TableHead>IMEI</TableHead><TableHead className="text-right">Battery</TableHead><TableHead className="text-right">QC score</TableHead><TableHead className="text-right">Price</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {d.devices.map((v) => (
                      <TableRow key={v.unit_no}>
                        <TableCell className="text-sm font-medium">Device {v.unit_no}</TableCell>
                        <TableCell className="font-mono text-xs">{v.imei ?? "—"}</TableCell>
                        <TableCell className="text-right text-sm tabular-nums">{v.battery_health != null ? `${v.battery_health}%` : "—"}</TableCell>
                        <TableCell className="text-right text-sm tabular-nums">{v.score ?? "—"}{v.defects ? <span className="ml-1 text-xs text-amber-700">· {v.defects} issue{v.defects === 1 ? "" : "s"}</span> : null}</TableCell>
                        <TableCell className="text-right text-sm font-medium tabular-nums">{formatMoney(v.unit_price)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Truck className="h-4 w-4" />Shipping &amp; delivery</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {o.fulfilment_type === "PICKUP" ? (
                <p className="flex items-center gap-2"><Store className="h-4 w-4 text-muted-foreground" />Buyer collects{o.pickup_at ? ` on ${dateTime(o.pickup_at)}` : ""}{o.pickup_note ? ` — ${o.pickup_note}` : ""}</p>
              ) : o.awb ? (
                <p>{o.courier_name} · AWB <b>{o.awb}</b>{o.tracking_url && <> · <a className="text-primary underline" href={o.tracking_url} target="_blank" rel="noreferrer">Track parcel</a></>}{o.dispatched_at && <span className="text-muted-foreground"> · sent {dateTime(o.dispatched_at)}</span>}</p>
              ) : <p className="text-muted-foreground">Nothing has been shipped yet.</p>}
              {o.received_quantity != null && <p>Buyer received <b>{o.received_quantity}</b> of {o.quantity} unit{o.quantity === 1 ? "" : "s"}.{o.receipt_note ? ` “${o.receipt_note}”` : ""}</p>}
              {["PAID", "PACKED", "DISPATCHED", "DELIVERED"].includes(o.status) && o.fulfilment_type !== "PICKUP" && (
                <DelhiveryPanel kind="b2b" orderId={o.id} title="Delhivery shipment" />
              )}
            </CardContent>
          </Card>

          {(o.dispute_reason || o.dispute_resolution) && (
            <Card className="border-red-200 shadow-none">
              <CardHeader className="pb-2"><CardTitle className="text-base text-red-700">Dispute</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-sm">
                {o.dispute_reason && <p><span className="font-medium">Buyer says:</span> {o.dispute_reason}</p>}
                {o.dispute_resolution && <p><span className="font-medium">Resolution:</span> {o.dispute_resolution}{o.released_amount != null && ` · ${formatMoney(Number(o.released_amount))} released to the seller`}</p>}
              </CardContent>
            </Card>
          )}
          {o.cancel_reason && <Card className="shadow-none"><CardContent className="p-4 text-sm text-red-600">Cancelled: {o.cancel_reason}</CardContent></Card>}

          <Card className="shadow-none"><CardContent className="p-5"><PackingProofs kind="b2b" orderId={o.id} /></CardContent></Card>
        </div>

        <div className="space-y-5">
          <Card className="shadow-none">
            <CardHeader className="pb-2"><CardTitle className="text-base">Buyer &amp; seller</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Buyer</p><p className="font-medium">{o.buyer_name}</p>{d.buyer.phone && <p className="flex items-center gap-1.5 text-muted-foreground"><Phone className="h-3 w-3" />{d.buyer.phone}</p>}</div>
              <div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Seller</p><p className="font-medium">{o.seller_name}</p>
                {d.seller.phone && <p className="flex items-center gap-1.5 text-muted-foreground"><Phone className="h-3 w-3" />{d.seller.phone}</p>}
                {(d.seller.address || d.seller.city) && <p className="text-muted-foreground">{[d.seller.address, d.seller.city, d.seller.pincode].filter(Boolean).join(", ")}</p>}</div>
              {d.requirement.requirement_number && <p className="text-xs text-muted-foreground">Requirement {d.requirement.requirement_number}</p>}
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2"><CardTitle className="text-base">Payment</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              {[
                ["Unit price", formatMoney(o.unit_price)],
                ["Order total", formatMoney(o.subtotal)],
                [`Commission (${o.commission_percent}%)`, formatMoney(o.commission_amount)],
                ["Seller payable", formatMoney(o.seller_payable)],
                ...(o.advance_amount ? [["Paid up front", formatMoney(Number(o.advance_amount))]] : []),
                ...(balanceDue > 0 ? [["Balance due", formatMoney(balanceDue)]] : []),
                ...(o.released_amount != null ? [["Released to seller", formatMoney(Number(o.released_amount))]] : []),
              ].map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-medium tabular-nums">{v}</span></div>)}
              <div className="border-t pt-2 text-xs text-muted-foreground">
                <PayState status={o.payment_status} />
                {d.payment && <p>{d.payment.method === "WALLET" ? "Dealkr wallet" : "Recorded by admin"} · {formatMoney(Number(d.payment.amount))}{d.payment.paid_at ? ` · ${dateTime(d.payment.paid_at)}` : ""}</p>}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2"><CardTitle className="text-base">Timeline</CardTitle></CardHeader>
            <CardContent>
              {d.events.length === 0 ? <p className="text-sm text-muted-foreground">No events yet.</p> : (
                <ol className="space-y-3 border-l pl-4">
                  {d.events.map((e, i) => (
                    <li key={i} className="relative text-sm">
                      <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                      <p className="font-medium">{label(e.type)}</p>
                      {e.note && <p className="text-muted-foreground">{e.note}</p>}
                      <p className="text-xs text-muted-foreground">{dateTime(e.created_at)}{e.actor_label ? ` · ${e.actor_label}` : ""}</p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <DispatchDialog order={dispatching} onClose={() => setDispatching(null)} />
      <ReceiveDialog order={receiving} onClose={() => setReceiving(null)} />
      <CancelOrderDialog order={cancelling} onClose={() => setCancelling(null)} />
      <ResolveDialog order={resolving} onClose={() => setResolving(null)} />
    </div>
  )
}
