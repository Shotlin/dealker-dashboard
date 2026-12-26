/** Disputes & complaints — what the customer said and what the vendor said, for every order flow. */

import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

export type DisputeEntity = "refund_request" | "b2b_order" | "repair" | "ticket"
export type DisputeSource = "RETAIL" | "AUCTION" | "REPAIR" | "B2B" | "SUPPORT"

export interface Said {
  text: string | null
  label?: string | null
  at: string
  vendor_name?: string | null
  evidence?: Array<{ url?: string; kind?: string; type?: string }>
}

export interface Dispute {
  entity_type: DisputeEntity
  id: string
  source: DisputeSource
  reference: string
  title: string
  link: string
  status: string
  is_open: boolean
  /** Chat messages nobody on the team has read yet. */
  unread?: number
  /** Returns only: where the return is. */
  step?: import("@/types/refund-request.types").ReturnStep
  raised_at: string
  amount: number | null
  resolution?: string | null
  customer: { name: string | null; phone: string | null }
  vendors: Array<{ id: string; name: string; phone: string | null }>
  customer_says: Said[]
  vendor_says: Said[]
}

export const disputesApi = {
  list: (params: Record<string, unknown>) =>
    api
      .get<{ data: Dispute[]; meta: { page: number; total: number; totalPages: number } }>("/admin/disputes", {
        params: Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== undefined)),
      })
      .then((r) => r.data),
  /** null when this record has no dispute. */
  get: (type: DisputeEntity, id: string) =>
    api
      .get<ApiResponse<Dispute>>(`/admin/disputes/${type}/${id}`)
      .then((r) => r.data.data)
      .catch((e) => {
        if (e?.response?.status === 404) return null
        throw e
      }),
  addVendorNote: (type: DisputeEntity, id: string, body: { note: string; vendorId?: string }) =>
    api.post<ApiResponse<Dispute>>(`/admin/disputes/${type}/${id}/vendor-note`, body).then((r) => r.data.data),
}
