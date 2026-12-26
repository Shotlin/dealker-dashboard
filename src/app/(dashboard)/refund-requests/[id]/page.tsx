"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowLeft, ChevronDown } from "lucide-react"
import { DisputeFor } from "@/components/disputes/DisputeSays"
import { QcBlock } from "@/components/order-page/ReturnJourneyPanel"
import { AddProofDialog } from "@/components/refund-case/AddProofDialog"
import { BothChats } from "@/components/refund-case/CaseChat"
import { CaseSidebar } from "@/components/refund-case/CaseSidebar"
import { DecideTab } from "@/components/refund-case/DecideTab"
import { LogCallDialog, NoteDialog } from "@/components/refund-case/LogCallDialog"
import { NextStep } from "@/components/refund-case/NextStep"
import { ProofTab } from "@/components/refund-case/ProofTab"
import { ReturnSteps, StepBadge } from "@/components/refund-case/ReturnSteps"
import { SummaryTab } from "@/components/refund-case/SummaryTab"
import { TalksTab } from "@/components/refund-case/TalksTab"
import { TimelineTab } from "@/components/refund-case/TimelineTab"
import { fmtDate, inr } from "@/components/refund-case/meta"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useRefundCase } from "@/hooks/useRefundCase"
import { useReturnJourney } from "@/hooks/useReturnJourney"
import type { Party, RefundCase } from "@/types/refund-case.types"

/** Everything that is not needed for a normal return, closed until someone wants it. */
function MoreDetails({ c }: { c: RefundCase }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState("proof")
  const [proofSide, setProofSide] = useState<Party | null>(null)
  const [callOpen, setCallOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const journey = useReturnJourney(c.request.id)
  const pending = c.request.status === "PENDING" && c.flow.step !== "REFUNDING"
  const tabs: [string, string][] = [
    ["proof", `Photos and proof (${c.evidence.length})`], ["order", "Order"], ["check", "Check the item"], ["calls", "Calls and notes"], ["timeline", "Timeline"], ["findings", "Checklist"],
  ]
  return (
    <section className="rounded-xl border bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold">
        More details <span className="flex items-center gap-2 font-normal text-muted-foreground">Photos, order, calls, timeline<ChevronDown className={open ? "h-4 w-4 rotate-180" : "h-4 w-4"} /></span>
      </button>
      {open && (
        <div className="grid gap-5 border-t p-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Tabs value={tab} onValueChange={setTab} className="min-w-0">
            <TabsList className="mb-4 h-auto w-full justify-start gap-1 overflow-x-auto">{tabs.map(([k, l]) => <TabsTrigger key={k} value={k} className="py-1.5">{l}</TabsTrigger>)}</TabsList>
            <TabsContent value="proof" className="mt-0"><ProofTab c={c} onAdd={setProofSide} /></TabsContent>
            <TabsContent value="order" className="mt-0"><SummaryTab c={c} /></TabsContent>
            <TabsContent value="check" className="mt-0">{journey.data ? <QcBlock refundId={c.request.id} journey={journey.data} open={pending} originalPrice={c.request.claimed_amount} /> : <Skeleton className="h-40" />}</TabsContent>
            <TabsContent value="calls" className="mt-0"><TalksTab c={c} onCall={() => setCallOpen(true)} onNote={() => setNoteOpen(true)} /></TabsContent>
            <TabsContent value="timeline" className="mt-0"><TimelineTab c={c} /></TabsContent>
            <TabsContent value="findings" className="mt-0"><DecideTab c={c} onGoTab={(t) => setTab(t === "talks" ? "calls" : t === "summary" ? "order" : t)} /></TabsContent>
          </Tabs>
          <aside><CaseSidebar c={c} onAddProof={() => setProofSide("CUSTOMER")} onLogCall={() => setCallOpen(true)} onAddNote={() => setNoteOpen(true)} /></aside>
        </div>
      )}
      <LogCallDialog c={c} open={callOpen} onOpenChange={setCallOpen} key={callOpen ? "call-open" : "call-closed"} />
      <NoteDialog caseId={c.request.id} open={noteOpen} onOpenChange={setNoteOpen} />
      <AddProofDialog caseId={c.request.id} open={proofSide !== null} onOpenChange={(o) => !o && setProofSide(null)} defaultSide={proofSide ?? "CUSTOMER"} key={proofSide ?? "proof-closed"} />
    </section>
  )
}

export default function RefundCasePage({ params }: { params: { id: string } }) {
  const { data: c, isLoading, isError } = useRefundCase(params.id)

  if (isLoading) return <div className="mx-auto max-w-[1200px] space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-24" /><Skeleton className="h-96" /></div>
  if (isError || !c) return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="text-lg font-semibold">We couldn’t find this return</p>
      <p className="mb-4 text-sm text-muted-foreground">It may have been removed, or the link is wrong.</p>
      <Button asChild><Link href="/disputes">Back to disputes</Link></Button>
    </div>
  )

  // The dashboard can be online before the server is updated. On the old server "approve" sends money at once,
  // so no buttons are shown until the new steps are there.
  if (!c.flow) return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="text-lg font-semibold">The server needs its update first</p>
      <p className="mb-4 text-sm text-muted-foreground">This page works after the newest backend is deployed. No refund was changed.</p>
      <Button asChild><Link href="/disputes">Back to disputes</Link></Button>
    </div>
  )

  const r = c.request
  const items = c.products.filter((p) => p.disputed)
  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-5">
      <div className="space-y-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2"><Link href="/disputes"><ArrowLeft className="mr-1.5 h-4 w-4" />All disputes</Link></Button>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Return of {items.length === 1 ? items[0].name : items.length ? `${items.length} items` : "the order"}</h1>
          <StepBadge step={c.flow.step} />
        </div>
        <p className="text-sm text-muted-foreground"><Link href={`/orders/${r.order.id}`} className="underline">Order {r.order.number}</Link> · asked on {fmtDate(r.created_at)} · refund {inr(c.flow.money.amount)}</p>
      </div>
      <div className="rounded-xl border bg-card p-5"><ReturnSteps step={c.flow.step} /></div>
      <NextStep c={c} />
      <DisputeFor type="refund_request" id={r.id} />
      <BothChats c={c} />
      <MoreDetails c={c} />
    </div>
  )
}
