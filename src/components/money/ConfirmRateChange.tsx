"use client"

/**
 * "Approve & save" step for any commission / fee change: shows what changes (old → new) and that it applies from
 * the next order or deal — orders and deals already placed keep the rate they were placed with.
 */

import { ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface RateChangeRow {
  label: string
  before: string
  after: string
}

export function ConfirmRateChange({
  open, title, rows, note, pending, onCancel, onConfirm,
}: {
  open: boolean
  title: string
  rows: RateChangeRow[]
  note?: string
  pending?: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const changed = rows.filter((r) => r.before !== r.after)
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !pending) onCancel() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Check the change, then approve it.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2" data-testid="rate-change-rows">
          {(changed.length ? changed : rows).map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
              <span className="text-muted-foreground">{r.label}</span>
              <span className="flex items-center gap-2 font-medium tabular-nums">
                <span className="text-muted-foreground line-through">{r.before}</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{r.after}</span>
              </span>
            </div>
          ))}
          {!changed.length && <p className="text-xs text-muted-foreground">Nothing changed.</p>}
        </div>
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {note ?? "Applies from the next order. Orders already placed keep the commission they were placed with."}
        </p>
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={onCancel}>Cancel</Button>
          <Button disabled={pending || !changed.length} onClick={onConfirm}>
            {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Approve &amp; save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** "5%" / "₹20" / "—" */
export const pctText = (v: unknown) => (v === "" || v == null || !Number.isFinite(Number(v)) ? "—" : `${Number(v)}%`)
export const inrText = (v: unknown) => (v === "" || v == null || !Number.isFinite(Number(v)) ? "—" : `₹${Number(v)}`)
