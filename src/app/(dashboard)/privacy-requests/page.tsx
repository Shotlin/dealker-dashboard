"use client"

/** DPDP requests and complaints sent from the apps. Each one must be answered before its due date (90 days). */

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { PageHeader } from "@/components/shared/PageHeader"
import { QueryErrorBlock } from "@/components/shared/query-error-block"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"

interface PrivacyRequest {
  id: string
  type: string
  details: string
  status: string
  response: string | null
  due_at: string
  created_at: string
  name: string | null
  phone: string | null
}

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"]
const day = (value: string) => new Date(value).toLocaleDateString("en-IN")

function RequestCard({ row }: { row: PrivacyRequest }) {
  const client = useQueryClient()
  const [response, setResponse] = useState(row.response ?? "")
  const save = useMutation({
    mutationFn: (status: string) => api.patch(`/admin/privacy/requests/${row.id}`, { status, response }),
    onSuccess: () => { toast.success("Saved"); client.invalidateQueries({ queryKey: ["privacy-requests"] }) },
    onError: () => toast.error("Could not save"),
  })
  return (
    <div className="space-y-2 rounded-xl border bg-white p-4 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-medium">{row.type} · {row.name || "No name"} · {row.phone}</p>
        <p className="text-muted-foreground">{row.status} · sent {day(row.created_at)} · answer by {day(row.due_at)}</p>
      </div>
      {row.details && <p className="whitespace-pre-wrap">{row.details}</p>}
      <Input aria-label="Reply to the person" placeholder="Reply shown to the person in the app" value={response} onChange={(e) => setResponse(e.target.value)} />
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => save.mutate("IN_PROGRESS")}>Working on it</Button>
        <Button size="sm" disabled={save.isPending || !response.trim()} onClick={() => save.mutate("RESOLVED")}>Resolve</Button>
        <Button size="sm" variant="ghost" disabled={save.isPending || !response.trim()} onClick={() => save.mutate("REJECTED")}>Reject</Button>
      </div>
    </div>
  )
}

export default function PrivacyRequestsPage() {
  const [status, setStatus] = useState("OPEN")
  const list = useQuery({
    queryKey: ["privacy-requests", status],
    queryFn: async () => (await api.get("/admin/privacy/requests", { params: { status } })).data.data as PrivacyRequest[],
  })

  return (
    <div className="space-y-4">
      <PageHeader title="Privacy requests" subtitle="Data requests and complaints from customers and vendors" />
      <div className="flex gap-1">
        {STATUSES.map((s) => (
          <Button key={s} size="sm" variant={status === s ? "default" : "outline"} aria-pressed={status === s} onClick={() => setStatus(s)}>{s.replace("_", " ")}</Button>
        ))}
      </div>
      {list.isError ? <QueryErrorBlock error={list.error} onRetry={() => list.refetch()} />
        : list.isLoading ? <Skeleton className="h-40 w-full" />
        : list.data?.length === 0 ? <p className="rounded-xl border bg-white p-12 text-center text-sm text-muted-foreground">No requests here.</p>
        : list.data?.map((row) => <RequestCard key={row.id} row={row} />)}
    </div>
  )
}
