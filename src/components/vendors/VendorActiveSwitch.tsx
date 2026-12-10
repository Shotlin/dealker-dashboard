"use client"

/**
 * The vendor "Active" switch (swipe on / off). On: approves the vendor if it is not approved yet and makes the store live.
 * Off: suspends the vendor and switches its shops off. Both can be undone with the same switch. Always asks first.
 */

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useKycActions } from "@/hooks/useKyc"
import type { VendorStatus } from "@/types/kyc.types"

const NOT_APPROVED: VendorStatus[] = ["PENDING_ONBOARDING", "KYC_SUBMITTED", "UNDER_REVIEW", "CORRECTION_REQUIRED"]

export function VendorActiveSwitch({ vendorId, status, isActive }: { vendorId: string; status: VendorStatus; isActive: boolean }) {
  const { setActive } = useKycActions(vendorId)
  const [target, setTarget] = useState<boolean | null>(null)
  const [note, setNote] = useState("")
  const on = status === "ACTIVE" && isActive

  const close = () => { setTarget(null); setNote("") }
  const confirm = () => {
    if (target === null) return
    setActive.mutate({ active: target, comments: note.trim() || undefined }, { onSuccess: close })
  }
  const turningOn = target === true
  const needsApproval = NOT_APPROVED.includes(status)

  return (
    <>
      <div className="flex items-center gap-2" data-testid="vendor-active-switch">
        <span className={on ? "text-sm font-semibold text-emerald-700" : "text-sm font-medium text-muted-foreground"}>{on ? "Active" : "Inactive"}</span>
        <Switch checked={on} disabled={setActive.isPending} aria-label="Vendor active" onCheckedChange={(v) => { setTarget(v); setNote("") }} />
      </div>
      <Dialog open={target !== null} onOpenChange={(o) => !o && !setActive.isPending && close()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{turningOn ? "Make this vendor active?" : "Deactivate this vendor?"}</DialogTitle>
            <DialogDescription>
              {turningOn
                ? needsApproval
                  ? "The vendor has not finished KYC. This approves them now and makes their store live, so they can list products and get orders."
                  : "The store goes live and the vendor can sell again."
                : "The store goes offline and active listings are paused. You can switch the vendor back on at any time."}
            </DialogDescription>
          </DialogHeader>
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={turningOn ? "Note (optional)" : "Reason (optional) — the vendor can see it"} />
          <DialogFooter>
            <Button variant="ghost" disabled={setActive.isPending} onClick={close}>Cancel</Button>
            <Button variant={turningOn ? "default" : "destructive"} disabled={setActive.isPending} onClick={confirm} data-testid="vendor-active-confirm">
              {turningOn ? "Make active" : "Deactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
