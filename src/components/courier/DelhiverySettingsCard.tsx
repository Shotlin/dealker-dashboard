"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, Copy, PlugZap, Save } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { shippingApi, type ShippingProviderRow } from "@/services/marketplace.service"
import { DelhiveryBadge } from "./DelhiveryBadge"

const errText = (e: unknown) => (e as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ?? (e as Error)?.message ?? "Something went wrong"

/** Delhivery One connection: API token (stored encrypted, never shown again), test/live switch, client name, logo and the webhook link. */
export function DelhiverySettingsCard({ p }: { p: ShippingProviderRow }) {
  const qc = useQueryClient()
  const [token, setToken] = useState("")
  const [clientName, setClientName] = useState(p.extra_config?.clientName ?? "")
  const [logoUrl, setLogoUrl] = useState(p.extra_config?.logoUrl ?? "")
  const [gstTin, setGstTin] = useState(p.extra_config?.gstTin ?? "")
  const [hsnCode, setHsnCode] = useState(p.extra_config?.hsnCode ?? "")
  const refresh = () => qc.invalidateQueries({ queryKey: ["marketplace", "shipping", "providers"] }).then(() => qc.invalidateQueries({ queryKey: ["courier"] }))
  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => shippingApi.updateProvider("DELHIVERY", body),
    onSuccess: () => { setToken(""); toast.success("Saved"); void refresh() }, onError: (e) => toast.error(errText(e)),
  })
  const test = useMutation({
    mutationFn: () => shippingApi.testProvider("DELHIVERY", { pickupPincode: "", deliveryPincode: "110001" }),
    onSuccess: () => { toast.success("Delhivery accepted the API token"); void refresh() }, onError: (e) => { toast.error(errText(e)); void refresh() },
  })
  const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/api\/v1\/?$/, "")
  const hook = `${apiBase}/api/webhook/shipping/DELHIVERY?secret=<secret>`
  const live = p.mode === "PRODUCTION"
  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3"><DelhiveryBadge logoUrl={p.extra_config?.logoUrl} /><div><h3 className="text-sm font-semibold">Delhivery One</h3>
          <p className="text-xs text-muted-foreground">{p.configured ? "API token saved" : "API token not added"} · {live ? "Live" : "Test (staging)"}</p></div></div>
        <label className="flex items-center gap-2 text-xs">Switched on <Switch checked={p.enabled} disabled={save.isPending || !p.configured} onCheckedChange={(v) => save.mutate({ enabled: v })} /></label>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="dl-token">API token</Label>
          <Input id="dl-token" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder={p.configured ? "•••••••• saved — type to replace" : "Paste the token from Delhivery One → Settings → API Setup"} /></div>
        <div className="space-y-1.5"><Label htmlFor="dl-client">Client name (as registered with Delhivery)</Label>
          <Input id="dl-client" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Optional" /></div>
        <div className="space-y-1.5"><Label htmlFor="dl-gst">Seller GSTIN (sent with every shipment)</Label>
          <Input id="dl-gst" value={gstTin} onChange={(e) => setGstTin(e.target.value.toUpperCase())} placeholder="Optional if Delhivery already has it" /></div>
        <div className="space-y-1.5"><Label htmlFor="dl-hsn">HSN code</Label>
          <Input id="dl-hsn" value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} placeholder="e.g. 8517 for phones" /></div>
        <div className="space-y-1.5 md:col-span-2"><Label htmlFor="dl-logo">Logo link (https, optional)</Label>
          <Input id="dl-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://… official Delhivery logo" /></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={save.isPending} onClick={() => save.mutate({ ...(token ? { apiKey: token } : {}), extraConfig: { clientName, logoUrl, gstTin, hsnCode } })}><Save /> Save</Button>
        <Button size="sm" variant="outline" disabled={test.isPending || !p.configured} onClick={() => test.mutate()}><PlugZap /> {test.isPending ? "Testing…" : "Test connection"}</Button>
        <label className="ml-auto flex items-center gap-2 text-xs">Live (real shipments) <Switch checked={live} disabled={save.isPending} onCheckedChange={(v) => { if (!v || window.confirm("Switch to LIVE? Real Delhivery shipments will be created and charged.")) save.mutate({ mode: v ? "PRODUCTION" : "TEST" }) }} /></label>
      </div>
      {p.last_test_status && (
        <p className={`flex items-center gap-1.5 text-xs ${p.last_test_status === "SUCCESS" ? "text-emerald-700" : "text-destructive"}`}>{p.last_test_status === "SUCCESS" && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}Last test: {p.last_test_status === "SUCCESS" ? "connected" : p.last_test_message ?? "failed"}</p>
      )}
      <div className="rounded-md bg-muted/50 p-3 text-xs">
        <p className="font-medium">Live status updates (optional)</p>
        <p className="mt-1 text-muted-foreground">Ask Delhivery to push scans to this link. The secret is generated for you; the app also refreshes status when you press “Refresh status”.</p>
        <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded bg-background px-2 py-1">{hook}</code>
          <Button size="sm" variant="outline" className="h-7" onClick={() => { void navigator.clipboard.writeText(hook); toast.success("Copied") }}><Copy /></Button></div>
        {!p.extra_config?.hasWebhookSecret && <p className="mt-1 text-muted-foreground">The secret appears after the first save.</p>}
      </div>
    </div>
  )
}
