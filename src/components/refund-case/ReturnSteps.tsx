import { Check, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ReturnStep } from "@/types/refund-request.types"

const STEPS = ["Talk", "Approved", "Pickup", "Received", "Refunded"]
/** How many steps are finished in each state. */
const DONE: Record<ReturnStep, number> = { TALK: 0, APPROVED: 2, PICKUP: 2, RECEIVED: 4, PROBLEM: 3, REFUNDING: 4, REFUNDED: 5, REJECTED: 0, CANCELLED: 0 }

export const STEP_BADGE: Record<ReturnStep, { label: string; cls: string }> = {
  TALK: { label: "Talk and decide", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  APPROVED: { label: "Pickup needed", cls: "border-blue-200 bg-blue-50 text-blue-800" },
  PICKUP: { label: "Item on its way back", cls: "border-blue-200 bg-blue-50 text-blue-800" },
  RECEIVED: { label: "Item received", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  PROBLEM: { label: "Problem with the item", cls: "border-red-200 bg-red-50 text-red-700" },
  REFUNDING: { label: "Refund being sent", cls: "border-amber-200 bg-amber-50 text-amber-800" },
  REFUNDED: { label: "Refunded", cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  REJECTED: { label: "Rejected", cls: "border-slate-200 bg-slate-100 text-slate-700" },
  CANCELLED: { label: "Customer cancelled", cls: "border-slate-200 bg-slate-100 text-slate-700" },
}

export function StepBadge({ step, className }: { step: ReturnStep; className?: string }) {
  const b = STEP_BADGE[step]
  return <span className={cn("inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium", b.cls, className)}>{b.label}</span>
}

/** Talk → Approved → Pickup → Received → Refunded. */
export function ReturnSteps({ step }: { step: ReturnStep }) {
  const done = DONE[step]
  const closed = step === "REJECTED" || step === "CANCELLED"
  return (
    <ol className="flex w-full items-start" aria-label="Return steps">
      {STEPS.map((label, i) => {
        const ok = i < done
        const now = i === done && !closed
        const bad = now && step === "PROBLEM"
        return (
          <li key={label} aria-current={now ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-1.5 text-center">
            {i > 0 && <span className={cn("absolute right-1/2 top-3.5 h-0.5 w-full", ok || now ? "bg-primary" : "bg-border")} />}
            <span className={cn("relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white text-xs font-semibold",
              bad ? "border-red-500 text-red-600" : ok ? "border-primary bg-primary text-primary-foreground" : now ? "border-primary text-primary" : "border-border text-muted-foreground")}>
              {ok ? <Check className="h-4 w-4" /> : bad ? <X className="h-4 w-4" /> : i + 1}
            </span>
            <span className={cn("text-xs", ok || now ? "font-medium" : "text-muted-foreground")}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}
