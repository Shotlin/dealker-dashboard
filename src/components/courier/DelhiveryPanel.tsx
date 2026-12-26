"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Download, ExternalLink, PackageCheck, RefreshCw, Truck, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { courierApi, type CourierBooking, type CourierKind, type CourierLeg } from "@/services/courier.service"
import { formatMoney } from "@/lib/utils"
import { DelhiveryBadge } from "./DelhiveryBadge"

const STATUS: Record<string, string> = {
  BOOKED: "Shipment created", PICKUP_REQUESTED: "Pickup requested", PICKED_UP: "Picked up", IN_TRANSIT: "In transit", OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered", CANCELLED: "Cancelled", RTO: "Returning to seller", FAILED: "Delivery failed",
}
const errText = (e: unknown) => (e as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ?? (e as Error)?.message ?? "Something went wrong"

/**
 * Create a Delhivery shipment for an order, download the real Delhivery label, ask for the pickup and track it.
 * Addresses, phones and COD come from the order; only the packed weight is confirmed. `onBooked` lets a flow save its own pickup record.
 */
export function DelhiveryPanel({ kind, orderId, leg, title = "Delhivery shipment", onBooked, className }: {
  kind: CourierKind; orderId: string; leg?: CourierLeg; title?: string; onBooked?: (b: CourierBooking) => void; className?: string
}) {
  const qc = useQueryClient()
  const key = ["courier", kind, orderId, leg ?? ""]
  const avail = useQuery({ queryKey: ["courier", "status"], queryFn: courierApi.status, staleTime: 60_000 })
  const booking = useQuery({ queryKey: key, queryFn: () => courierApi.get(kind, orderId, leg), enabled: avail.data?.available === true, retry: false })
  const [date, setDate] = useState("")
  const [typed, setTyped] = useState<string | null>(null)
  const weight = typed ?? String(booking.data?.suggestedWeightGrams ?? "")
  const grams = Number(weight)
  const weightOk = grams >= 50 && grams <= 30000
  const isBooked = !!booking.data?.booking && booking.data.booking.status !== "CANCELLED"
  // Ask for the price once typing stops: Delhivery allows few price calls a minute.
  const [priced, setPriced] = useState(0)
  useEffect(() => { const t = setTimeout(() => setPriced(weightOk ? grams : 0), 500); return () => clearTimeout(t) }, [grams, weightOk])
  const cost = useQuery({ queryKey: ["courier", "cost", kind, orderId, leg ?? "", priced], queryFn: () => courierApi.cost(kind, orderId, priced, leg), enabled: priced > 0 && booking.isSuccess && !isBooked, retry: false, staleTime: 300_000 })
  const done = (b: CourierBooking | null | undefined) => qc.setQueryData(key, { booking: b ?? null, suggestedWeightGrams: booking.data?.suggestedWeightGrams ?? null })
  const book = useMutation({ mutationFn: () => courierApi.book(kind, orderId, grams, leg), onSuccess: (b) => { done(b); toast.success(`Delhivery shipment created · AWB ${b.awb}`); onBooked?.(b) }, onError: (e) => toast.error(errText(e)) })
  const pickup = useMutation({ mutationFn: () => courierApi.pickup(kind, orderId, { leg, date: date || undefined }), onSuccess: (b) => { done(b); toast.success("Pickup requested") }, onError: (e) => toast.error(errText(e)) })
  const track = useMutation({ mutationFn: () => courierApi.track(kind, orderId, leg), onSuccess: (r) => { if (r?.booking) done(r.booking); toast.success("Status updated") }, onError: (e) => toast.error(errText(e)) })
  const cancel = useMutation({ mutationFn: () => courierApi.cancel(kind, orderId, leg), onSuccess: () => { done(null); toast.success("Shipment cancelled") }, onError: (e) => toast.error(errText(e)) })
  const label = useMutation({ mutationFn: () => courierApi.openLabel(kind, orderId, leg), onSuccess: () => qc.invalidateQueries({ queryKey: key }), onError: (e) => toast.error(errText(e)) })

  if (!avail.data) return null
  const b = booking.data?.booking
  const brand = <DelhiveryBadge logoUrl={avail.data.brand.logoUrl} />
  if (!avail.data.available) {
    return (
      <div className={`rounded-lg border border-dashed p-3 text-sm ${className ?? ""}`}>
        <div className="flex items-center gap-2">{brand}<span className="text-muted-foreground">Not connected yet. Add the API token under Shipping Providers → Delhivery.</span></div>
      </div>
    )
  }
  const live = b && b.status !== "CANCELLED"
  const started = b && ["PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"].includes(b.status)
  return (
    <div className={`space-y-2 rounded-lg border p-3 ${className ?? ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">{brand}<span className="text-sm font-medium">{title}</span>{avail.data.testMode && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">TEST MODE</span>}</div>
        {!live && (
          <div className="flex items-center gap-2">
            <Input type="number" min={50} max={30000} value={weight} onChange={(e) => setTyped(e.target.value)} placeholder="Weight (g)" aria-label="Packed parcel weight in grams" className="h-8 w-28 text-xs" />
            <Button size="sm" disabled={book.isPending || !weightOk} title={weightOk ? "" : "Enter the packed parcel weight in grams"} onClick={() => book.mutate()}><Truck /> {book.isPending ? "Creating…" : "Create Delhivery shipment"}</Button>
          </div>
        )}
      </div>
      {!live && priced > 0 && priced === grams && (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {cost.isFetching ? "Checking the Delhivery price…" : cost.data?.price ? <>Delhivery price: <b className="text-foreground">{formatMoney(cost.data.price)}</b> incl. GST</> : cost.data ? `Price not available: ${cost.data.reason}` : null}
        </p>
      )}
      {live && b && (
        <>
          <p className="text-sm"><b>{STATUS[b.status] ?? b.status}</b> · AWB <span className="font-mono">{b.awb}</span>{b.providerStatus ? ` · ${b.providerStatus}` : ""}{b.courierCost != null ? ` · Courier cost ${formatMoney(b.courierCost)}` : ""}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" className="h-8" disabled={label.isPending} onClick={() => label.mutate()}><Download /> {b.labelDownloaded ? "Download label again" : "Download label"}</Button>
            {b.needsPickupRequest && !b.pickupRequested && (
              <>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-8 w-36 text-xs" aria-label="Pickup date" />
                <Button size="sm" variant="outline" className="h-8" disabled={pickup.isPending || !b.labelDownloaded} title={b.labelDownloaded ? "" : "Download the label first"} onClick={() => pickup.mutate()}><PackageCheck /> Request pickup</Button>
              </>
            )}
            {!b.needsPickupRequest && <span className="text-xs text-muted-foreground">Delhivery collects this from the customer.</span>}
            <Button size="sm" variant="outline" className="h-8" disabled={track.isPending} onClick={() => track.mutate()}><RefreshCw /> Refresh status</Button>
            {b.trackingUrl && <a href={b.trackingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">Track on Delhivery <ExternalLink className="h-3 w-3" aria-hidden /></a>}
            {!started && <Button size="sm" variant="ghost" className="h-8 text-destructive" disabled={cancel.isPending} onClick={() => { if (window.confirm("Cancel this Delhivery shipment?")) cancel.mutate() }}><X /> Cancel</Button>}
          </div>
          {b.pickupRequested && b.pickupAt && <p className="text-xs text-muted-foreground">Pickup requested for {new Date(b.pickupAt).toLocaleDateString("en-IN")}.</p>}
        </>
      )}
    </div>
  )
}
