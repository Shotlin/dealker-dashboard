/** Products pinned into the vendor app's B2B market sections — admin API. */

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

export interface B2bSection {
  key: string
  title: string
  note: string
  listings: B2bListing[]
}

const base = "/admin/b2b/section-products"

export const listB2bSections = async () => (await api.get<ApiResponse<B2bSection[]>>(base)).data.data
export const setB2bSection = async (key: string, listingIds: string[]) =>
  (await api.put(`${base}/${key}`, { listingIds })).data.data as { key: string; listings: B2bListing[] }
export const searchB2bListings = async (search: string) =>
  (await api.get<ApiResponse<B2bListing[]>>(`${base}/listings`, { params: { search } })).data.data
