/** Repair courier charges: the rules that decide who pays, and every charge they produced. All amounts come from the server. */
import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

export type CourierPayer = "CUSTOMER" | "VENDOR" | "COMPANY"
export type CourierPrice = "LIVE" | "FIXED"
export type CourierTrip = "PICKUP" | "DELIVERY"
export type CourierChargeStatus = "PLANNED" | "DUE" | "PAID" | "WAIVED" | "COVERED" | "NOT_USED" | "CANCELLED"

export interface CourierRuleLeg { payer: CourierPayer; price: CourierPrice; amount: number }
export interface CourierRule {
  id: string; name: string; channel: "ALL" | "B2C" | "B2B"; minTotal: number | null; maxTotal: number | null
  pickup: CourierRuleLeg; delivery: CourierRuleLeg; isActive: boolean; sortOrder: number; updatedAt: string
}
export type CourierRuleInput = Omit<CourierRule, "id" | "sortOrder" | "updatedAt">

export interface CourierCharge {
  id: string; leg: CourierTrip; payer: CourierPayer; priceMode: CourierPrice; priceSource: "DELHIVERY" | "FIXED" | "BACKUP" | null; ruleName: string | null
  amount: number; courierCost: number | null; weightGrams: number | null; awb: string | null; status: CourierChargeStatus
  shopOwes: number; shopPaidAt: string | null; note: string | null; createdAt: string
}
export interface CourierChargeRow extends CourierCharge { requestId: string; code: string; repairStatus: string; channel: "B2C" | "B2B"; customer: string; shop: string | null }
export interface CourierChargePage {
  items: CourierChargeRow[]; total: number; page: number; pages: number
  summary: { courierCost: number; costUnknown: number; customerPaid: number; customerDue: number; shopPaid: number; shopDue: number; dealkrPaid: number }
}

export const PAYER_LABEL: Record<CourierPayer, string> = { CUSTOMER: "Customer", VENDOR: "Repair shop", COMPANY: "Dealkr" }
export const TRIP_LABEL: Record<CourierTrip, string> = { PICKUP: "Pickup", DELIVERY: "Delivery" }

const BASE = "/manage/repairs"
const clean = (p: Record<string, unknown>) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v != null))
const unwrap = <T,>(r: { data: ApiResponse<T> }) => r.data.data

export const repairCourierApi = {
  rules: () => api.get<ApiResponse<CourierRule[]>>(`${BASE}/config/courier-rules`).then(unwrap),
  saveRule: (id: string | null, b: Partial<CourierRuleInput>) =>
    (id ? api.put<ApiResponse<CourierRule>>(`${BASE}/config/courier-rules/${id}`, b) : api.post<ApiResponse<CourierRule>>(`${BASE}/config/courier-rules`, b)).then(unwrap),
  deleteRule: (id: string) => api.delete(`${BASE}/config/courier-rules/${id}`).then(() => undefined),
  orderRules: (ids: string[]) => api.put<ApiResponse<CourierRule[]>>(`${BASE}/config/courier-rules/order`, { ids }).then(unwrap),
  charges: (f: Record<string, unknown>) => api.get<ApiResponse<CourierChargePage>>(`${BASE}/courier-charges`, { params: clean(f) }).then(unwrap),
  act: (id: string, action: "WAIVE" | "RECEIVED", note: string) => api.post(`${BASE}/courier-charges/${id}/action`, { action, note }).then(() => undefined),
}
