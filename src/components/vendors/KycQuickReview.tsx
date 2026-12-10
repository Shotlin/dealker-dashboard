"use client"

/**
 * Quick KYC review — a pop-up over the vendor list (no page change): the vendor's documents shown inline
 * (images and PDFs), with a green Approve and a red Reject at the bottom. Approve verifies the pending
 * documents, approves the vendor and (optionally) makes the store live in one click.
 */

import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { CheckCircle2, ExternalLink, FileText, Loader2, Pencil, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useKycDetail } from "@/hooks/useKyc"
import { kycApi } from "@/services/kyc.admin.service"
import { cn } from "@/lib/utils"
import { VendorStatusBadge } from "./KycSheet"
import { DocumentEditDialog } from "./DocumentEditDialog"
import { VendorActiveSwitch } from "./VendorActiveSwitch"
import { useKycActions } from "@/hooks/useKyc"

const DOC_LABEL: Record<string, string> = {
  GSTIN_CERTIFICATE: "GST certificate", PAN_CARD: "PAN card", BANK_CANCELLED_CHEQUE: "Cancelled cheque", UDYAM_CERTIFICATE: "Udyam certificate", TRADE_LICENSE: "Trade licence", FSSAI_LICENSE: "FSSAI licence", OTHER: "Other",
}
const DOT: Record<string, string> = { PENDING: "bg-amber-500", VERIFIED: "bg-emerald-500", REJECTED: "bg-red-500", EXPIRED: "bg-slate-400" }
const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Something went wrong"

const isPdf = (u: string | null, key: string) => /\.pdf(\?|$)/i.test(u ?? "") || /\.pdf$/i.test(key ?? "")

