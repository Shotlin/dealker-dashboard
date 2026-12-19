"use client"

/** The settings panel of one block. */

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ThemeImageUploader } from "@/components/themes/ThemeImageUploader"
import { ThemeColorPicker } from "@/components/themes/ThemeColorPicker"
import { LinkPicker } from "@/components/builder/LinkPicker"
import { useCategories, useBundles } from "@/hooks/useCategories"
import { ProductPicker } from "./ProductPicker"
import { CONDITIONS, OFFER_ICONS, resolveMedia, type PromoBlock, type PromoFilter, type PromoOfferItem } from "./blocks"

type Patch = (p: Partial<PromoBlock>) => void

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Text({ label, value, onChange, hint, placeholder }: { label: string; value?: string; onChange: (v: string | undefined) => void; hint?: string; placeholder?: string }) {
  return (
    <Field label={label} hint={hint}>
      <Input aria-label={label} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value || undefined)} />
    </Field>
  )
}

/** Comma separated words. Keeps what is being typed, including a trailing comma. */
function Words({ label, value, onChange, placeholder }: { label: string; value?: string[]; onChange: (v: string[] | undefined) => void; placeholder?: string }) {
  const [text, setText] = useState((value ?? []).join(", "))
  return (
    <Field label={label}>
      <Input
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value)
          const words = e.target.value.split(",").map((w) => w.trim()).filter(Boolean)
          onChange(words.length ? words : undefined)
        }}
      />
    </Field>
  )
}

