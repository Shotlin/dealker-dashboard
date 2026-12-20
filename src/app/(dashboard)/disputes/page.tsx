"use client"

/**
 * Disputes & complaints — every problem raised on a retail order, auction, repair or wholesale order, with the
 * customer's words in red and the vendor's in yellow. `?vendorId=` shows one vendor account; `?open=type:id` one case.
 */

import { Suspense, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { DisputeCard, SOURCE_LABEL } from "@/components/disputes/DisputeSays"
import { PageHeader } from "@/components/shared/PageHeader"
import { QueryErrorBlock } from "@/components/shared/query-error-block"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useDebounce } from "@/hooks/useDebounce"
import { useDispute, useDisputes } from "@/hooks/useDisputes"
import type { DisputeEntity } from "@/services/disputes.service"
import { cn } from "@/lib/utils"

const chip = (on: boolean) =>
  cn("rounded-md px-3 py-1.5 text-xs font-medium", on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")

function One({ type, id }: { type: DisputeEntity; id: string }) {
  const q = useDispute(type, id)
  if (q.isLoading) return <Skeleton className="h-48 w-full" />
  if (q.isError) return <QueryErrorBlock error={q.error} onRetry={() => q.refetch()} />
  return q.data ? <DisputeCard dispute={q.data} /> : <p className="text-sm text-muted-foreground">This dispute no longer exists.</p>
}

function Disputes() {
  const params = useSearchParams()
  const vendorId = params.get("vendorId") ?? ""
  const [type, id] = (params.get("open") ?? "").split(":")
  const [source, setSource] = useState("")
  const [state, setState] = useState("open")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const debounced = useDebounce(search, 300)
  const list = useDisputes({ source, state, search: debounced, vendorId, page })
  const rows = list.data?.data ?? []
  const meta = list.data?.meta

  if (type && id) {
    return (
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm"><Link href="/disputes">← All disputes</Link></Button>
        <One type={type as DisputeEntity} id={id} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {vendorId && (
        <p className="text-sm">Showing one vendor account. <Link href="/disputes" className="underline">Show all vendors</Link></p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg border p-0.5">
          {["", ...Object.keys(SOURCE_LABEL)].map((s) => (
            <button key={s || "all"} type="button" aria-pressed={source === s} className={chip(source === s)} onClick={() => { setSource(s); setPage(1) }}>{s ? SOURCE_LABEL[s] : "All"}</button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg border p-0.5">
          {[["open", "Open"], ["closed", "Closed"], ["all", "Both"]].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={state === v} className={chip(state === v)} onClick={() => { setState(v); setPage(1) }}>{l}</button>
          ))}
        </div>
        <Input className="h-9 w-[240px] text-xs" placeholder="Order, repair code, name or phone…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
      </div>
      {list.isError ? <QueryErrorBlock error={list.error} onRetry={() => list.refetch()} />
        : list.isLoading ? <Skeleton className="h-64 w-full" />
        : rows.length === 0 ? <p className="rounded-xl border bg-white p-12 text-center text-sm text-muted-foreground">No disputes here.</p>
        : rows.map((d) => <DisputeCard key={`${d.entity_type}:${d.id}`} dispute={d} />)}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          Page {meta.page} of {meta.totalPages}
          <Button variant="ghost" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  )
}

export default function DisputesPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Disputes & Complaints" subtitle="Red is what the customer said. Yellow is what the vendor said." />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}><Disputes /></Suspense>
    </div>
  )
}
