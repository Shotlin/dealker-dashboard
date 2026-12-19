/** Brand / offer landing pages — admin API, plus the product reads the phone preview needs. */

import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"
import type { PromoBlock, PromoProduct, PromoSource } from "@/components/promo-pages/blocks"
import { sourceKey, toPreviewProduct } from "@/components/promo-pages/blocks"

export interface PromoPage {
  id: string
  slug: string
  title: string
  accent: string
  blocks: PromoBlock[]
  isLive: boolean
  hasUnpublishedChanges: boolean
  publishedAt: string | null
  updatedAt: string
}

export type PromoPageDraft = Pick<PromoPage, "title" | "accent" | "blocks">

const base = "/admin/promo-pages"
const one = async (p: Promise<{ data: ApiResponse<PromoPage> }>) => (await p).data.data

export const listPromoPages = async () => (await api.get<ApiResponse<PromoPage[]>>(base)).data.data
export const getPromoPage = (id: string) => one(api.get(`${base}/${id}`))
export const createPromoPage = (input: PromoPageDraft & { slug: string }) => one(api.post(base, input))
export const savePromoPage = (id: string, draft: PromoPageDraft) => one(api.put(`${base}/${id}`, draft))
export const publishPromoPage = (id: string) => one(api.post(`${base}/${id}/publish`, {}))
export const unpublishPromoPage = (id: string) => one(api.post(`${base}/${id}/unpublish`, {}))
export const deletePromoPage = async (id: string) => { await api.delete(`${base}/${id}`) }

/** The same public endpoints the app reads, so the preview shows what a customer gets. */
export async function fetchSourceProducts(source: PromoSource): Promise<PromoProduct[]> {
  const key = sourceKey(source)
  if (!key) return []
  if (source.ids?.length) {
    const found = await Promise.all(
      source.ids.map((id) => api.get(`/products/${id}`).then((r) => r.data?.data).catch(() => null)),
    )
    return found.filter(Boolean).map((p) => toPreviewProduct(p.product ?? p))
  }
  const res = source.query
    ? await api.get("/products/search", { params: { q: source.query, limit: 50 } })
    : await api.get(`/categories/${source.categoryId}/products`, { params: { page: 1, limit: 50 } })
  let list = res.data?.data
  if (list && !Array.isArray(list)) list = list.products ?? list.items ?? list.data
  return (Array.isArray(list) ? list : []).map(toPreviewProduct)
}
