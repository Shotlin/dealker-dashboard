"use client"

/**
 * Phone simulation of a promo page, drawn at the app's 402pt width. It follows the
 * app's widgets (layout, colours, filtering) and reads real products.
 */

import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, ImageIcon } from "lucide-react"

import { fetchSourceProducts } from "@/services/promo-pages.service"
import { applyFilter, resolveMedia, sourceKey, type PromoBlock, type PromoProduct, type PromoSource } from "./blocks"

const NAVY = "#001F5F"
const INK = "#0A1B4D"
const MUTED = "#8A93AB"
const BORDER = "#E3E8F3"
const money = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`
const off = (p: PromoProduct) => (p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0)

const CONDITION_LABEL: Record<string, string> = {
  REFURBISHED: "Refurbished",
  OPEN_BOX: "Open box",
  USED_LIKE_NEW: "Pre-owned · Like new",
  USED_GOOD: "Pre-owned · Good",
  USED_FAIR: "Pre-owned · Fair",
}

const BUILT_IN_ICONS: Record<string, string> = {
  "asset:assets/exchange/swap.png": "🔄",
  "asset:assets/cart/verified.png": "✅",
  "asset:assets/cart/van.png": "🚚",
}

function useSource(source: PromoSource | undefined) {
  const key = sourceKey(source)
  return useQuery({
    queryKey: ["promo-preview", key],
    queryFn: () => fetchSourceProducts(source!),
    enabled: !!key,
    staleTime: 60_000,
  })
}

function Countdown({ endsAt, label, light }: { endsAt: string; label?: string; light?: boolean }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, new Date(endsAt).getTime() - now)
  if (!left) return null
  const s = Math.floor(left / 1000)
  const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
  return (
    <div className="flex items-center gap-1 text-[11px] font-bold" style={{ color: light ? "#fff" : INK }}>
      <span className="mr-1 opacity-80">{label ?? "Ends in"}</span>
      {parts.map((v, i) =>
        i === 0 && !v ? null : (
          <span key={i} className="rounded-md px-1.5 py-1 tabular-nums" style={{ background: light ? "rgba(255,255,255,.16)" : "#E8EEFB" }}>
            {String(v).padStart(2, "0")}
            {"dhms"[i]}
          </span>
        ),
      )}
    </div>
  )
}

function Card({ p, width }: { p: PromoProduct; width?: number }) {
  return (
    <div className="shrink-0 overflow-hidden rounded-[18px] border bg-white p-2" style={{ width, borderColor: BORDER }}>
      <div className="relative flex h-[130px] items-center justify-center">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={resolveMedia(p.image) ?? ""} alt="" className="max-h-full max-w-full object-contain" />
        ) : (
          <ImageIcon className="h-8 w-8 text-slate-300" />
        )}
        {off(p) > 0 && (
          <span className="absolute left-0 top-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-white" style={{ background: "#FF2D55" }}>
            {off(p)}% OFF
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 h-9 text-[12.5px] font-bold leading-[18px]" style={{ color: INK }}>{p.name}</p>
      {p.condition && p.condition !== "NEW" && (
        <p className="truncate text-[10.5px] font-bold" style={{ color: NAVY }}>{CONDITION_LABEL[p.condition] ?? p.condition}</p>
      )}
      <p className="truncate text-[11px]" style={{ color: MUTED }}>{p.soldBy ? `Sold by ${p.soldBy}` : "\u00a0"}</p>
      <div className="mt-1 flex items-end justify-between gap-1">
        <div>
          {off(p) > 0 && <p className="text-[10.5px] line-through" style={{ color: MUTED }}>{money(p.mrp)}</p>}
          <p className="text-[15px] font-extrabold" style={{ color: INK }}>{money(p.price)}</p>
        </div>
        <span
          className="rounded-lg border px-2.5 py-1 text-[11px] font-extrabold"
          style={p.inStock ? { borderColor: NAVY, color: NAVY } : { borderColor: BORDER, color: MUTED }}
        >
          {p.inStock ? "ADD" : "Sold out"}
        </span>
      </div>
    </div>
  )
}

const Header = ({ title, subtitle, trailing }: { title?: string; subtitle?: string; trailing?: React.ReactNode }) => (
  <div className="flex items-end justify-between gap-2 px-4 pb-3 pt-6">
    <div className="min-w-0">
      <p className="text-[19px] font-extrabold leading-tight" style={{ color: INK }}>{title}</p>
      {subtitle && <p className="text-[12px]" style={{ color: MUTED }}>{subtitle}</p>}
    </div>
    {trailing}
  </div>
)

const Note = ({ children }: { children: React.ReactNode }) => (
  <p className="mx-4 mt-3 rounded-xl border border-dashed px-3 py-4 text-center text-[11.5px]" style={{ borderColor: "#C9D6F2", color: MUTED }}>
    {children}
  </p>
)

function Hero({ b, accent }: { b: PromoBlock; accent: string }) {
  const gradient = (b.gradient?.length ?? 0) >= 2 ? b.gradient! : ["#061B4A", "#0B2A7A"]
  const art = resolveMedia(b.imageUrl)
  return (
    <div className="relative overflow-hidden pb-5 pt-14 text-center" style={{ background: `linear-gradient(180deg, ${gradient.join(",")})` }}>
      <span className="absolute left-3 top-3 rounded-full bg-white/15 p-2 text-white"><ArrowLeft className="h-4 w-4" /></span>
      <div className="px-5">
        {b.eyebrow && <p className="text-[11px] font-extrabold tracking-[2px] text-white/70">{b.eyebrow}</p>}
        <p className="text-[34px] font-extrabold leading-tight text-white">{b.title}</p>
        {b.highlight && <p className="text-[24px] font-extrabold" style={{ color: accent }}>{b.highlight}</p>}
        {b.subtitle && <p className="mt-1 text-[12.5px] text-white/80">{b.subtitle}</p>}
      </div>
      {art ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={art} alt="" className="mt-3 h-[230px] w-full object-cover" />
      ) : (
        <div className="mx-6 mt-3 flex h-[180px] items-center justify-center rounded-2xl border border-dashed border-white/30 text-[11px] text-white/60">
          Hero art
        </div>
      )}
      <div className="mt-3 flex flex-col items-center gap-3">
        {b.endsAt && <Countdown endsAt={b.endsAt} light />}
        {b.ctaLabel && (
          <span className="rounded-full px-6 py-2.5 text-[13px] font-extrabold" style={{ background: accent, color: INK }}>{b.ctaLabel}</span>
        )}
      </div>
    </div>
  )
}

function Deal({ b }: { b: PromoBlock }) {
  const { data, isLoading } = useSource(b.source)
  const p = data?.find((x) => x.id === b.productId)
  return (
    <div>
      <Header title={b.title} trailing={b.endsAt ? <Countdown endsAt={b.endsAt} /> : null} />
      {!p ? (
        <Note>{isLoading ? "Loading…" : "Pick the deal product — until then the app hides this block."}</Note>
      ) : (
        <div className="mx-4 flex gap-3 rounded-3xl border bg-white p-2.5" style={{ borderColor: BORDER }}>
          <div className="flex h-[180px] w-[132px] shrink-0 items-center justify-center p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image && <img src={resolveMedia(p.image) ?? ""} alt="" className="max-h-full object-contain" />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col py-1">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider" style={{ color: NAVY }}>{p.brand} · {CONDITION_LABEL[p.condition] ?? "Brand new"}</p>
            <p className="line-clamp-2 text-[16px] font-extrabold leading-tight" style={{ color: INK }}>{p.name}</p>
            {b.tagline && <p className="truncate text-[11.5px]" style={{ color: "#4A5470" }}>{b.tagline}</p>}
            <div className="mt-auto flex items-end gap-1.5">
              <span className="text-[21px] font-extrabold" style={{ color: INK }}>{money(p.price)}</span>
              {off(p) > 0 && <span className="text-[11px] line-through" style={{ color: MUTED }}>{money(p.mrp)}</span>}
            </div>
            <span className="mt-2 rounded-xl py-2 text-center text-[12px] font-extrabold text-white" style={{ background: NAVY }}>
              {p.inStock ? "Add to cart" : "Sold out"}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

function Rail({ b }: { b: PromoBlock }) {
  const { data, isLoading } = useSource(b.source)
  const items = applyFilter(data ?? [], b.filter).slice(0, b.limit ?? 12)
  return (
    <div className={b.tint ? "mt-4 pb-4" : ""} style={{ background: b.tint }}>
      <Header title={b.title} subtitle={b.subtitle} trailing={<span className="text-[12px] font-semibold" style={{ color: MUTED }}>{items.length} items</span>} />
      {items.length === 0 ? (
        <Note>{isLoading ? "Loading…" : "No products match — the app hides this rail."}</Note>
      ) : (
        <div className="flex gap-3 overflow-x-auto px-4">{items.map((p) => <Card key={p.id} p={p} width={156} />)}</div>
      )}
    </div>
  )
}

function Grid({ b }: { b: PromoBlock }) {
  const { data, isLoading } = useSource(b.source)
  const [chip, setChip] = useState(0)
  let items = applyFilter(data ?? [], b.filter)
  const active = b.chips?.[chip]
  if (active) items = applyFilter(items, active, false)
  return (
    <div>
      <Header title={b.title} trailing={<span className="text-[12px] font-semibold" style={{ color: MUTED }}>{items.length} items</span>} />
      {!!b.chips?.length && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-3">
          {b.chips.map((c, i) => (
            <button
              type="button"
              key={i}
              onClick={() => setChip(i)}
              className="shrink-0 rounded-xl border px-3.5 py-2 text-[12px] font-bold"
              style={i === chip ? { background: NAVY, borderColor: NAVY, color: "#fff" } : { background: "#fff", borderColor: BORDER, color: INK }}
            >
              {c.label || "Chip"}
            </button>
          ))}
        </div>
      )}
      {items.length === 0 ? (
        <Note>{isLoading ? "Loading…" : "No products match."}</Note>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4">{items.map((p) => <Card key={p.id} p={p} />)}</div>
      )}
    </div>
  )
}

function Block({ b, accent }: { b: PromoBlock; accent: string }) {
  switch (b.type) {
    case "hero":
      return <Hero b={b} accent={accent} />
    case "countdown":
      return b.endsAt ? (
        <div className="flex justify-center pt-4"><Countdown endsAt={b.endsAt} label={b.label} /></div>
      ) : (
        <Note>Set an end time to show the countdown.</Note>
      )
    case "offerStrip":
      return (
        <div className="flex gap-2.5 overflow-x-auto px-4 pt-4">
          {(b.items ?? []).map((it, i) => {
            const url = resolveMedia(it.icon)
            return (
              <div key={i} className="min-w-[116px] flex-1 rounded-[18px] border bg-white p-2.5" style={{ borderColor: BORDER }}>
                <div className="flex h-9 w-9 items-center text-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {url ? <img src={url} alt="" className="h-9 w-9 object-contain" /> : BUILT_IN_ICONS[it.icon ?? ""] ?? ""}
                </div>
                <p className="mt-2 text-[12px] font-extrabold leading-tight" style={{ color: INK }}>{it.title}</p>
                <p className="truncate text-[11px]" style={{ color: MUTED }}>{it.subtitle}</p>
              </div>
            )
          })}
        </div>
      )
    case "text":
      return (
        <div className="px-4 pt-6">
          {b.eyebrow && <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "#FF2D55" }}>{b.eyebrow}</p>}
          <p className="text-[19px] font-extrabold" style={{ color: INK }}>{b.title}</p>
          {b.subtitle && <p className="text-[12px]" style={{ color: MUTED }}>{b.subtitle}</p>}
        </div>
      )
    case "heroDeal":
      return <Deal b={b} />
    case "rail":
      return <Rail b={b} />
    case "grid":
      return <Grid b={b} />
  }
}

export function PromoPhonePreview({
  accent,
  blocks,
  selectedId,
  onSelect,
}: {
  accent: string
  blocks: PromoBlock[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  // Picking a block in the list brings it into view on the phone.
  useEffect(() => {
    const box = scroller.current
    const el = box?.querySelector<HTMLElement>(`[data-block="${selectedId}"]`)
    if (box && el) box.scrollTo?.({ top: el.offsetTop - 40, behavior: "smooth" })
  }, [selectedId])

  return (
    <div className="mx-auto w-[402px] shrink-0 overflow-hidden rounded-[44px] border-[10px] border-slate-900 bg-slate-900 shadow-2xl" style={{ boxSizing: "content-box" }}>
      <div ref={scroller} data-testid="promo-phone" className="relative h-[760px] overflow-y-auto rounded-[34px] pb-6" style={{ background: "#F5F7FC" }}>
        {blocks.length === 0 && <Note>This page is empty. Add a block from the left.</Note>}
        {blocks.map((b) => (
          <div
            key={b.id}
            data-block={b.id}
            onClickCapture={() => onSelect(b.id)}
            className="cursor-pointer outline-offset-[-2px]"
            style={{ outline: b.id === selectedId ? "2px dashed #FFC400" : "none" }}
          >
            <Block b={b} accent={accent} />
          </div>
        ))}
      </div>
    </div>
  )
}