export function KycQuickReview({ id, onClose, onOpenFull }: { id: string | null; onClose: () => void; onOpenFull: (id: string) => void }) {
  const qc = useQueryClient()
  const { data, isLoading } = useKycDetail(id)
  const [active, setActive] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState("")
  const [makeLive, setMakeLive] = useState(true)
  const [busy, setBusy] = useState(false)
  const { reviewDoc } = useKycActions(id ?? "")
  const [editing, setEditing] = useState(false)
  const [docRejecting, setDocRejecting] = useState(false)
  const [docReason, setDocReason] = useState("")

  useEffect(() => { setActive(null); setRejecting(false); setReason(""); setMakeLive(true); setEditing(false); setDocRejecting(false); setDocReason("") }, [id])

  const v = data?.vendor
  const p = data?.profile
  const docs = data?.documents ?? []
  const doc = docs.find((d) => d.id === active) ?? docs[0]
  const reviewable = Boolean(v && ["KYC_SUBMITTED", "UNDER_REVIEW", "CORRECTION_REQUIRED"].includes(v.status))
  const badDocs = docs.filter((d) => d.status === "REJECTED" || d.status === "EXPIRED")
  const blocked = docs.length === 0 ? "No documents uploaded yet." : badDocs.length ? `${badDocs.length} document(s) are rejected/expired — open full details to handle them.` : ""

  const refresh = () => { qc.invalidateQueries({ queryKey: ["kyc"] }); qc.invalidateQueries({ queryKey: ["marketplace-summary"] }); qc.invalidateQueries({ queryKey: ["alerts"] }) }

  const approve = async () => {
    if (!id) return
    setBusy(true)
    try {
      for (const d of docs) if (d.status === "PENDING") await kycApi.reviewDoc(id, d.id, { status: "VERIFIED" })
      await kycApi.review(id, { action: "APPROVE" })
      if (makeLive) await kycApi.review(id, { action: "ACTIVATE" })
      toast.success(makeLive ? "Vendor approved and store is live" : "Vendor approved")
      refresh()
      onClose()
    } catch (e) {
      toast.error(errMsg(e))
      refresh()
    } finally { setBusy(false) }
  }

  const reject = async () => {
    if (!id || !reason.trim()) return
    setBusy(true)
    try {
      await kycApi.review(id, { action: "REJECT", comments: reason.trim() })
      toast.success("Application rejected")
      refresh()
      onClose()
    } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }

  return (
    <Dialog open={Boolean(id)} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="flex h-[90vh] max-h-[90vh] w-full flex-col gap-0 p-0 sm:max-w-5xl" data-testid="kyc-quick-review">
        <DialogHeader className="space-y-1 border-b px-5 py-4 text-left">
          <div className="flex items-start justify-between gap-3 pr-8">
            <DialogTitle className="flex items-center gap-2 text-lg">{v?.name ?? "Vendor"}{v && <VendorStatusBadge status={v.status} />}</DialogTitle>
            {v && <VendorActiveSwitch vendorId={v.id} status={v.status} isActive={v.is_active} />}
          </div>
          <DialogDescription className="text-xs">
            {p?.legal_name ? `${p.legal_name} · ` : ""}{[p?.gstin && `GSTIN ${p.gstin}`, p?.pan_number && `PAN ${p.pan_number}`, p?.udyam_number && `Udyam ${p.udyam_number}`, [p?.city, p?.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "No business details provided"}
            {v && <> · {v.phone}</>}
          </DialogDescription>
        </DialogHeader>

        {isLoading || !data ? (
          <div className="space-y-3 p-5"><Skeleton className="h-10" /><Skeleton className="h-64" /></div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <div className="flex shrink-0 gap-2 overflow-auto border-b p-3 md:w-56 md:flex-col md:border-b-0 md:border-r">
              {docs.length === 0 && <p className="p-3 text-sm text-muted-foreground">No documents uploaded.</p>}
              {docs.map((d) => (
                <button key={d.id} type="button" onClick={() => setActive(d.id)} data-testid="kyc-doc-tab"
                  className={cn("flex min-w-40 items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors md:min-w-0", doc?.id === d.id ? "border-primary bg-primary/5" : "hover:bg-muted")}>
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", DOT[d.status])} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{DOC_LABEL[d.document_type] ?? d.document_type}</span>
                    {d.document_number && <span className="block truncate text-[11px] text-muted-foreground">{d.document_number}</span>}</span>
                </button>
              ))}
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/40 p-3">
              {!doc ? (
                <div className="text-center text-sm text-muted-foreground"><FileText className="mx-auto mb-2 h-8 w-8 opacity-40" />Nothing to show</div>
              ) : !doc.file_url ? (
                <p className="text-sm text-muted-foreground">This document has no file.</p>
              ) : isPdf(doc.file_url, doc.file_key) ? (
                <iframe key={doc.id} src={doc.file_url} title={DOC_LABEL[doc.document_type] ?? "Document"} className="h-full w-full rounded-lg border bg-white" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={doc.id} src={doc.file_url} alt={DOC_LABEL[doc.document_type] ?? "Document"} className="max-h-full max-w-full rounded-lg border bg-white object-contain" />
              )}
            </div>
          </div>
        )}

        {data && doc && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-white px-4 py-3" data-testid="kyc-doc-actions">
            <div className="space-y-0.5 text-xs text-muted-foreground">
              <p><span className="font-medium text-foreground">{DOC_LABEL[doc.document_type] ?? doc.document_type}</span> · sent {new Date(doc.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
              <p>
                {doc.status === "VERIFIED" ? <span className="text-emerald-700">Verified{doc.reviewed_by_name ? ` by ${doc.reviewed_by_name}` : ""}{doc.reviewed_at ? ` · ${new Date(doc.reviewed_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}</span>
                  : doc.status === "REJECTED" ? <span className="text-red-600">Rejected{doc.rejection_reason ? `: ${doc.rejection_reason}` : ""}</span>
                  : "Not verified yet"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={reviewDoc.isPending || doc.status === "VERIFIED"} onClick={() => reviewDoc.mutate({ docId: doc.id, status: "VERIFIED" })} data-testid="kyc-doc-approve">
                <CheckCircle2 className="mr-1.5 h-4 w-4" />Approve
              </Button>
              <Button variant="outline" disabled={reviewDoc.isPending} onClick={() => setEditing(true)} data-testid="kyc-doc-edit"><Pencil className="mr-1.5 h-4 w-4" />Edit</Button>
              <Button className="bg-red-600 text-white hover:bg-red-700" disabled={reviewDoc.isPending || doc.status === "REJECTED"} onClick={() => { setDocRejecting(true); setDocReason("") }} data-testid="kyc-doc-reject">
                <XCircle className="mr-1.5 h-4 w-4" />Reject
              </Button>
            </div>
          </div>
        )}

        {data && (
          <div className="space-y-3 border-t bg-white p-4">
            {doc?.file_url && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{doc.rejection_reason ? `Earlier rejection: ${doc.rejection_reason}` : "Check the details match the business above."}</span>
                <span className="flex items-center gap-3">
                  <a href={doc.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><ExternalLink className="h-3 w-3" />Open in new tab</a>
                  <button type="button" className="text-primary hover:underline" onClick={() => id && onOpenFull(id)}>Full details</button>
                </span>
              </div>
            )}
            {reviewable ? (
              rejecting ? (
                <div className="space-y-2">
                  <Textarea rows={2} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejecting — the vendor will see this" />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" disabled={busy} onClick={() => setRejecting(false)}>Back</Button>
                    <Button className="bg-red-600 text-white hover:bg-red-700" disabled={busy || !reason.trim()} onClick={reject} data-testid="kyc-confirm-reject">
                      {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <XCircle className="mr-1.5 h-4 w-4" />}Confirm reject
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <input type="checkbox" className="h-4 w-4" checked={makeLive} onChange={(e) => setMakeLive(e.target.checked)} />Make the store live as well
                  </label>
                  <div className="flex items-center gap-2">
                    {blocked && <span className="max-w-xs text-xs text-amber-700">{blocked}</span>}
                    <Button className="bg-red-600 text-white hover:bg-red-700" disabled={busy} onClick={() => setRejecting(true)} data-testid="kyc-reject"><XCircle className="mr-1.5 h-4 w-4" />Reject vendor</Button>
                    <Button className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={busy || Boolean(blocked)} onClick={approve} data-testid="kyc-approve">
                      {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1.5 h-4 w-4" />}Approve vendor
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>This vendor is not waiting for review.</span>
                <Button variant="outline" size="sm" onClick={() => id && onOpenFull(id)}>Open full details</Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>

      <DocumentEditDialog vendorId={id ?? ""} doc={editing ? doc ?? null : null} label={doc ? (DOC_LABEL[doc.document_type] ?? doc.document_type) : "document"} onClose={() => setEditing(false)} />

      <Dialog open={docRejecting} onOpenChange={(o) => !o && setDocRejecting(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Reject {doc ? (DOC_LABEL[doc.document_type] ?? "document") : "document"}</DialogTitle><DialogDescription>The vendor sees this reason and can upload a new file.</DialogDescription></DialogHeader>
          <Textarea rows={3} value={docReason} onChange={(e) => setDocReason(e.target.value)} placeholder="e.g. Image is blurry — please upload a clear scan" />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDocRejecting(false)}>Cancel</Button>
            <Button variant="destructive" disabled={!docReason.trim() || reviewDoc.isPending} data-testid="kyc-doc-reject-confirm"
              onClick={() => doc && reviewDoc.mutate({ docId: doc.id, status: "REJECTED", reason: docReason.trim() }, { onSuccess: () => setDocRejecting(false) })}>Reject document</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
