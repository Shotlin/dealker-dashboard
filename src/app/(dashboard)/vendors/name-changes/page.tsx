"use client"

/** Vendor store-name changes: each request with previous and new name, documents, and approve / reject / ask again. */

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Search, Store } from "lucide-react"

import { NameChangeCard } from "@/components/vendors/NameChangeCard"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDebounce } from "@/hooks/useDebounce"
import { cn } from "@/lib/utils"
import { listNameChanges, type NameChangeStatus } from "@/services/vendor-name-changes.service"

const TABS: { key: NameChangeStatus | "ALL"; label: string }[] = [
  { key: "PENDING", label: "To review" },
  { key: "APPROVED", label: "Approved" },
  { key: "RESUBMIT", label: "New documents asked" },
  { key: "REJECTED", label: "Rejected" },
  { key: "ALL", label: "All" },
]

export default function VendorNameChangesPage() {
  const [status, setStatus] = useState<NameChangeStatus | "ALL">("PENDING")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const q = useDebounce(search, 300)
  const list = useQuery({
    queryKey: ["vendor-name-changes", status, q, page],
    queryFn: () => listNameChanges({ status, search: q, page, limit: 20 }),
    refetchInterval: 30_000,
  })
  const rows = list.data?.data ?? []
  const counts = list.data?.counts ?? {}
  const meta = list.data?.meta

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Vendor name changes</h1>
        <p className="text-sm text-muted-foreground">After KYC a vendor cannot rename its store directly. Check the documents, then approve, reject, or ask for new documents.</p>
      </div>
      <Card className="space-y-3 p-3 shadow-none">
        <Tabs value={status} onValueChange={(v) => { setStatus(v as NameChangeStatus | "ALL"); setPage(1) }}>
          <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/60 p-1">
            {TABS.map((t) => {
              const n = t.key === "ALL" ? Object.values(counts).reduce((a, b) => a + (b ?? 0), 0) : counts[t.key] ?? 0
              return (
                <TabsTrigger key={t.key} value={t.key} className="gap-1.5 px-3 py-1.5 text-sm">
                  {t.label}
                  <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", t.key === "PENDING" && n > 0 ? "bg-amber-100 font-medium text-amber-800" : "bg-background text-muted-foreground")}>{n}</span>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>
        <div className="relative sm:w-96">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search old or new name, or phone…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
      </Card>

      <div className="space-y-3">
        {list.isLoading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)
          : rows.length === 0 ? (
            <div className="rounded-xl border py-16 text-center text-sm text-muted-foreground"><Store className="mx-auto mb-2 h-8 w-8 opacity-40" />No name changes here.</div>
          ) : rows.map((r) => <NameChangeCard key={r.id} r={r} />)}
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="tabular-nums">Page {page} of {meta.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </div>
  )
}
