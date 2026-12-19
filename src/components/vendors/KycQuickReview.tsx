"use client"

/**
 * Quick KYC review — a pop-up over the vendor list (no page change): the vendor's documents shown inline
 * (images and PDFs), with a green Approve and a red Reject at the bottom. Approve verifies the pending
 * documents, approves the vendor and (optionally) makes the store live in one click.
 */

import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { CheckCircle2, ExternalLink, FileText, Loader2, MapPin, MessageSquareWarning, Pencil, Store, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useKycDetail } from "@/hooks/useKyc"
import { kycApi } from "@/services/kyc.admin.service"
import { cn } from "@/lib/utils"
import { googleMapsUrl, joinAddress, osmEmbedUrl, pickPin } from "@/lib/kyc-location"
import { VendorStatusBadge } from "./KycSheet"
import { DocumentEditDialog } from "./DocumentEditDialog"
import { VendorActiveSwitch } from "./VendorActiveSwitch"
import { useKycActions } from "@/hooks/useKyc"

const DOC_LABEL: Record<string, string> = {
  GSTIN_CERTIFICATE: "GST certificate", PAN_CARD: "PAN card", AADHAAR_FRONT: "Aadhaar card (front)", AADHAAR_BACK: "Aadhaar card (back)", BANK_CANCELLED_CHEQUE: "Cancelled cheque", UDYAM_CERTIFICATE: "Udyam certificate", TRADE_LICENSE: "Trade licence", FSSAI_LICENSE: "FSSAI licence", OTHER: "Other",
}
const DOT: Record<string, string> = { PENDING: "bg-amber-500", VERIFIED: "bg-emerald-500", REJECTED: "bg-red-500", EXPIRED: "bg-slate-400" }
const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Something went wrong"

const isPdf = (u: string | null, key: string) => /\.pdf(\?|$)/i.test(u ?? "") || /\.pdf$/i.test(key ?? "")

