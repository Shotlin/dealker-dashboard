import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

/** Delhivery bookings (admin). One booking per order (and per leg for repairs). */
export type CourierKind = "seller" | "b2b" | "repair" | "sell" | "return"
export type CourierLeg = "FORWARD" | "REVERSE"

export interface CourierBooking {
  id: string
  kind: CourierKind
  orderId: string
  leg: CourierLeg
  courier: string
  awb: string | null
  status: string
  providerStatus: string | null
  trackingUrl: string | null
  labelDownloaded: boolean
  pickupRequested: boolean
  pickupAt: string | null
  needsPickupRequest: boolean
  testMode: boolean
  lastError: string | null
  /** What Delhivery charges Dealkr for this parcel (null when not known). */
  courierCost?: number | null
  createdAt: string
}

export interface CourierAvailability {
  available: boolean
  testMode: boolean
  brand: { name: string; color: string; tagline: string; logoUrl: string | null }
}

/** Where the customer's delivery charge comes from. OWN = Fees & Delivery formula, COURIER = Delhivery's live price. */
export type DeliveryFlow = "RETAIL" | "WHOLESALE"
export type DeliveryMode = "OWN" | "COURIER"
export interface DeliveryPricing { flow: DeliveryFlow; mode: DeliveryMode; backupPrice: number }
export interface DeliveryRate { price: number | null; reason: string | null }
export interface DeliveryRateInput { shopPin: string; customerPin: string; weightGrams: number; trip: CourierLeg; cod?: number }

const q = (leg?: CourierLeg) => (leg ? { params: { leg } } : undefined)
const base = (kind: CourierKind, id: string) => `/admin/courier/${kind}/${id}`

export const courierApi = {
  status: () => api.get<ApiResponse<CourierAvailability>>("/admin/courier/status").then((r) => r.data.data),
  pricing: () => api.get<ApiResponse<{ flows: DeliveryPricing[]; delhivery: CourierAvailability }>>("/admin/courier/pricing").then((r) => r.data.data),
  savePricing: ({ flow, mode, backupPrice }: DeliveryPricing) => api.put<ApiResponse<DeliveryPricing>>(`/admin/courier/pricing/${flow}`, { mode, backupPrice }).then((r) => r.data.data),
  rate: (input: DeliveryRateInput) => api.get<ApiResponse<DeliveryRate>>("/admin/courier/rate", { params: input }).then((r) => r.data.data),
  cost: (kind: CourierKind, id: string, weightGrams: number, leg?: CourierLeg) => api.get<ApiResponse<DeliveryRate>>(`${base(kind, id)}/cost`, { params: { leg, weightGrams } }).then((r) => r.data.data),
  get: (kind: CourierKind, id: string, leg?: CourierLeg) => api.get<ApiResponse<CourierBooking | null> & { suggestedWeightGrams?: number | null }>(base(kind, id), q(leg))
    .then((r) => ({ booking: r.data.data, suggestedWeightGrams: r.data.suggestedWeightGrams ?? null })),
  book: (kind: CourierKind, id: string, weightGrams: number, leg?: CourierLeg) => api.post<ApiResponse<CourierBooking>>(`${base(kind, id)}/book`, { leg, weightGrams }).then((r) => r.data.data),
  pickup: (kind: CourierKind, id: string, body: { date?: string; leg?: CourierLeg }) => api.post<ApiResponse<CourierBooking>>(`${base(kind, id)}/pickup`, body).then((r) => r.data.data),
  track: (kind: CourierKind, id: string, leg?: CourierLeg) => api.post<ApiResponse<{ booking: CourierBooking } | null>>(`${base(kind, id)}/track`, { leg }).then((r) => r.data.data),
  cancel: (kind: CourierKind, id: string, leg?: CourierLeg) => api.post<ApiResponse<CourierBooking | null>>(`${base(kind, id)}/cancel`, { leg }).then((r) => r.data.data),
  /** Opens the real Delhivery label PDF in a new tab (the request carries the admin's login, so it is fetched as a blob). */
  async openLabel(kind: CourierKind, id: string, leg?: CourierLeg) {
    const res = await api.get(`${base(kind, id)}/label.pdf`, { ...q(leg), responseType: "blob" })
    const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }))
    window.open(url, "_blank", "noopener")
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  },
}
