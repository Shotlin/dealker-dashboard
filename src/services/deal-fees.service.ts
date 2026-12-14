/** Lead fees and commissions on vendor deals (sell, repair, bulk repair, auction). */

import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

export type DealSection = "SELL" | "REPAIR" | "BULK_REPAIR" | "AUCTION" | "DEMAND" | "PRODUCT"
export interface LeadSlab { upTo: number | null; fee: number }
export interface CommissionSlab { upTo: number | null; type: "PERCENT" | "FLAT"; value: number }

export interface DealFeeSetting {
  section: DealSection
  label: string
  enabled: boolean
  leadSlabs: LeadSlab[]
  commissionSlabs: CommissionSlab[]
  leadCap: number | null
  graceDays: number
  updatedAt: string | null
}

export type LeadStatus = "DUE" | "PAID" | "WAIVED" | "REFUNDED" | "FREE"
export type CommissionStatus = "PENDING" | "DUE" | "PAID" | "WAIVED" | "NONE"

export interface DealCharge {
  id: string
  section: DealSection
  sectionLabel: string
  dealCode: string
  title: string
  dealAmount: number
  leadFee: number
  leadStatus: LeadStatus
  commission: number
  commissionStatus: CommissionStatus
  commissionDueAt: string | null
  overdue: boolean
  cancelled: boolean
  createdAt: string
  vendorName: string
  paidInApp: number
}

export interface DealChargePage {
  items: DealCharge[]
  total: number
  page: number
  pages: number
  summary: { leadCollected: number; commissionCollected: number; commissionDue: number; commissionOverdue: number }
  needsReview: Array<{ orderId: string; paymentId: string | null; amount: number; note: string | null; vendorName: string; at: string }>
}

export const dealFeesApi = {
  settings: () => api.get<ApiResponse<DealFeeSetting[]>>("/admin/deal-fees/settings").then((r) => r.data.data),
  save: (section: DealSection, body: Partial<DealFeeSetting>) =>
    api.put<ApiResponse<DealFeeSetting>>(`/admin/deal-fees/settings/${section}`, body).then((r) => r.data.data),
  charges: (params: { status: string; section: string; q: string; page: number }) =>
    api
      .get<ApiResponse<DealChargePage>>("/admin/deal-fees/charges", {
        params: Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "")),
      })
      .then((r) => r.data.data),
  act: (id: string, body: { action: "WAIVE" | "MARK_PAID" | "REFUND"; part: "LEAD" | "COMMISSION"; note: string }) =>
    api.post<ApiResponse<DealCharge>>(`/admin/deal-fees/charges/${id}`, body).then((r) => r.data.data),
}
