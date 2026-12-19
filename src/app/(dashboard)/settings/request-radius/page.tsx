"use client"

/**
 * Request radius — how far (km) from a vendor's shop it sees and is alerted about sell and repair requests, and how
 * near a seller must be for the exchange offer to show. Saved values apply to the very next request.
 * Commission for these deals lives on Commission & Charges; links below.
 */

import Link from "next/link"
import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowRight, Loader2, Percent, Repeat, Save, Smartphone, Wrench } from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/PageHeader"
import { ConfirmRateChange } from "@/components/money/ConfirmRateChange"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { repairKeys } from "@/hooks/useRepairs"
import { getServiceRadius, saveServiceRadius, type ServiceRadius } from "@/services/service-radius.service"

type Key = "sellKm" | "repairKm" | "exchangeKm"

const ROWS: { key: Key; title: string; icon: React.ElementType; help: string }[] = [
  { key: "sellKm", title: "Sell requests", icon: Smartphone, help: "A vendor sees a customer's “sell my phone” request, and gets the alert, only when one of its shops is within this distance of the pickup point (or in the same pincode)." },
  { key: "repairKm", title: "Repair requests", icon: Wrench, help: "A repair shop sees and can quote on a repair request only within this distance of the customer (or in the same pincode)." },
  { key: "exchangeKm", title: "Exchange offer", icon: Repeat, help: "The “Exchange your old phone” offer shows on a product only when a seller of it is within this distance of the customer." },
]

const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Could not save"

export default function RequestRadiusPage() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ["service-radius"], queryFn: getServiceRadius })
  const [draft, setDraft] = useState<Record<Key, string>>({ sellKm: "", repairKm: "", exchangeKm: "" })
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (data) setDraft({ sellKm: String(data.sellKm), repairKm: String(data.repairKm), exchangeKm: String(data.exchangeKm) })
  }, [data])

  const problem = (k: Key): string | null => {
    if (!data) return null
    const l = data.limits[k]
    const n = Number(draft[k])
    if (draft[k].trim() === "" || !Number.isFinite(n)) return "Enter a number."
    if (n < l.min || n > l.max) return `From ${l.min} to ${l.max} km.`
    const f = 10 ** l.decimals
    if (Math.round(n * f) / f !== n) return l.decimals ? "At most one decimal place." : "Whole km only."
    return null
  }
  const changed = (ROWS.map((r) => r.key)).filter((k) => data && Number(draft[k]) !== data[k])
  const invalid = ROWS.some((r) => problem(r.key))

  const save = useMutation({
    mutationFn: () => saveServiceRadius(Object.fromEntries(changed.map((k) => [k, Number(draft[k])])) as Partial<ServiceRadius>),
    onSuccess: (next) => {
      qc.setQueryData(["service-radius"], next)
      qc.invalidateQueries({ queryKey: repairKeys.settings })
      setConfirming(false)
      toast.success("Radius saved — applies to the next request")
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Request radius" subtitle="How far from a vendor's shop sell, repair and exchange requests reach." />
      {isLoading || !data ? <Skeleton className="h-72 w-full" /> : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Distance limits</CardTitle>
              <CardDescription>Straight-line distance from the vendor&apos;s shop pin. Saved values apply to the next request — vendor and customer apps pick them up without an update.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {ROWS.map(({ key, title, icon: Icon, help }) => {
                const err = problem(key)
                return (
                  <div key={key} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[1fr_180px] sm:items-center">
                    <div className="flex gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
                      <div>
                        <Label htmlFor={key} className="text-sm font-semibold">{title}</Label>
                        <p className="text-xs text-muted-foreground">{help}</p>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Input id={key} inputMode="decimal" className="h-9" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} aria-invalid={!!err} />
                        <span className="text-sm text-muted-foreground">km</span>
                      </div>
                      {err ? <p className="mt-1 text-xs text-red-600">{err}</p> : <p className="mt-1 text-xs text-muted-foreground">Now {data[key]} km</p>}
                    </div>
                  </div>
                )
              })}
              <Button disabled={invalid || !changed.length || save.isPending} onClick={() => setConfirming(true)}>
                {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save radius
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Percent className="h-4 w-4" />Commission &amp; fees</CardTitle>
              <CardDescription>Lead fees and commission on sell, repair and auction deals, and the default commission on product orders. Each change asks you to approve it, then applies from the next order or deal.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild variant="outline"><Link href="/commission">Open Commission &amp; Charges<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            </CardContent>
          </Card>

          <ConfirmRateChange
            open={confirming}
            title="Change request radius?"
            rows={ROWS.map((r) => ({ label: r.title, before: `${data[r.key]} km`, after: `${Number(draft[r.key])} km` }))}
            note="Applies to the next request. Requests vendors already offered on or accepted stay with them."
            pending={save.isPending}
            onCancel={() => setConfirming(false)}
            onConfirm={() => save.mutate()}
          />
        </>
      )}
    </div>
  )
}
