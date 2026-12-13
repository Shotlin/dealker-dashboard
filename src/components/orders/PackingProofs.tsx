"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Camera } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { packingProofsApi } from "@/services/packing-proofs.service"

/** What the seller photographed or filmed while packing one order. */
export function PackingProofs({ kind, orderId }: { kind: "seller" | "b2b"; orderId: string }) {
  const { data: files, isLoading, isError } = useQuery({
    queryKey: ["packing-proofs", kind, orderId],
    queryFn: () => packingProofsApi.forOrder(kind, orderId),
  })
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4 text-muted-foreground" />Packing photos &amp; video</h3>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p>
        : isError ? <p className="text-sm text-red-600">Could not load the packing files.</p>
        : !files?.length ? <p className="text-sm text-muted-foreground">The seller has not added any yet.</p>
        : (
          <div className="flex flex-wrap gap-3">
            {files.map((f) => f.kind === "VIDEO" ? (
              <video key={f.id} controls preload="metadata" playsInline className="h-48 w-80 max-w-full rounded-xl border bg-black" src={packingProofsApi.url(f.path)} />
            ) : (
              <a key={f.id} href={packingProofsApi.url(f.path)} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={packingProofsApi.url(f.path)} alt="Packed order" className="h-32 w-32 rounded-xl border object-cover" />
              </a>
            ))}
          </div>
        )}
    </section>
  )
}

/** Admin switch: may a parcel leave without packing proof? */
export function PackingProofSwitch() {
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ["packing-proofs", "settings"], queryFn: packingProofsApi.settings })
  const save = useMutation({
    mutationFn: packingProofsApi.save,
    onSuccess: (d) => {
      qc.setQueryData(["packing-proofs", "settings"], d)
      toast.success(d.required ? "Sellers must now add packing proof before shipping" : "Packing proof is now optional")
    },
    onError: () => toast.error("Could not change the setting"),
  })
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
      <div>
        <p className="text-sm font-medium">Require a packing photo or video before shipping</p>
        <p className="text-xs text-muted-foreground">Turn on only after sellers have the vendor app that can upload. Older apps would be unable to ship.</p>
      </div>
      <Switch aria-label="Require packing proof" checked={data?.required ?? false} disabled={!data || save.isPending} onCheckedChange={(v) => save.mutate(v)} />
    </div>
  )
}
