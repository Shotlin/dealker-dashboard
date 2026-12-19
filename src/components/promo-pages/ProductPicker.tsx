"use client"

/** Search the live catalogue the way the app does, and pick products by hand. */

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { X } from "lucide-react"

import { Input } from "@/components/ui/input"
import { useDebounce } from "@/hooks/useDebounce"
import { fetchSourceProducts } from "@/services/promo-pages.service"
import { resolveMedia, type PromoProduct } from "./blocks"

function Row({ p, action, onClick }: { p: PromoProduct; action: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2 rounded-md p-1.5 text-left hover:bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.image ? <img src={resolveMedia(p.image) ?? ""} alt="" className="h-9 w-9 rounded border bg-white object-contain" /> : <span className="h-9 w-9 rounded border" />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium">{p.name}</span>
        <span className="block truncate text-[11px] text-muted-foreground">
          ₹{p.price.toLocaleString("en-IN")} · {p.condition || "NEW"} · {p.inStock ? "in stock" : "sold out"} · {p.soldBy}
        </span>
      </span>
      <span className="text-xs text-primary">{action}</span>
    </button>
  )
}

export function ProductPicker({
  selected,
  onChange,
  single,
}: {
  selected: string[]
  onChange: (ids: string[]) => void
  single?: boolean
}) {
  const [search, setSearch] = useState("")
  const term = useDebounce(search.trim(), 300)
  const results = useQuery({
    queryKey: ["promo-preview", `q:${term}`],
    queryFn: () => fetchSourceProducts({ query: term }),
    enabled: term.length >= 2,
  })
  const chosen = useQuery({
    queryKey: ["promo-preview", `ids:${selected.join(",")}`],
    queryFn: () => fetchSourceProducts({ ids: selected }),
    enabled: selected.length > 0,
  })

  return (
    <div className="space-y-2">
      {selected.length > 0 && (
        <div className="rounded-md border bg-muted/30 p-1">
          {(chosen.data ?? []).map((p) => (
            <Row key={p.id} p={p} action={<X className="h-3.5 w-3.5" />} onClick={() => onChange(selected.filter((id) => id !== p.id))} />
          ))}
          <p className="px-1.5 py-1 text-[11px] text-muted-foreground">{selected.length} picked</p>
        </div>
      )}
      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a product to add…" />
      {term.length >= 2 && (
        <div className="max-h-56 overflow-y-auto rounded-md border p-1">
          {results.isFetching && <p className="p-2 text-xs text-muted-foreground">Searching…</p>}
          {results.data?.length === 0 && <p className="p-2 text-xs text-muted-foreground">No products matched.</p>}
          {results.data?.map((p) => (
            <Row
              key={p.id}
              p={p}
              action={selected.includes(p.id) ? "Added" : "Add"}
              onClick={() => {
                if (selected.includes(p.id)) return
                onChange(single ? [p.id] : [...selected, p.id])
                if (single) setSearch("")
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
