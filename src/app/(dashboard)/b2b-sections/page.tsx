"use client"

/**
 * B2B market sections: the sections of the vendor app's B2B market home, drawn on a phone.
 * Nothing about a section can be changed here — you only add (or remove) the B2B products inside it.
 */

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDebounce } from "@/hooks/useDebounce"
import { listB2bSections, searchB2bListings, setB2bSection, type B2bListing, type B2bSection } from "@/services/b2b-sections.service"

const errorText = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? (e as Error).message
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`

function media(url: string | null) {
  if (!url) return null
  if (!url.startsWith("/")) return url
  try { return new URL(url, process.env.NEXT_PUBLIC_API_URL).toString() } catch { return url }
}

function PhoneCard({ l, onRemove }: { l: B2bListing; onRemove: () => void }) {
  const src = media(l.thumbnail_url)
  return (
    <div className="relative w-[132px] shrink-0 rounded-xl bg-white p-2 shadow">
      <button type="button" onClick={onRemove} aria-label="Remove" className="absolute right-1 top-1 z-10 rounded-full bg-black/60 p-0.5 text-white">
        <X className="h-3 w-3" />
      </button>
      <div className="flex h-[84px] items-center justify-center rounded-lg bg-slate-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" className="max-h-[76px] object-contain" /> : null}
      </div>
      <p className="mt-1.5 line-clamp-2 text-[10.5px] font-bold leading-tight text-slate-900">{l.name}</p>
      <p className="truncate text-[9px] text-slate-500">{l.seller.name}</p>
      <p className="text-[13px] font-extrabold text-slate-900">{money(l.wholesale_price)}</p>
      <p className="text-[9px] font-semibold text-indigo-600">MOQ {l.moq}</p>
    </div>
  )
}

function Block({ title, children, tint }: { title: string; children?: React.ReactNode; tint?: string }) {
  return (
    <div className="rounded-2xl p-3" style={{ background: tint ?? "white" }}>
      <p className="mb-2 text-[14px] font-extrabold text-slate-900">{title}</p>
      {children}
    </div>
  )
}

function Ghost({ label }: { label: string }) {
  return <div className="flex h-14 items-center justify-center rounded-xl border border-dashed border-slate-300 text-[10px] text-slate-400">{label}</div>
}

export default function B2bSectionsPage() {
  const client = useQueryClient()
  const { data: sections, isLoading, isError } = useQuery({ queryKey: ["b2b-sections"], queryFn: listB2bSections })
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const term = useDebounce(search.trim(), 300)
  const results = useQuery({ queryKey: ["b2b-section-listings", term], queryFn: () => searchB2bListings(term), enabled: !!openKey && term.length >= 2 })

  const save = useMutation({
    mutationFn: ({ key, ids }: { key: string; ids: string[] }) => setB2bSection(key, ids),
    onSuccess: () => { client.invalidateQueries({ queryKey: ["b2b-sections"] }); toast.success("Saved — vendors see it on their next refresh") },
    onError: (e) => toast.error(errorText(e)),
  })

  const open = sections?.find((s) => s.key === openKey) ?? null
  const ids = new Set(open?.listings.map((l) => l.id))
  const change = (s: B2bSection, next: string[]) => save.mutate({ key: s.key, ids: next })

  const section = (s: B2bSection, tint?: string) => (
    <Block key={s.key} title={s.title} tint={tint}>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {s.listings.map((l) => <PhoneCard key={l.id} l={l} onRemove={() => change(s, s.listings.filter((x) => x.id !== l.id).map((x) => x.id))} />)}
        <button
          type="button"
          onClick={() => { setOpenKey(s.key); setSearch("") }}
          className={`flex h-[150px] w-[88px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-[10px] font-semibold ${openKey === s.key ? "border-indigo-500 text-indigo-600" : "border-slate-300 text-slate-500"}`}
        >
          <Plus className="h-4 w-4" /> Add products
        </button>
      </div>
      <p className="mt-1 text-[9px] text-slate-500">{s.note}</p>
    </Block>
  )
  const by = (k: string) => sections?.find((s) => s.key === k)

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">B2B market sections</h1>
        <p className="text-sm text-muted-foreground">
          The vendor app&apos;s B2B market home. Tap <b>Add products</b> inside a section to put B2B products first in it. Everything else in the section stays as it is.
        </p>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {isError && <p className="text-sm text-destructive">Could not load the sections.</p>}

      {sections && (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="mx-auto w-[320px] overflow-hidden rounded-[34px] border-[8px] border-slate-900 bg-[#F4F7FF] shadow-xl">
            <div className="bg-white px-4 py-3 text-[13px] font-bold text-slate-900">B2B Marketplace</div>
            <div className="max-h-[720px] space-y-3 overflow-y-auto p-3">
              <Ghost label="Banner · trust strip · shop by condition · shop by category" />
              {section(by("steal_deals")!)}
              <Ghost label="Shops nearby" />
              <Ghost label="Top Brands" />
              {section(by("top_deals")!, "#1D4FFF")}
              {section(by("brand_1")!, "#E3EAFF")}
              {section(by("brand_2")!, "#FFEFD9")}
              {section(by("price_shop")!)}
              {section(by("top_picks")!)}
              <Ghost label="Fresh wholesale stock" />
            </div>
          </div>

          <div className="space-y-3">
            {open ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Add products to “{open.title}”</h2>
                  <Button variant="outline" size="sm" onClick={() => setOpenKey(null)}>Done</Button>
                </div>
                <Input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search B2B listings by name or brand…" />
                {term.length >= 2 && (
                  <div className="max-h-[520px] overflow-y-auto rounded-md border p-1">
                    {results.isFetching && <p className="p-2 text-xs text-muted-foreground">Searching…</p>}
                    {results.data?.length === 0 && <p className="p-2 text-xs text-muted-foreground">No live B2B listings matched.</p>}
                    {results.data?.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        disabled={ids.has(l.id) || save.isPending}
                        onClick={() => change(open, [...open.listings.map((x) => x.id), l.id])}
                        className="flex w-full items-center gap-2 rounded p-2 text-left hover:bg-muted disabled:opacity-50"
                      >
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {l.name} <span className="text-muted-foreground">· {money(l.wholesale_price)} · MOQ {l.moq} · {l.seller.name}</span>
                        </span>
                        <span className="text-xs text-primary">{ids.has(l.id) ? "Added" : "Add"}</span>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">Only live B2B listings can be added. Remove one with the ✕ on its card in the phone. A listing that sells out or is paused drops out by itself.</p>
              </>
            ) : (
              <p className="pt-2 text-sm text-muted-foreground">Pick a section on the phone to add products.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
