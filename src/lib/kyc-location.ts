/** Helpers for the KYC review screen: pick the best pin + address and build key-free map links. */

type Num = string | number | null | undefined
const num = (v: Num): number | null => {
  if (v === null || v === undefined || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** First valid pin (non-zero, in range) from the candidates, in order. */
export function pickPin(...cands: { lat?: Num; lng?: Num }[]): { lat: number; lng: number } | null {
  for (const c of cands) {
    const lat = num(c.lat), lng = num(c.lng)
    if (lat === null || lng === null) continue
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) continue
    return { lat, lng }
  }
  return null
}

export const osmEmbedUrl = (p: { lat: number; lng: number }) => {
  const dx = 0.006, dy = 0.004
  return `https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - dx},${p.lat - dy},${p.lng + dx},${p.lat + dy}&layer=mapnik&marker=${p.lat},${p.lng}`
}

export const googleMapsUrl = (pin: { lat: number; lng: number } | null, address: string) =>
  pin ? `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`

export const joinAddress = (...parts: (string | null | undefined)[]) => parts.map((s) => (s ?? "").trim()).filter(Boolean).join(", ")
