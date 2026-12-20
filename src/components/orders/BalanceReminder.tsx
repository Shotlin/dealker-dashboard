"use client"

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { BellRing } from "lucide-react"
import { toast } from "sonner"
import api from "@/lib/api"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/utils"

const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Could not send the reminder"

interface Props {
  /** "b2b" = wholesale order between vendors, "b2c" = customer order. */
  kind: "b2b" | "b2c"
  orderId: string
  /** Unpaid part of a partial payment. The API returns NUMERIC columns as strings, so both are accepted. */
  balanceDue: number | string | null | undefined
  reminderCount?: number | null
  lastReminderAt?: string | null
  /** Hide the button when the order is cancelled / refunded / already paid. */
  canRemind?: boolean
}

/** "Balance due ₹X · N reminders sent (last …)" plus a button that nudges the buyer. Renders nothing when nothing is owed. */
export function BalanceReminder({ kind, orderId, balanceDue, reminderCount, lastReminderAt, canRemind = true }: Props) {
  const qc = useQueryClient()
  const [busy, setBusy] = useState(false)
  const due = Number(balanceDue ?? 0)
  if (!(due > 0)) return null
  const n = reminderCount ?? 0
  const last = lastReminderAt ? new Date(lastReminderAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : null

  const send = async () => {
    setBusy(true)
    try {
      await api.post(kind === "b2b" ? `/admin/b2b/orders/${orderId}/remind-balance` : `/admin/orders/${orderId}/remind-balance`)
      toast.success("Payment reminder sent")
      qc.invalidateQueries({ queryKey: kind === "b2b" ? ["b2b"] : ["orders"] })
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <span>
        <span className="font-medium">Balance due {formatMoney(due)}</span>
        <span className="text-amber-800"> · {n === 0 ? "no reminders sent yet" : `${n} reminder${n === 1 ? "" : "s"} sent${last ? ` (last ${last})` : ""}`}</span>
      </span>
      {canRemind && (
        <Button size="sm" variant="outline" className="border-amber-300 bg-white" disabled={busy} onClick={send}>
          <BellRing className="mr-1.5 h-3.5 w-3.5" />Send payment reminder
        </Button>
      )}
    </div>
  )
}
