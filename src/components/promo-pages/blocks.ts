/**
 * Block schema of a promo page. Mirrors the customer app
 * (`dealker-app/lib/features/promo/domain/promo_page.dart`): change both together.
 */

export type BlockType = "hero" | "countdown" | "offerStrip" | "text" | "heroDeal" | "rail" | "grid"

export interface PromoSource {
  query?: string
  categoryId?: string
  ids?: string[]
}

export interface PromoFilter {
  match?: string[]
  exclude?: string[]
  conditions?: string[]
  minPrice?: number
  maxPrice?: number
  inStockOnly?: boolean
}

export type PromoFilterChip = PromoFilter & { label: string }

export interface PromoOfferItem {
  title: string
  subtitle?: string
  icon?: string
  link?: string
}

/** One flat shape for every block: each type reads only its own keys. */
export interface PromoBlock {
  id: string
  type: BlockType
  title?: string
  subtitle?: string
  eyebrow?: string
  // hero
  highlight?: string
  imageUrl?: string
  gradient?: string[]
  endsAt?: string
  ctaLabel?: string
  ctaTarget?: string
  shine?: boolean
  float?: boolean
  // countdown
  label?: string
  // offer strip
  items?: PromoOfferItem[]
  // products
  source?: PromoSource
  filter?: PromoFilter
  productId?: string
  tagline?: string
  limit?: number
  tint?: string
  chips?: PromoFilterChip[]
  showSort?: boolean
}

export const BLOCK_META: Record<BlockType, { name: string; hint: string }> = {
  hero: { name: "Hero banner", hint: "Big art, headline, offer line and timer" },
  offerStrip: { name: "Offer strip", hint: "Small tiles: exchange, assured, delivery" },
  heroDeal: { name: "Deal of the day", hint: "One product you pick, shown large" },
  rail: { name: "Product rail", hint: "Sideways row of products" },
  grid: { name: "Product grid", hint: "All products with filter chips and sort" },
  countdown: { name: "Countdown", hint: "“Offer ends in” timer" },
  text: { name: "Heading", hint: "A title and a line of text" },
}

export const OFFER_ICONS = [
  { value: "asset:assets/exchange/swap.png", label: "Exchange" },
  { value: "asset:assets/cart/verified.png", label: "Assured" },
  { value: "asset:assets/cart/van.png", label: "Delivery" },
]

export const CONDITIONS = [
  { value: "NEW", label: "Brand new" },
  { value: "REFURBISHED", label: "Refurbished" },
  { value: "OPEN_BOX", label: "Open box" },
  { value: "USED", label: "Pre-owned" },
]

const ACCESSORY_WORDS = ["adapter", "charger", "glass", "cover", "cable"]

export function newBlockId(type: BlockType): string {
  return `${type}_${Math.random().toString(36).slice(2, 8)}`
}

/** A ready-to-edit block; `brand` seeds the product search. */
export function newBlock(type: BlockType, brand: string): PromoBlock {
  const id = newBlockId(type)
  const source: PromoSource = { query: brand }
  switch (type) {
    case "hero":
      return { id, type, title: "Big Sale", highlight: "Up to 50% off", gradient: ["#00103D", "#02266E"], ctaLabel: "Shop all deals" }
    case "countdown":
      return { id, type, label: "Offer ends in" }
    case "offerStrip":
      return { id, type, items: [{ title: "Dealkr Assured", subtitle: "Quality checked", icon: OFFER_ICONS[1].value }] }
    case "text":
      return { id, type, title: "New heading" }
    case "heroDeal":
      return { id, type, title: "Deal of the day", source }
    case "rail":
      return { id, type, title: "Top picks", source }
    case "grid":
      return { id, type, title: "All deals", source, chips: [{ label: "All" }] }
  }
}

/** The starting layout of a brand new page. */
export function starterBlocks(title: string, brand: string): PromoBlock[] {
  return [
    { ...newBlock("hero", brand), title, eyebrow: `${brand.toUpperCase()} STORE`, ctaTarget: "#grid" },
    newBlock("offerStrip", brand),
    { ...newBlock("rail", brand), title: `Top ${brand} picks`, filter: { exclude: ACCESSORY_WORDS } },
    { ...newBlock("grid", brand), id: "grid", title: `All ${brand} deals` },
  ]
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60)
}

export interface PromoProduct {
  id: string
  name: string
  brand: string
  price: number
  mrp: number
  inStock: boolean
  image: string | null
  soldBy: string
  condition: string
}

export function toPreviewProduct(raw: Record<string, unknown>): PromoProduct {
  const num = (v: unknown) => Number(v) || 0
  const mrp = num(raw.price)
  const sale = num(raw.sale_price ?? raw.salePrice)
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    brand: String(raw.brand ?? ""),
    price: sale > 0 ? sale : mrp,
    mrp,
    inStock: num(raw.stock_quantity ?? raw.stockQuantity) > 0,
    image: (raw.thumbnail_url as string) || (raw.thumbnailUrl as string) || null,
    soldBy: String(raw.sold_by ?? raw.soldBy ?? ""),
    condition: String(raw.condition ?? "").toUpperCase(),
  }
}

export function sourceKey(source: PromoSource | undefined): string {
  if (source?.ids?.length) return `ids:${source.ids.join(",")}`
  if (source?.query) return `q:${source.query}`
  if (source?.categoryId) return `c:${source.categoryId}`
  return ""
}

/** Same rules as the app's `applyPromoFilter`. */
export function applyFilter(items: PromoProduct[], filter: PromoFilter | undefined, dedupe = true): PromoProduct[] {
  const f = filter ?? {}
  const kept = items.filter((p) => {
    const name = p.name.toLowerCase()
    if (f.match?.length && !f.match.some((m) => name.includes(m.toLowerCase()))) return false
    if (f.exclude?.some((m) => name.includes(m.toLowerCase()))) return false
    if (f.conditions?.length) {
      const c = p.condition || "NEW"
      if (!f.conditions.some((x) => c === x || c.startsWith(`${x}_`))) return false
    }
    if (f.minPrice != null && p.price < f.minPrice) return false
    if (f.maxPrice != null && p.price > f.maxPrice) return false
    if (f.inStockOnly && !p.inStock) return false
    return true
  })
  if (!dedupe) return kept
  const best = new Map<string, PromoProduct>()
  for (const p of kept) {
    const key = `${p.name.trim().toLowerCase()}|${p.condition || "NEW"}`
    const cur = best.get(key)
    if (!cur || (p.inStock && !cur.inStock) || (p.inStock === cur.inStock && p.price < cur.price)) best.set(key, p)
  }
  return Array.from(best.values())
}

/** Server paths (`/promo-assets/…`, `/uploads/…`) are relative to the API host. */
export function resolveMedia(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith("asset:")) return null
  if (!url.startsWith("/")) return url
  try {
    return new URL(url, process.env.NEXT_PUBLIC_API_URL).toString()
  } catch {
    return url
  }
}
