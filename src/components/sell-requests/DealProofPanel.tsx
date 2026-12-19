"use client"

import { useState } from "react"
import { Banknote, Check, Clock, IdCard, Play, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { cn, formatMoney } from "@/lib/utils"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { evidenceApi, mediaSrc, type EvidenceMedia, type EvidenceStage, type RequestKind, type SellRequest } from "@/services/sell-requests.service"
import { STAGE_LABEL } from "./EvidenceSection"
import { fmtDateTime as fmtDt } from "./sell-request-ui"

const fmtDateTime = (iso: string | null | undefined) => (iso ? fmtDt(iso) : "")

const DOC_STAGES: EvidenceStage[] = ["SELLER_ID", "SELLER_ID_BACK", "SELLER_SELFIE", "SELLER_INVOICE"]
const VENDOR_STAGES: EvidenceStage[] = ["PICKUP_INSPECTION", "TECHNICIAN_QC", "FINAL_QC"]
const PAY_STAGES: EvidenceStage[] = ["PAYMENT_PROOF", "HANDOVER_SELFIE"]
const ID_TYPE: Record<string, string> = { AADHAAR: "Aadhaar", PAN: "PAN card", DRIVING_LICENCE: "Driving licence", DRIVING_LICENSE: "Driving licence", VOTER_ID: "Voter ID", PASSPORT: "Passport" }
const QC_LABEL: Record<string, string> = { NOT_STARTED: "Not inspected yet", AWAITING_EVIDENCE: "Waiting for photos", EVIDENCE_UPLOADED: "Photos uploaded", INSPECTION_PENDING: "Inspection pending", INSPECTION_COMPLETE: "Inspection done", PASSED: "Passed", RECHECK: "Recheck needed", FAILED: "Failed" }

function Step({ n, title, done, sub, children }: { n: number; title: string; done: boolean; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative pl-9">
      <span className={cn("absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
        done ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground")}>
        {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : n}
      </span>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <p className="text-sm font-semibold">{title}</p>
        <p className={cn("text-xs", done ? "text-emerald-700" : "text-muted-foreground")}>{sub}</p>
      </div>
      <div className="mt-2 space-y-2">{children}</div>
    </div>
  )
}

/**
 * The whole sell deal in proof: the seller's documents, the buyer vendor's inspection photos,
 * and the payment (method, UTR, payment photo). Every file opens full size.
 */
export function DealProofPanel({ r, kind }: { r: SellRequest; kind: RequestKind }) {
  const media = r.media ?? []
  const j = r.journey
  const [view, setView] = useState<{ m: EvidenceMedia; src: string } | null>(null)
  const [retried, setRetried] = useState(false)
  const open = (m: EvidenceMedia) => { setRetried(false); setView({ m, src: mediaSrc(m.url) }) }
  const onMediaError = async () => {
    if (!view || retried) return toast.error("This file could not be loaded")
    setRetried(true)
    try { const fresh = await evidenceApi(kind).link(view.m.id); setView({ m: fresh, src: mediaSrc(fresh.url) }) } catch { toast.error("This file could not be loaded") }
  }

  const of = (stages: EvidenceStage[]) => media.filter((m) => stages.includes(m.stage))
  const docs = of(DOC_STAGES)
  const vendorProof = of(VENDOR_STAGES)
  const payProof = of(PAY_STAGES)
  const sid = j?.sellerId
  const deal = j?.deal
  const payout = j?.payout
  const qc = j?.inspection ?? (r.qc ? { status: r.qc.status } : null)
  const paid = Boolean(deal?.completedAt) || payout?.status === "PAID"
  const qcDone = qc?.status === "PASSED" || qc?.status === "INSPECTION_COMPLETE" || paid

  const Grid = ({ list, stages }: { list: EvidenceMedia[]; stages: EvidenceStage[] }) => (
    <div className="flex flex-wrap gap-3">
      {stages.map((s) => list.filter((m) => m.stage === s)).filter((l) => l.length).map((l) => (
        <div key={l[0].stage}>
          <p className="mb-1 text-[11px] font-medium text-muted-foreground">{STAGE_LABEL[l[0].stage]}</p>
          <div className="flex flex-wrap gap-1.5">
            {l.map((m) => (
              <button key={m.id} type="button" onClick={() => open(m)} aria-label={`Open ${STAGE_LABEL[m.stage]}`}
                className="relative h-20 w-20 overflow-hidden rounded-lg border bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                {m.mediaType === "IMAGE" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaSrc(m.url)} alt={STAGE_LABEL[m.stage]} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <>
                    <video src={mediaSrc(m.url)} preload="metadata" muted className="h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30"><Play className="h-5 w-5 fill-white text-white" aria-hidden /></span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
  const Empty = ({ children }: { children: React.ReactNode }) => <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" aria-hidden />{children}</p>
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-3 text-xs"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>

  return (
    <section aria-label="Deal proof" className="space-y-4 rounded-lg border p-3">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden />
        <h3 className="text-sm font-semibold">Deal proof</h3>
        <span className="text-xs text-muted-foreground">customer documents → vendor proof → payment</span>
      </div>

      <Step n={1} title="Customer documents" done={Boolean(sid?.submitted) || docs.length > 0}
        sub={sid?.submitted ? `Submitted ${fmtDateTime(sid.submittedAt)}` : sid?.required ? "Waiting for the seller" : "Not needed yet (no accepted offer)"}>
        {sid?.type && <p className="flex items-center gap-1.5 text-xs"><IdCard className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />ID type: <b>{ID_TYPE[sid.type] ?? sid.type.replace(/_/g, " ")}</b></p>}
        {docs.length ? <Grid list={docs} stages={DOC_STAGES} /> : <Empty>No ID, selfie or bill uploaded yet.</Empty>}
      </Step>

      <Step n={2} title="Vendor proof (inspection)" done={qcDone}
        sub={qc ? QC_LABEL[qc.status] ?? qc.status.replace(/_/g, " ").toLowerCase() : "Not inspected yet"}>
        {r.assignedVendor && <Row k="Buyer vendor" v={r.assignedVendor} />}
        {j?.inspection?.finalValuation != null && <Row k="Price after inspection" v={formatMoney(j.inspection.finalValuation)} />}
        {j?.inspection?.originalPrice != null && j.inspection.finalValuation != null && j.inspection.finalValuation !== j.inspection.originalPrice && (
          <Row k="Customer decision" v={(j.inspection.customerDecision ?? "").replace(/_/g, " ").toLowerCase() || "—"} />
        )}
        {vendorProof.length ? <Grid list={vendorProof} stages={VENDOR_STAGES} /> : <Empty>No inspection photos from the vendor yet.</Empty>}
      </Step>

      <Step n={3} title="Payment to seller" done={paid}
        sub={paid ? `Paid ${fmtDateTime(deal?.completedAt ?? payout?.paidAt ?? null)}` : "Not paid yet"}>
        {deal ? (
          <div className="space-y-1 rounded-md bg-muted/40 p-2">
            <Row k="Method" v={deal.method ? deal.method.replace(/_/g, " ") : "—"} />
            {deal.reference && <Row k="UTR / reference" v={<span className="font-mono">{deal.reference}</span>} />}
            <Row k="Amount" v={deal.amount != null ? formatMoney(deal.amount) : deal.amountDue != null ? `${formatMoney(deal.amountDue)} due` : "—"} />
            {deal.sellerUpi && <Row k="Seller UPI" v={deal.sellerUpi} />}
          </div>
        ) : payout ? (
          <div className="space-y-1 rounded-md bg-muted/40 p-2">
            <Row k="Method" v={payout.method ?? "—"} />
            {payout.reference && <Row k="Reference" v={<span className="font-mono">{payout.reference}</span>} />}
            {payout.amount != null && <Row k="Amount" v={formatMoney(payout.amount)} />}
            <Row k="Status" v={payout.status.toLowerCase()} />
          </div>
        ) : null}
        {payProof.length ? <Grid list={payProof} stages={PAY_STAGES} /> : <Empty>No payment photo yet.</Empty>}
        {paid && <p className="flex items-center gap-1.5 text-xs text-emerald-700"><Banknote className="h-3.5 w-3.5" aria-hidden />Seller has been paid.</p>}
      </Step>

      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null) }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{view && STAGE_LABEL[view.m.stage]}</DialogTitle>
            <DialogDescription>{view && <>Added by {view.m.uploadedByRole.toLowerCase()} · {fmtDateTime(view.m.uploadedAt)}</>}</DialogDescription>
          </DialogHeader>
          {view && (view.m.mediaType === "IMAGE" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={view.src} alt={STAGE_LABEL[view.m.stage]} onError={onMediaError} className="max-h-[70vh] w-full rounded-lg object-contain" />
          ) : (
            <video key={view.src} src={view.src} controls preload="metadata" onError={onMediaError} className="max-h-[70vh] w-full rounded-lg bg-black" />
          ))}
        </DialogContent>
      </Dialog>
    </section>
  )
}
