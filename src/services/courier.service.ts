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
  createdAt: string
}

export interface CourierAvailability {
  available: boolean
  testMode: boolean
  brand: { name: string; color: string; tagline: string; logoUrl: string | null }
}

const q = (leg?: CourierLeg) => (leg ? { params: { leg } } : undefined)
const base = (kind: CourierKind, id: string) => `/admin/courier/${kind}/${id}`

export const courierApi = {
  status: () => api.get<ApiResponse<CourierAvailability>>("/admin/courier/status").then((r) => r.data.data),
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