const pad = (n: number) => String(n).padStart(2, "0")
const toLocal = (iso?: string) => {
  if (!iso) return ""
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function When({ label, value, onChange }: { label: string; value?: string; onChange: (v: string | undefined) => void }) {
  return (
    <Field label={label} hint="Leave empty for no timer.">
      <Input type="datetime-local" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
    </Field>
  )
}

function SourceEditor({ block, patch }: { block: PromoBlock; patch: Patch }) {
  const source = block.source ?? {}
  const [mode, setMode] = useState(source.ids?.length ? "ids" : source.categoryId ? "category" : "query")
  const { data: categories } = useCategories()
  const { data: bundles } = useBundles()
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <Field label="Products come from">
        <Select
          value={mode}
          onValueChange={(v) => {
            setMode(v)
            patch({ source: {} })
          }}
        >
          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="query">A search word (brand or model)</SelectItem>
            <SelectItem value="category">A category or bundle</SelectItem>
            <SelectItem value="ids">Products I pick</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {mode === "query" && (
        <Text label="Search word" value={source.query} placeholder="apple" onChange={(query) => patch({ source: { query } })} />
      )}
      {mode === "category" && (
        <Field label="Category">
          <Select value={source.categoryId ?? ""} onValueChange={(categoryId) => patch({ source: { categoryId } })}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Choose…" /></SelectTrigger>
            <SelectContent>
              {[...(bundles ?? []), ...(categories ?? [])].map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      {mode === "ids" && <ProductPicker selected={source.ids ?? []} onChange={(ids) => patch({ source: { ids } })} />}
    </div>
  )
}

function FilterEditor({ filter, onChange }: { filter?: PromoFilter; onChange: (f: PromoFilter) => void }) {
  const f = filter ?? {}
  const set = (p: Partial<PromoFilter>) => onChange({ ...f, ...p })
  return (
    <div className="space-y-2">
      <Words label="Name must contain (any of)" value={f.match} placeholder="iphone, ipad" onChange={(match) => set({ match })} />
      <Words label="Name must not contain" value={f.exclude} placeholder="cover, cable" onChange={(exclude) => set({ exclude })} />
      <Field label="Condition" hint="None ticked = every condition.">
        <div className="flex flex-wrap gap-1.5">
          {CONDITIONS.map((c) => {
            const on = f.conditions?.includes(c.value)
            return (
              <Button
                key={c.value}
                type="button"
                size="sm"
                variant={on ? "default" : "outline"}
                onClick={() => {
                  const next = on ? f.conditions!.filter((x) => x !== c.value) : [...(f.conditions ?? []), c.value]
                  set({ conditions: next.length ? next : undefined })
                }}
              >
                {c.label}
              </Button>
            )
          })}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {(["minPrice", "maxPrice"] as const).map((k) => (
          <Field key={k} label={k === "minPrice" ? "Lowest price ₹" : "Highest price ₹"}>
            <Input type="number" min={0} value={f[k] ?? ""} onChange={(e) => set({ [k]: e.target.value === "" ? undefined : Number(e.target.value) })} />
          </Field>
        ))}
      </div>
      <label className="flex items-center gap-2 text-xs">
        <Switch checked={!!f.inStockOnly} onCheckedChange={(v) => set({ inStockOnly: v || undefined })} /> In stock only
      </label>
    </div>
  )
}

export function BlockForm({ block, patch }: { block: PromoBlock; patch: Patch }) {
  const t = block.type
  const gradient = block.gradient ?? ["#00103D", "#02266E"]
  const items = block.items ?? []
  const setItem = (i: number, p: Partial<PromoOfferItem>) => patch({ items: items.map((it, k) => (k === i ? { ...it, ...p } : it)) })
  const chips = block.chips ?? []

  return (
    <div className="space-y-3">
      {t !== "offerStrip" && t !== "countdown" && <Text label="Title" value={block.title} onChange={(title) => patch({ title })} />}

      {t === "hero" && (
        <>
          <Text label="Small line above" value={block.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} placeholder="VIVO STORE" />
          <Text label="Offer line" value={block.highlight} onChange={(highlight) => patch({ highlight })} placeholder="Up to 50% off" />
          <Text label="Description" value={block.subtitle} onChange={(subtitle) => patch({ subtitle })} />
          <ThemeImageUploader
            label="Banner art"
            kind="banner"
            hint="Wide product picture without any text, 1600 × 1200 works well."
            value={resolveMedia(block.imageUrl)}
            onChange={(url) => patch({ imageUrl: url ?? undefined })}
          />
          <div className="space-y-2">
            <ThemeColorPicker label="Background top" value={gradient[0]} onChange={(c) => patch({ gradient: [c, ...gradient.slice(1)] })} />
            <ThemeColorPicker label="Background bottom" value={gradient[gradient.length - 1]} onChange={(c) => patch({ gradient: [...gradient.slice(0, -1), c] })} />
          </div>
          <When label="Offer ends at" value={block.endsAt} onChange={(endsAt) => patch({ endsAt })} />
          <Text label="Button text" value={block.ctaLabel} onChange={(ctaLabel) => patch({ ctaLabel })} />
          <Text label="Button opens" value={block.ctaTarget} onChange={(ctaTarget) => patch({ ctaTarget })} hint="#grid scrolls to the block with id “grid”; or a link like /sell." />
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={block.shine !== false} onCheckedChange={(shine) => patch({ shine })} /> Shine sweep animation
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={block.float !== false} onCheckedChange={(float) => patch({ float })} /> Floating art animation
          </label>
        </>
      )}

      {t === "countdown" && (
        <>
          <Text label="Label" value={block.label} onChange={(label) => patch({ label })} />
          <When label="Ends at" value={block.endsAt} onChange={(endsAt) => patch({ endsAt })} />
        </>
      )}

      {t === "text" && (
        <>
          <Text label="Small line above" value={block.eyebrow} onChange={(eyebrow) => patch({ eyebrow })} />
          <Text label="Line below" value={block.subtitle} onChange={(subtitle) => patch({ subtitle })} />
        </>
      )}

      {t === "offerStrip" && (
        <>
          {items.map((it, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">Tile {i + 1}</p>
                <Button type="button" size="icon" variant="ghost" aria-label="Remove tile" onClick={() => patch({ items: items.filter((_, k) => k !== i) })}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
              <Text label="Heading" value={it.title} onChange={(title) => setItem(i, { title: title ?? "" })} />
              <Text label="Small line" value={it.subtitle} onChange={(subtitle) => setItem(i, { subtitle })} />
              <Field label="Built-in icon">
                <Select value={OFFER_ICONS.some((o) => o.value === it.icon) ? it.icon : ""} onValueChange={(icon) => setItem(i, { icon })}>
                  <SelectTrigger className="h-9"><SelectValue placeholder="Own picture (below)" /></SelectTrigger>
                  <SelectContent>
                    {OFFER_ICONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <ThemeImageUploader
                label="Own icon (optional)"
                kind="icon"
                value={resolveMedia(it.icon)}
                onChange={(url) => setItem(i, { icon: url ?? undefined })}
              />
              <Field label="Opens">
                <LinkPicker value={it.link ?? ""} onChange={(link) => setItem(i, { link: link || undefined })} />
              </Field>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={items.length >= 8} onClick={() => patch({ items: [...items, { title: "New offer" }] })}>
            <Plus className="mr-1 h-4 w-4" /> Add tile
          </Button>
        </>
      )}

      {t === "heroDeal" && (
        <>
          <Field label="Deal product">
            <ProductPicker
              single
              selected={block.productId ? [block.productId] : []}
              onChange={(ids) => patch({ productId: ids[0], source: { ids } })}
            />
          </Field>
          <Text label="Sales line" value={block.tagline} onChange={(tagline) => patch({ tagline })} />
          <When label="Deal ends at" value={block.endsAt} onChange={(endsAt) => patch({ endsAt })} />
        </>
      )}

      {(t === "rail" || t === "grid") && <SourceEditor block={block} patch={patch} />}

      {t === "rail" && (
        <>
          <Text label="Line below the title" value={block.subtitle} onChange={(subtitle) => patch({ subtitle })} />
          <FilterEditor filter={block.filter} onChange={(filter) => patch({ filter })} />
          <Field label="Show at most">
            <Input type="number" min={1} max={30} value={block.limit ?? 12} onChange={(e) => patch({ limit: Number(e.target.value) || undefined })} />
          </Field>
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={!!block.tint} onCheckedChange={(v) => patch({ tint: v ? "#FFF6D6" : undefined })} /> Soft background colour
          </label>
          {block.tint && <ThemeColorPicker label="Background" value={block.tint} onChange={(tint) => patch({ tint })} />}
        </>
      )}

      {t === "grid" && (
        <>
          <p className="text-xs font-semibold">Filter chips</p>
          {chips.map((chip, i) => (
            <details key={`${i}-${chips.length}`} className="rounded-lg border p-3">
              <summary className="cursor-pointer text-xs font-medium">{chip.label || "Chip"}</summary>
              <div className="mt-2 space-y-2">
                <Text label="Chip name" value={chip.label} onChange={(label) => patch({ chips: chips.map((c, k) => (k === i ? { ...c, label: label ?? "" } : c)) })} />
                <FilterEditor filter={chip} onChange={(f) => patch({ chips: chips.map((c, k) => (k === i ? { ...f, label: c.label } : c)) })} />
                <Button type="button" variant="ghost" size="sm" className="text-red-600" onClick={() => patch({ chips: chips.filter((_, k) => k !== i) })}>
                  <Trash2 className="mr-1 h-4 w-4" /> Remove chip
                </Button>
              </div>
            </details>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={chips.length >= 12} onClick={() => patch({ chips: [...chips, { label: "New chip" }] })}>
            <Plus className="mr-1 h-4 w-4" /> Add chip
          </Button>
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={block.showSort !== false} onCheckedChange={(showSort) => patch({ showSort })} /> Show price sorting
          </label>
        </>
      )}
    </div>
  )
}