export function KycQuickReview({ id, onClose, onOpenFull }: { id: string | null; onClose: () => void; onOpenFull: (id: string) => void }) {
  const qc = useQueryClient()
  const { data, isLoading } = useKycDetail(id)
  const [active, setActive] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<"ACTIVATE" | "APPROVE" | "REQUEST_CORRECTION" | "REJECT" | null>(null)
  const [reason, setReason] = useState("")
  const [zoom, setZoom] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { reviewDoc } = useKycActions(id ?? "")
  const [editing, setEditing] = useState(false)
  const [docRejecting, setDocRejecting] = useState(false)
  const [docReason, setDocReason] = useState("")

  useEffect(() => { setActive(null); setConfirm(null); setReason(""); setZoom(null); setEditing(false); setDocRejecting(false); setDocReason("") }, [id])

  const v = data?.vendor
  const p = data?.profile
  const docs = data?.documents ?? []
  const doc = docs.find((d) => d.id === active) ?? docs[0]
  const reviewable = Boolean(v && ["KYC_SUBMITTED", "UNDER_REVIEW", "CORRECTION_REQUIRED"].includes(v.status))
  const badDocs = docs.filter((d) => d.status === "REJECTED" || d.status === "EXPIRED")
  const blocked = docs.length === 0 ? "No documents uploaded yet." : badDocs.length ? `${badDocs.length} document(s) are rejected/expired — open full details to handle them.` : ""

  const refresh = () => { qc.invalidateQueries({ queryKey: ["kyc"] }); qc.invalidateQueries({ queryKey: ["marketplace-summary"] }); qc.invalidateQueries({ queryKey: ["alerts"] }) }

  const allowedSet = new Set((data?.allowedActions ?? []).map((a) => a.action))
  const canApprove = allowedSet.has("APPROVE")
  const canActivate = canApprove || allowedSet.has("ACTIVATE")
  const canCorrect = allowedSet.has("REQUEST_CORRECTION")
  const canReject = allowedSet.has("REJECT")
  const noteRequired = confirm === "REQUEST_CORRECTION" || confirm === "REJECT"

  const run = async () => {
    if (!id || !confirm || (noteRequired && !reason.trim())) return
    setBusy(true)
    try {
      if (confirm === "ACTIVATE" || confirm === "APPROVE") {
        for (const d of docs) if (d.status === "PENDING") await kycApi.reviewDoc(id, d.id, { status: "VERIFIED" })
        if (confirm === "ACTIVATE") await kycApi.setActive(id, true, reason.trim() || undefined)
        else await kycApi.review(id, { action: "APPROVE", comments: reason.trim() || undefined })
        toast.success(confirm === "ACTIVATE" ? "Vendor approved and store is live" : "Vendor approved")
      } else {
        await kycApi.review(id, { action: confirm, comments: reason.trim() })
        toast.success(confirm === "REJECT" ? "Application rejected" : "Sent back to the vendor for correction")
      }
      refresh()
      onClose()
    } catch (e) {
      toast.error(errMsg(e))
      refresh()
    } finally { setBusy(false) }
  }

  const shops = data?.shops ?? []
  const pin = pickPin({ lat: p?.latitude, lng: p?.longitude }, ...shops.map((s) => ({ lat: s.lat, lng: s.lng })))
  const addressLine = joinAddress(p?.address_line1, p?.address_line2, p?.city, p?.state, p?.pincode)
  const shopAddress = shops[0] ? joinAddress(shops[0].address_line1, shops[0].address_line2, shops[0].city, shops[0].state, shops[0].pincode) : ""
  const fullAddress = addressLine || shopAddress
  const confirmCopy = {
    ACTIVATE: { title: "Approve and activate?", body: "Verifies the pending documents, approves the vendor and makes the store live right now.", cta: "Approve & activate", cls: "bg-emerald-600 text-white hover:bg-emerald-700" },
    APPROVE: { title: "Approve only?", body: "Verifies the pending documents and approves the vendor. The store stays off until you activate it.", cta: "Approve", cls: "bg-emerald-600 text-white hover:bg-emerald-700" },
    REQUEST_CORRECTION: { title: "Ask the vendor to correct?", body: "The vendor sees your note and can fix and resubmit.", cta: "Send back", cls: "bg-amber-600 text-white hover:bg-amber-700" },
    REJECT: { title: "Reject this vendor?", body: "The application is rejected and the vendor sees your note.", cta: "Reject", cls: "bg-red-600 text-white hover:bg-red-700" },
  } as const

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
            <div className="flex shrink-0 gap-2 overflow-auto border-b p-3 md:w-72 md:flex-col md:border-b-0 md:border-r">
              <div className="min-w-64 space-y-2 rounded-lg border bg-muted/30 p-3 text-sm md:min-w-0" data-testid="kyc-business-card">
                <div className="flex items-start gap-2"><Store className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    {shops.length ? shops.map((s) => <p key={s.id} className="truncate font-semibold" data-testid="kyc-shop-name">{s.name}</p>) : <p className="font-semibold text-muted-foreground">No shop created yet</p>}
                    {p?.legal_name && <p className="truncate text-xs text-muted-foreground">Legal name: {p.legal_name}</p>}
                  </div></div>
                <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-xs" data-testid="kyc-address">{fullAddress || "No address provided"}</p></div>
                {pin ? (
                  <iframe title="Shop location" src={osmEmbedUrl(pin)} loading="lazy" className="h-40 w-full rounded-md border bg-white" data-testid="kyc-map" />
                ) : (
                  <p className="rounded-md border border-dashed bg-white p-2 text-xs text-amber-700" data-testid="kyc-no-pin">No location pinned</p>
                )}
                {(pin || fullAddress) && (
                  <a href={googleMapsUrl(pin, fullAddress)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><ExternalLink className="h-3 w-3" />Open in Google Maps</a>
                )}
              </div>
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
                <img key={doc.id} src={doc.file_url} alt={DOC_LABEL[doc.document_type] ?? "Document"} onClick={() => setZoom(doc.file_url)} title="Click to zoom" className="max-h-full max-w-full cursor-zoom-in rounded-lg border bg-white object-contain" />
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">Status: <VendorStatusBadge status={v!.status} /></span>
                <div className="flex flex-wrap items-center gap-2">
                  {blocked && <span className="max-w-xs text-xs text-amber-700">{blocked}</span>}
                  <Button className="bg-red-600 text-white hover:bg-red-700" disabled={busy || !canReject} onClick={() => { setConfirm("REJECT"); setReason("") }} data-testid="kyc-reject"><XCircle className="mr-1.5 h-4 w-4" />Reject</Button>
                  <Button className="bg-amber-600 text-white hover:bg-amber-700" disabled={busy || !canCorrect} onClick={() => { setConfirm("REQUEST_CORRECTION"); setReason("") }} data-testid="kyc-correction"><MessageSquareWarning className="mr-1.5 h-4 w-4" />Request correction</Button>
                  <Button variant="outline" disabled={busy || !canApprove || Boolean(blocked)} onClick={() => { setConfirm("APPROVE"); setReason("") }} data-testid="kyc-approve"><CheckCircle2 className="mr-1.5 h-4 w-4" />Approve only</Button>
                  <Button className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={busy || !canActivate || Boolean(blocked)} onClick={() => { setConfirm("ACTIVATE"); setReason("") }} data-testid="kyc-approve-activate"><CheckCircle2 className="mr-1.5 h-4 w-4" />Approve &amp; activate</Button>
                </div>
              </div>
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

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && !busy && setConfirm(null)}>
        <DialogContent className="sm:max-w-md" data-testid="kyc-confirm">
          <DialogHeader><DialogTitle>{confirm ? confirmCopy[confirm].title : ""}</DialogTitle><DialogDescription>{confirm ? confirmCopy[confirm].body : ""}</DialogDescription></DialogHeader>
          {confirm && (noteRequired || confirm === "ACTIVATE" || confirm === "APPROVE") && (
            <Textarea rows={2} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={noteRequired ? "Note (required) — the vendor will see this" : "Note (optional)"} />
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => setConfirm(null)}>Cancel</Button>
            <Button className={confirm ? confirmCopy[confirm].cls : ""} disabled={busy || (noteRequired && !reason.trim())} onClick={run} data-testid="kyc-confirm-go">
              {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}{confirm ? confirmCopy[confirm].cta : ""}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(zoom)} onOpenChange={(o) => !o && setZoom(null)}>
        <DialogContent className="flex max-h-[95vh] w-full items-center justify-center bg-black/90 p-2 sm:max-w-6xl">
          <DialogTitle className="sr-only">Document photo</DialogTitle>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {zoom && <img src={zoom} alt="Document" className="max-h-[90vh] max-w-full object-contain" />}
        </DialogContent>
      </Dialog>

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
