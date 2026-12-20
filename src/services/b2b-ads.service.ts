/** Ad blocks on the vendor app's B2B market home — admin API. */

import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

export interface B2bListing {
  id: string
  name: string
  brand: string | null
  condition: string | null
  thumbnail_url: string | null
  storage: string | null
  wholesale_price: number
  retail_price: number | null
  moq: number
  stock: number
  discount_pct: number | null
  seller: { id: string; name: string; city: string | null }
}

export interface B2bAd {
  id: string
  title: string
  subtitle: string | null
  bannerUrl: string | null
  bgColor: string
  listingIds: string[]
  sortOrder: number
  isActive: boolean
  listings: B2bListing[]
}

export type B2bAdDraft = Partial<Pick<B2bAd, "title" | "subtitle" | "bannerUrl" | "bgColor" | "listingIds" | "isActive" | "sortOrder">>

const base = "/admin/b2b/home-ads"

export const listB2bAds = async () => (await api.get<ApiResponse<B2bAd[]>>(base)).data.data
export const createB2bAd = async (d: B2bAdDraft) => (await api.post(base, d)).data.data
export const saveB2bAd = async (id: string, d: B2bAdDraft) => (await api.put(`${base}/${id}`, d)).data.data
export const deleteB2bAd = async (id: string) => { await api.delete(`${base}/${id}`) }
export const searchB2bListings = async (search: string) =>
  (await api.get<ApiResponse<B2bListing[]>>(`${base}/listings`, { params: { search } })).data.data
