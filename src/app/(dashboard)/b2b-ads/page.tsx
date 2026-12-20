"use client"

/**
 * B2B market ads: a banner + hand-picked B2B listings that sit on the vendor app's B2B market home.
 * Pick products on the left, watch the phone on the right.
 */

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ImageUpload } from "@/components/products/ImageUpload"
import { useDebounce } from "@/hooks/useDebounce"
import {
  createB2bAd,
  deleteB2bAd,
  listB2bAds,
  saveB2bAd,
  searchB2bListings,
  type B2bAd,
  type B2bListing,
} from "@/services/b2b-ads.service"

const errorText = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? (e as Error).message
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`

function media(url: string | null) {
  if (!url) return null
  if (!url.startsWith("/")) return url
  try { return new URL(url, process.env.NEXT_PUBLIC_API_URL).toString() } catch { return url }
}

/** The vendor app's card, drawn at phone width. */
function PhoneCard({ l }: { l: B2bListing }) {
  const src = media(l.thumbnail_url)
  return (
    <div className="w-[150px] shrink-0 rounded-xl bg-white p-2 shadow">
      <div className="flex h-[96px] items-center justify-center rounded-lg bg-slate-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" className="max-h-[88px] object-contain" /> : null}
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11px] font-bold leading-tight text-slate-900">{l.name}</p>
      <p className="truncate text-[9.5px] text-slate-500">Sold by {l.seller.name}</p>
      <p className="mt-0.5 text-[14px] font-extrabold text-slate-900">{money(l.wholesale_price)}</p>
      <p className="text-[9.5px] font-semibold text-indigo-600">MOQ {l.moq}{l.discount_pct ? ` · ${Math.round(l.discount_pct)}% off` : ""}</p>
    </div>
  )
}

function PhonePreview({ title, subtitle, bannerUrl, bgColor, listings }: { title: string; subtitle: string; bannerUrl: string | null; bgColor: string; listings: B2bListing[] }) {
  const banner = media(bannerUrl)
  return (
    <div className="mx-auto w-[300px] overflow-hidden rounded-[34px] border-[8px] border-slate-900 bg-[#F4F7FF] shadow-xl">
      <div className="bg-white px-4 pb-2 pt-3 text-[13px] font-bold text-slate-900">B2B market</div>
      <div className="px-3 py-3">
        <div className="overflow-hidden rounded-2xl" style={{ background: bgColor }}>
          {banner ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={banner} alt="" className="block w-full" />
          ) : (
            <div className="px-4 pb-1 pt-4 text-white">
              <p className="text-[17px] font-extrabold leading-tight">{title || "Ad title"}</p>
              {subtitle ? <p className="text-[11px] opacity-90">{subtitle}</p> : null}
            </div>
          )}
          <div className="flex gap-2.5 overflow-x-auto px-3 pb-3 pt-2">
            {listings.length ? listings.map((l) => <PhoneCard key={l.id} l={l} />) : <p className="p-4 text-[11px] text-white/80">Add B2B products to see them here.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

function Editor({ ad, onDone }: { ad: B2bAd | null; onDone: (id?: string) => void }) {
  const client = useQueryClient()
  const [title, setTitle] = useState(ad?.title ?? "")
  const [subtitle, setSubtitle] = useState(ad?.subtitle ?? "")
  const [bannerUrl, setBannerUrl] = useState<string | null>(ad?.bannerUrl ?? null)
  const [bgColor, setBgColor] = useState(ad?.bgColor ?? "#1D4FFF")
  const [isActive, setIsActive] = useState(ad?.isActive ?? true)
  const [picked, setPicked] = useState<B2bListing[]>(ad?.listings ?? [])
  const [search, setSearch] = useState("")
  const term = useDebounce(search.trim(), 300)
  const results = useQuery({ queryKey: ["b2b-ad-listings", term], queryFn: () => searchB2bListings(term), enabled: term.length >= 2 })

  const save = useMutation({
    mutationFn: () => {
      const body = { title: title.trim(), subtitle, bannerUrl: bannerUrl ?? "", bgColor, isActive, listingIds: picked.map((l) => l.id) }
      return ad ? saveB2bAd(ad.id, body) : createB2bAd(body)
    },
    onSuccess: (saved: B2bAd) => {
      client.invalidateQueries({ queryKey: ["b2b-ads"] })
      toast.success(ad ? "Saved" : "Ad created")
      onDone(saved.id)
    },
    onError: (e) => toast.error(errorText(e)),
  })
  const remove = useMutation({
    mutationFn: () => deleteB2bAd(ad!.id),
    onSuccess: () => { client.invalidateQueries({ queryKey: ["b2b-ads"] }); toast.success("Ad deleted"); onDone() },
    onError: (e) => toast.error(errorText(e)),
  })
  const ids = useMemo(() => new Set(picked.map((l) => l.id)), [picked])

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Top deals on tech" maxLength={80} /></div>
          <div className="space-y-1.5"><Label>Subtitle</Label><Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Exclusive bulk offers" maxLength={120} /></div>
        </div>
        <div className="space-y-1.5">
          <Label>Banner artwork (optional)</Label>
          <ImageUpload value={bannerUrl} onChange={setBannerUrl} kind="banner" label="Upload banner" helperText="Shown on top of the product cards. Without it, the title and subtitle are drawn on the colour." />
        </div>
        <div className="flex items-end gap-4">
          <div className="space-y-1.5"><Label>Background colour</Label><Input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-10 w-20 p-1" /></div>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Show to vendors</label>
        </div>

        <div className="space-y-2">
          <Label>B2B products ({picked.length})</Label>
          {picked.length > 0 && (
            <div className="rounded-md border bg-muted/30 p-1">
              {picked.map((l) => (
                <button key={l.id} type="button" onClick={() => setPicked(picked.filter((x) => x.id !== l.id))} className="flex w-full items-center gap-2 rounded p-1.5 text-left hover:bg-muted">
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{l.name} <span className="text-muted-foreground">· {money(l.wholesale_price)} · {l.seller.name}</span></span>
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search B2B listings by name or brand…" />
          {term.length >= 2 && (
            <div className="max-h-60 overflow-y-auto rounded-md border p-1">
              {results.isFetching && <p className="p-2 text-xs text-muted-foreground">Searching…</p>}
              {results.data?.length === 0 && <p className="p-2 text-xs text-muted-foreground">No live B2B listings matched.</p>}
              {results.data?.map((l) => (
                <button key={l.id} type="button" disabled={ids.has(l.id)} onClick={() => setPicked([...picked, l])} className="flex w-full items-center gap-2 rounded p-1.5 text-left hover:bg-muted disabled:opacity-50">
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{l.name} <span className="text-muted-foreground">· {money(l.wholesale_price)} · MOQ {l.moq} · {l.seller.name}</span></span>
                  <span className="text-xs text-primary">{ids.has(l.id) ? "Added" : "Add"}</span>
                </button>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">Only live B2B listings can be added. A listing that sells out or is paused drops out of the ad by itself.</p>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => save.mutate()} disabled={!title.trim() || save.isPending}>{save.isPending ? "Saving…" : ad ? "Save changes" : "Create ad"}</Button>
          {ad && <Button variant="outline" onClick={() => window.confirm("Delete this ad?") && remove.mutate()}><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>}
        </div>
      </div>
      <PhonePreview title={title} subtitle={subtitle} bannerUrl={bannerUrl} bgColor={bgColor} listings={picked} />
    </div>
  )
}

export default function B2bAdsPage() {
  const { data: ads, isLoading, isError } = useQuery({ queryKey: ["b2b-ads"], queryFn: listB2bAds })
  const [openId, setOpenId] = useState<string | "new" | null>(null)
  const current = ads?.find((a) => a.id === openId) ?? null

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">B2B market ads</h1>
          <p className="text-sm text-muted-foreground">
            Ad blocks on the vendor app&apos;s B2B market home. Add a banner and pick the B2B products to show; vendors see exactly what the phone preview shows.
          </p>
        </div>
        <Button onClick={() => setOpenId("new")}><Plus className="mr-1 h-4 w-4" /> New ad</Button>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {isError && <p className="text-sm text-destructive">Could not load the ads.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ads?.map((a) => (
          <Card key={a.id} className={openId === a.id ? "border-primary" : ""}>
            <CardContent className="space-y-1 p-4">
              <button type="button" className="w-full text-left" onClick={() => setOpenId(a.id)}>
                <p className="font-medium">{a.title}</p>
                <p className="text-xs text-muted-foreground">{a.listings.length} live product{a.listings.length === 1 ? "" : "s"}</p>
              </button>
              <Badge variant={a.isActive ? "default" : "secondary"}>{a.isActive ? "Showing" : "Hidden"}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {openId && (openId === "new" || current) && (
        <Card><CardContent className="p-5"><Editor key={openId} ad={openId === "new" ? null : current} onDone={(id) => setOpenId(id ?? null)} /></CardContent></Card>
      )}
    </div>
  )
}
