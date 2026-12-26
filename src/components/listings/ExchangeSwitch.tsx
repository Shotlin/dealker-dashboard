"use client"

import Link from "next/link"
import { useQueryClient } from "@tanstack/react-query"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useListingActions } from "@/hooks/useListings"
import { useExchangePrograms, useSaveExchangeProgram } from "@/hooks/useSellRequests"
import type { ListingCard } from "@/types/listing.types"

type Row = Pick<ListingCard, "id" | "product_id" | "name" | "exchange_enabled" | "category_exchange_enabled" | "exchange_has_programme">

/** Turns exchange on or off for one product, and says when something else still hides it from customers. */
export function ExchangeSwitch({ row, note = true }: { row: Row; note?: boolean }) {
  const { setExchange } = useListingActions()
  const categoryOff = row.category_exchange_enabled !== true
  const on = row.exchange_enabled && !categoryOff
  return (
    <div className="space-y-1">
      <Switch checked={on} disabled={categoryOff || setExchange.isPending} aria-label={`Exchange on ${row.name}`}
        onCheckedChange={(v) => setExchange.mutate({ id: row.id, on: v })} />
      {categoryOff ? (
        <p className="text-xs text-muted-foreground">Off for its category. <Link href="/categories" className="font-medium text-primary hover:underline">Change</Link></p>
      ) : note && on && !row.exchange_has_programme ? (
        <p className="text-xs text-amber-700">Not shown: no programme</p>
      ) : null}
    </div>
  )
}

/** Product sheet: a product no programme covers can be added to one by hand, without its whole category. */
export function AddToExchangeProgramme({ row }: { row: Row }) {
  const qc = useQueryClient()
  const programs = useExchangePrograms()
  const save = useSaveExchangeProgram()
  const active = (programs.data ?? []).filter((p) => p.isActive)
  return (
    <div className="mt-3 space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
      <p className="text-amber-900">Customers do not see exchange yet: no exchange programme covers this product.</p>
      {active.length > 0 && (
        <Select value="" disabled={save.isPending} onValueChange={(id) => {
          const p = active.find((x) => x.id === id)
          if (p) save.mutate({ id, body: { productIds: [...p.productIds.filter((x) => x !== row.product_id), row.product_id] } }, { onSuccess: () => qc.invalidateQueries({ queryKey: ["listings"] }) })
        }}>
          <SelectTrigger className="bg-white" aria-label="Add to an exchange programme"><SelectValue placeholder={save.isPending ? "Adding…" : "Add this product to a programme"} /></SelectTrigger>
          <SelectContent>
            {active.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} (up to {p.maxValuePct}% off)</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <Link href="/sell-requests/settings?tab=programs" className="font-medium text-primary hover:underline">Open exchange programmes</Link>
    </div>
  )
}
