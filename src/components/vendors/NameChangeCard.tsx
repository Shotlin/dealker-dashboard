"use client"

/**
 * One vendor name-change request: old name → new name, the vendor's reason, its documents, and (while waiting)
 * Approve / Ask for new documents / Reject. Approve changes the store name at once; the other two need a note
 * that the vendor sees in the app.
 */

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowRight, Check, FileText, Loader2, RotateCcw, X } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { decideNameChange, vendorNameChanges, type NameChangeRequest, type NameChangeStatus } from "@/services/vendor-name-changes.service"

const STATUS: Record<NameChangeStatus, { label: string; cls: string }> = {
  PENDING: { label: "Waiting for review", cls: "bg-amber-100 text-amber-800" },
  APPROVED: { label: "Approved", cls: "bg-emerald-100 text-emerald-800" },
  REJECTED: { label: "Rejected", cls: "bg-red-100 text-red-700" },
  RESUBMIT: { label: "New documents asked", cls: "bg-blue-100 text-blue-800" },
  CANCELLED: { label: "Withdrawn by vendor", cls: "bg-muted text-muted-foreground" },
}

type Action = "APPROVE" | "REJECT" | "RESUBMIT"
const ACTION_COPY: Record<Action, { title: string; button: string; help: string }> = {
  APPROVE: { title: "Approve the new name?", button: "Approve & change name", help: "The store name changes now everywhere customers see it. The old name stays on this request." },
  RESUBMIT: { title: "Ask for new documents?", button: "Ask for new documents", help: "The name stays as it is. Tell the vendor which document to send — they send a new request." },
  REJECT: { title: "Reject this name change?", button: "Reject", help: "The name stays as it is. Tell the vendor why." },
}

const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "")

export function NameChangeStatusBadge({ status }: { status: NameChangeStatus }) {
  const s = STATUS[status]
  return <Badge variant="outline" className={`border-0 ${s.cls}`}>{s.label}</Badge>
}

export function NameChangeCard({ r, compact = false }: { r: NameChangeRequest; compact?: boolean }) {
  const qc = useQueryClient()
  const [action, setAction] = useState<Action | null>(null)
  const [note, setNote] = useState("")
  const decide = useMutation({
    mutationFn: () => decideNameChange(r.id, { action: action as Action, note: note.trim() || undefined }),
    onSuccess: () => {
      toast.success(action === "APPROVE" ? `Store renamed to “${r.newName}”` : action === "REJECT" ? "Name change rejected" : "Vendor asked for new documents")
      setAction(null); setNote("")
      qc.invalidateQueries({ queryKey: ["vendor-name-changes"] })
      qc.invalidateQueries({ queryKey: ["kyc"] })
      qc.invalidateQueries({ queryKey: ["alerts"] })
    },
    onError: (e) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Could not save"),
  })
  const needsNote = action !== null && action !== "APPROVE"

  return (
    <div className="space-y-3 rounded-xl border p-4" data-testid="name-change-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-base">
            <span className="text-muted-foreground line-through decoration-1">{r.oldName}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="font-semibold">{r.newName}</span>
          </div>
          {!compact && (
            <p className="text-xs text-muted-foreground">
              {r.currentName && r.currentName !== r.oldName && r.status === "PENDING" ? `Store is now called “${r.currentName}” · ` : ""}
              {[r.vendorPhone, r.vendorEmail].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <NameChangeStatusBadge status={r.status} />
      </div>

      <div className="grid gap-1 text-sm">
        <p><span className="text-muted-foreground">Previous name:</span> <span className="font-medium">{r.oldName}</span></p>
        <p><span className="text-muted-foreground">New name:</span> <span className="font-medium">{r.newName}</span></p>
        {r.reason && <p><span className="text-muted-foreground">Reason:</span> {r.reason}</p>}
        <p className="text-xs text-muted-foreground">Sent {when(r.createdAt)}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {r.documents.length === 0 && <span className="text-xs text-muted-foreground">No documents</span>}
        {r.documents.map((d) => (
          <a key={d.index} href={d.url} target="_blank" rel="noreferrer" className="group flex items-center gap-2 rounded-lg border p-1.5 pr-3 text-xs hover:bg-muted">
            {d.type === "image"
              ? <img src={d.url} alt={d.label} className="h-12 w-12 rounded object-cover" />
              : <span className="flex h-12 w-12 items-center justify-center rounded bg-muted"><FileText className="h-5 w-5 text-muted-foreground" /></span>}
            <span className="font-medium group-hover:underline">{d.label}</span>
          </a>
        ))}
      </div>

      {r.status !== "PENDING" && r.status !== "CANCELLED" && (
        <p className="rounded-md bg-muted/60 px-3 py-2 text-xs">
          {STATUS[r.status].label}{r.reviewedBy ? ` by ${r.reviewedBy}` : ""}{r.reviewedAt ? ` · ${when(r.reviewedAt)}` : ""}
          {r.adminNote ? <><br />“{r.adminNote}”</> : null}
        </p>
      )}

      {r.status === "PENDING" && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setAction("APPROVE")}><Check className="mr-1.5 h-4 w-4" />Approve</Button>
          <Button size="sm" variant="outline" onClick={() => setAction("RESUBMIT")}><RotateCcw className="mr-1.5 h-4 w-4" />Ask for new documents</Button>
          <Button size="sm" variant="outline" className="text-red-600" onClick={() => setAction("REJECT")}><X className="mr-1.5 h-4 w-4" />Reject</Button>
        </div>
      )}

      <Dialog open={action !== null} onOpenChange={(o) => { if (!o && !decide.isPending) { setAction(null); setNote("") } }}>
        <DialogContent className="max-w-md">
          {action && (
            <>
              <DialogHeader>
                <DialogTitle>{ACTION_COPY[action].title}</DialogTitle>
                <DialogDescription>{ACTION_COPY[action].help}</DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                <span className="text-muted-foreground line-through">{r.oldName}</span><ArrowRight className="h-3.5 w-3.5" /><span className="font-semibold">{r.newName}</span>
              </div>
              <Textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
                placeholder={needsNote ? (action === "RESUBMIT" ? "e.g. The GST certificate is blurred — send a clear photo of the full page." : "e.g. The documents are in a different business name.") : "Note for the vendor (optional)"} />
              <DialogFooter>
                <Button variant="outline" disabled={decide.isPending} onClick={() => { setAction(null); setNote("") }}>Cancel</Button>
                <Button disabled={decide.isPending || (needsNote && note.trim().length < 3)} variant={action === "REJECT" ? "destructive" : "default"} onClick={() => decide.mutate()}>
                  {decide.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{ACTION_COPY[action].button}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** On a vendor's KYC sheet: its name changes (previous → new), waiting ones first, with the same actions. */
export function VendorNameChanges({ vendorId }: { vendorId: string }) {
  const q = useQuery({ queryKey: ["vendor-name-changes", "vendor", vendorId], queryFn: () => vendorNameChanges(vendorId) })
  const rows = q.data ?? []
  if (!rows.length) return null
  return (
    <div className="space-y-2" data-testid="vendor-name-changes">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Store name changes</p>
      {rows.slice(0, 5).map((r) => <NameChangeCard key={r.id} r={r} compact />)}
    </div>
  )
}
