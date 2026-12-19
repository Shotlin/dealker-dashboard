/**
 * Sell & Exchange requests — admin management surface.
 *
 * Two SEPARATE sections that share one valuation engine:
 *   SELL      — a customer sells an old device.            /manage/sell-requests      codes SELL-…
 *   EXCHANGE  — a customer buys a new device and trades    /manage/exchange-requests  codes EXCH-…
 *               the old one in against it.
 * The backend scopes every call to its section, so one never returns the other's rows.
 *
 * Flow: model + IMEI → condition QA (scratches, age, bill / box / charger, screen & skin replaced …) →
 * server-computed value → vendors place offers → admin assigns, approves, completes.
 */

import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

export type RequestKind = "SELL" | "EXCHANGE"
export type SellRequestStatus = "PENDING" | "APPROVED" | "IN_PROGRESS" | "COMPLETED" | "REJECTED" | "CANCELLED"
export type SellRequestType = "SELL_TO_AB" | "BUY_NOW" | "EXCHANGE"
export type DeviceCondition = "EXCELLENT" | "GOOD" | "FAIR" | "POOR"
/** Old-device type key (Smartphone, Tablet, Laptop, Headphones … — managed under Exchange programmes). */
export type DeviceCategory = string
export type Scratches = "NONE" | "MINOR" | "MAJOR"

export interface DeviceQA {
  ageMonths: number
  screenScratches: Scratches
  bodyDents: boolean
  screenReplaced: boolean
  /** Back-panel / skin replaced or wrapped. */
  skinReplaced: boolean
  billAvailable: boolean
  boxAvailable: boolean
  chargerAvailable: boolean
  batteryHealth: number
  powersOn: boolean
}

export interface CatalogModel {
  id: string
  name: string
  category: DeviceCategory
  variants: string[]
  colors: string[]
  /** Base resale value (₹) for the top variant in mint condition. null = no catalogue price (the seller names his price). */
  basePrice: number | null
  isActive?: boolean
  brand?: string | null
  brandLogoUrl?: string | null
  series?: string | null
  saleEnabled?: boolean
  repairEnabled?: boolean
  displayOrder?: number
}

export interface VendorOffer {
  vendorId: string
  vendorName: string
  city: string
  rating: number
  distanceKm: number
  amount: number
  status: "OPEN" | "ACCEPTED" | "DECLINED"
}

export interface ExchangeOrder {
  id: string
  orderNumber: string
  status: string
  total: number | null
  linkedAt: string | null
}

export interface SellSettings {
  enabled: boolean
  rules: Record<string, number>
  defaultRules: Record<string, number>
  maxTotalDeductionPct: number
  variantStepPct: number
  maxImages: number
  maxVideos: number
  maxImageMb: number
  maxVideoMb: number
  /** When on, a request needs a passed QC before approval and an accepted valuation before completion. */
  qcRequiredForApproval: boolean
  /** Sell-your-phone journey. */
  offerWindowMinutes?: number
  maxOfferRefreshes?: number
  estimateSpreadPct?: number
  requireVendorFunding?: boolean
  pickupEnabled?: boolean
  dropoffEnabled?: boolean
  payoutWalletEnabled?: boolean
  payoutUpiEnabled?: boolean
  payoutBankEnabled?: boolean
}

export type EvidenceStage = "CUSTOMER_SUBMISSION" | "PICKUP_INSPECTION" | "TECHNICIAN_QC" | "FINAL_QC" | "DISPUTE"
  | "PAYMENT_PROOF" | "HANDOVER_SELFIE" | "SELLER_ID" | "SELLER_ID_BACK" | "SELLER_SELFIE" | "SELLER_INVOICE"
export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED"

export interface EvidenceMedia {
  id: string
  mediaType: "IMAGE" | "VIDEO"
  stage: EvidenceStage
  filename: string
  mimeType: string
  size: number
  checksum: string
  uploadedAt: string
  uploadedByRole: "CUSTOMER" | "ADMIN" | "VENDOR"
  attached: boolean
  verification: { status: VerificationStatus; note?: string; at: string | null }
  /** API-relative signed link (valid 30 min). Resolve with `mediaSrc()`. */
  url: string
}

export type QcStatus =
  | "NOT_STARTED" | "AWAITING_EVIDENCE" | "EVIDENCE_UPLOADED" | "INSPECTION_PENDING"
  | "INSPECTION_COMPLETE" | "PASSED" | "RECHECK" | "FAILED"
export type CustomerDecision = "NONE" | "PENDING" | "ACCEPTED" | "DECLINED"

export interface QcHistoryItem {
  at: string
  action: string
  from: string | null
  to: string | null
  note?: string
  actorRole: string | null
  actorName?: string
}

export interface RequestQc {
  status: QcStatus
  inspectorName?: string | null
  physicalCondition?: DeviceCondition | null
  imeiVerified?: boolean | null
  imeiObserved?: string | null
  screenCondition?: ScreenCondition | null
  batteryHealth?: number | null
  functionality?: Record<string, boolean>
  remarks?: string | null
  finalValuation?: number | null
  customerDecision: CustomerDecision
  inspectedAt?: string | null
  history: QcHistoryItem[]
}

export type ScreenCondition = "FLAWLESS" | "MINOR_SCRATCHES" | "MAJOR_SCRATCHES" | "CRACKED" | "DEAD_PIXELS"

export interface InspectionInput {
  physicalCondition: DeviceCondition
  screenCondition: ScreenCondition
  imeiVerified: boolean
  imeiObserved?: string
  batteryHealth?: number
  functionality: Record<string, boolean>
  remarks?: string
}

export interface ModelInput {
  name: string
  category: DeviceCategory
  variants: string[]
  colors: string[]
  basePrice?: number | null
  isActive?: boolean
  brand?: string | null
  series?: string | null
  saleEnabled?: boolean
  repairEnabled?: boolean
  displayOrder?: number
}

export interface TimelineEvent {
  label: string
  at: string
  done: boolean
}

export interface ExchangeDetails {
  newProduct: string
  newProductPrice: number
  tradeInValue: number
  payable: number
}

export type JourneyStage =
  | "LISTED" | "OFFER_ACCEPTED" | "PICKUP_REQUESTED" | "PICKUP_SCHEDULED" | "PICKED_UP" | "IN_TRANSIT" | "RECEIVED"
  | "INSPECTING" | "FINAL_PRICE" | "PAYOUT_PENDING" | "PAID" | "RETURNING" | "CLOSED"
export type VendorPaymentStatus = "NONE" | "PENDING" | "SUBMITTED" | "HELD" | "REFUNDING" | "REFUNDED"
export type PickupProvider = "DELHIVERY" | "SHIPROCKET" | "PORTER" | "BLUEDART" | "SELF"
export type PickupStatus = "PICKUP_SCHEDULED" | "PICKED_UP" | "IN_TRANSIT" | "RECEIVED" | "FAILED" | "CANCELLED"

/** Customer-facing journey of a SELL request (buyer payment, pickup, inspection price, payout). */
export interface SellJourney {
  stage: JourneyStage
  status: SellRequestStatus
  nextAction: string
  steps: Array<{ key: string; label: string; done: boolean; current: boolean; at: string | null }>
  ended: boolean
  estimate: { min: number | null; max: number | null; quote: number | null }
  offersCloseAt: string | null
  imeiVerifiedAt: string | null
  acceptedAt: string | null
  agreedPrice: number | null
  buyer: { name: string; phone?: string; address?: string } | null
  fulfilment: { mode: "PICKUP" | "DROP_OFF"; address: string | null; pincode: string | null; date: string | null; window: string | null; note: string | null } | null
  pickup: { provider: PickupProvider; awb: string | null; courier: string | null; trackingUrl: string | null; status: PickupStatus; providerStatus: string | null; scheduledAt: string | null; pickedUpAt: string | null; receivedAt: string | null } | null
  pickupEvents?: Array<{ status: string; providerStatus: string | null; note: string | null; at: string }>
  inspection: { status: string; finalValuation: number | null; customerDecision: string; originalPrice: number | null } | null
  payout: { method: "WALLET" | "UPI" | "BANK" | null; display: string | null; status: "NONE" | "PENDING" | "PROCESSING" | "PAID" | "FAILED"; amount: number | null; reference?: string; paidAt: string | null } | null
  vendorPayment?: { status: VendorPaymentStatus; heldAmount: number | null; amountDue: number | null }
  /** Seller documents status (files are in `media`). */
  sellerId?: { required: boolean; submitted: boolean; type: string | null; submittedAt: string | null } | null
  /** Direct deal: buyer pays the seller (UPI / cash) at the door or in store. */
  deal?: { mode: string; direct: boolean; store: boolean; sellerUpi: string | null; method: string | null; reference: string | null; amount: number | null; completedAt: string | null; amountDue: number | null } | null
  payments?: Array<{ id: string; kind: "VENDOR_FUNDING" | "CUSTOMER_PAYOUT" | "VENDOR_REFUND"; method: string; amount: number; status: string; reference: string | null; note: string | null; at: string }>
}

export interface FinanceRow {
  id: string; code: string; device: string; customer: string; vendor: string | null; amount: number | null; payoutAmount: number | null
  payoutMethod: string | null; payoutDisplay: string | null; vendorPaymentStatus: VendorPaymentStatus; heldAmount: number | null; updatedAt: string
}
export interface FinanceQueue { fundingToConfirm: FinanceRow[]; payoutsToSend: FinanceRow[]; refundsToSend: FinanceRow[] }
export interface BlockedImei { imei: string; reason: string; source: string; createdBy: string | null; createdAt: string }

export interface SellRequest {
  id: string
  code: string
  kind: RequestKind
  status: SellRequestStatus
  type: SellRequestType
  createdAt: string
  customer: { name: string; phone: string; email: string; city: string; totalRequests: number }
  device: { model: string; variant: string; color: string; category: DeviceCategory; imei: string }
  condition: DeviceCondition
  qa: DeviceQA
  description: string
  imageCount: number
  images?: string[]
  /** Private evidence (photos + QC video). Historical requests have `[]` and keep using `images`. */
  media?: EvidenceMedia[]
  videoCount?: number
  qc?: RequestQc
  deductions?: Array<{ label: string; pct: number }>
  finalPrice?: number | null
  /** Value the customer expects. */
  expectedPrice: number
  /** System-computed quote. */
  quote: number
  offers: VendorOffer[]
  assignedVendor: string | null
  exchange?: ExchangeDetails
  exchangeOrder?: ExchangeOrder | null
  timeline: TimelineEvent[]
  adminNote?: string
  journey?: SellJourney
}

export interface SellRequestStats {
  /** Sum of the system value of approved + completed requests (₹). */
  approvedValue: number
  /** EXCHANGE only: open or approved exchanges whose new-product order is not linked yet. */
  awaitingOrder?: number
  total: number
  pending: number
  approved: number
  rejected: number
  completed: number
  /** % change, requests created last 7d vs the 7d before. */
  trend: Record<"total" | "pending" | "approved" | "rejected" | "completed", number>
}

export interface SellRequestFilters {
  status?: string
  q?: string
  category?: string
  condition?: string
  type?: string
  page?: number
  limit?: number
}

export interface SellRequestList {
  items: SellRequest[]
  total: number
  page: number
  pages: number
  counts: Record<string, number>
}

export type SellRequestAction = "APPROVE" | "REJECT" | "CANCEL" | "REQUEST_INFO" | "ASSIGN_VENDOR" | "COMPLETE"

export interface CreateSellRequestInput {
  type: SellRequestType
  customer: { name: string; phone: string }
  model: string
  variant: string
  color: string
  imei: string
  qa: DeviceQA
  expectedPrice: number
  description?: string
  exchange?: { newProduct: string; newProductPrice: number }
  /** EXCHANGE only: order the customer already placed for the new product. */
  orderNumber?: string
  images?: string[]
  /** Ids of files uploaded through `evidenceApi.upload`. */
  mediaIds?: string[]
}

export interface QuoteResult {
  quote: number
  condition: DeviceCondition
  base: number
  totalPct: number
  deductions: Array<{ label: string; pct: number }>
}

export interface QuoteInput {
  model: string
  variant: string
  color: string
  qa: DeviceQA
}

export const DEFAULT_QA: DeviceQA = {
  ageMonths: 12,
  screenScratches: "NONE",
  bodyDents: false,
  screenReplaced: false,
  skinReplaced: false,
  billAvailable: true,
  boxAvailable: true,
  chargerAvailable: true,
  batteryHealth: 90,
  powersOn: true,
}

/** Luhn check — an IMEI is 15 digits. Mirrors the server rule for instant feedback only. */
export function isValidImei(v: string): boolean {
  if (!/^\d{15}$/.test(v)) return false
  let sum = 0
  for (let i = 0; i < 15; i++) {
    let n = Number(v[14 - i])
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9 }
    sum += n
  }
  return sum % 10 === 0
}

const BASES: Record<RequestKind, string> = { SELL: "/manage/sell-requests", EXCHANGE: "/manage/exchange-requests" }
const clean = (p: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== "all"))

const ACTION_PATH: Record<SellRequestAction, string> = {
  APPROVE: "approve",
  REJECT: "reject",
  CANCEL: "cancel",
  REQUEST_INFO: "request-info",
  ASSIGN_VENDOR: "assign-vendor",
  COMPLETE: "complete",
}

/** The API for one section. */
export function requestsApi(kind: RequestKind) {
  const BASE = BASES[kind]
  return {
    stats: () => api.get<ApiResponse<SellRequestStats>>(`${BASE}/stats`).then((r) => r.data.data),
    list: (f: SellRequestFilters) =>
      api.get<ApiResponse<SellRequestList>>(BASE, { params: clean({ ...f }) }).then((r) => r.data.data),
    get: (id: string) => api.get<ApiResponse<SellRequest>>(`${BASE}/${id}`).then((r) => r.data.data),
    create: (body: CreateSellRequestInput) => api.post<ApiResponse<SellRequest>>(BASE, body).then((r) => r.data.data),
    act: (id: string, action: SellRequestAction, payload?: { note?: string; vendorId?: string }) =>
      api.post<ApiResponse<SellRequest>>(`${BASE}/${id}/${ACTION_PATH[action]}`, {
        vendorId: payload?.vendorId,
        reason: payload?.note,
        message: payload?.note,
      }).then((r) => r.data.data),
    /** EXCHANGE only. */
    linkOrder: (id: string, orderNumber: string) =>
      api.post<ApiResponse<SellRequest>>(`${BASE}/${id}/link-order`, { orderNumber }).then((r) => r.data.data),
    models: () => api.get<ApiResponse<CatalogModel[]>>(`${BASE}/models`).then((r) => r.data.data),
    quote: (body: QuoteInput) => api.post<ApiResponse<QuoteResult>>(`${BASE}/quote`, body).then((r) => r.data.data),
  }
}

/** Sell-your-phone steps run by the buyer (vendor) or finance. */
const J = BASES.SELL
const jpost = (id: string, path: string, body: Record<string, unknown> = {}) => api.post<ApiResponse<SellJourney>>(`${J}/${id}/${path}`, body).then((r) => r.data.data)
export const journeyApi = {
  fundingConfirm: (id: string, b: { method?: string; reference?: string; idempotencyKey?: string }) => jpost(id, "vendor-payment/confirm", b),
  saveMarketPickup: (id: string, b: { provider: PickupProvider; awb?: string; courierName?: string; trackingUrl?: string; scheduledAt?: string; note?: string }) => jpost(id, "pickup", b),
  pickupStatus: (id: string, status: PickupStatus, note?: string) => jpost(id, "pickup/status", { status, note }),
  pickupSync: (id: string) => jpost(id, "pickup/sync"),
  received: (id: string) => jpost(id, "received"),
  returned: (id: string) => jpost(id, "returned"),
  payoutPaid: (id: string, reference: string) => jpost(id, "payout/paid", { reference }),
  payoutFailed: (id: string, reason: string) => jpost(id, "payout/failed", { reason }),
  refundPaid: (id: string, reference: string) => jpost(id, "refund/paid", { reference }),
  payoutDetails: (id: string) => api.get<ApiResponse<{ method: string; upiId?: string; holderName?: string; accountNumber?: string; ifsc?: string }>>(`${J}/${id}/payout/details`).then((r) => r.data.data),
  financeQueue: () => api.get<ApiResponse<FinanceQueue>>(`${J}/finance/queue`).then((r) => r.data.data),
  blocklist: (q = "") => api.get<ApiResponse<{ items: BlockedImei[]; total: number }>>(`${J}/imei-blocklist`, { params: q ? { q } : {} }).then((r) => r.data.data),
  block: (b: { imei: string; reason: string; source: string }) => api.post<ApiResponse<BlockedImei>>(`${J}/imei-blocklist`, b).then((r) => r.data.data),
  unblock: (imei: string) => api.delete(`${J}/imei-blocklist/${imei}`).then(() => undefined),
}

export const sellRequestsApi = requestsApi("SELL")
export const exchangeRequestsApi = requestsApi("EXCHANGE")

/** Valuation settings + device catalogue are shared by both sections and live under Sell. */
const SHARED = BASES.SELL
export const sellSettingsApi = {
  settings: () => api.get<ApiResponse<SellSettings>>(`${SHARED}/settings`).then((r) => r.data.data),
  updateSettings: (body: Partial<Pick<SellSettings, "enabled" | "rules" | "maxTotalDeductionPct" | "variantStepPct" | "maxImages" | "maxVideos" | "maxImageMb" | "maxVideoMb" | "qcRequiredForApproval">>) =>
    api.put<ApiResponse<SellSettings>>(`${SHARED}/settings`, body).then((r) => r.data.data),
  createModel: (body: ModelInput) => api.post<ApiResponse<CatalogModel>>(`${SHARED}/models`, body).then((r) => r.data.data),
  updateModel: (id: string, body: Partial<ModelInput>) => api.put<ApiResponse<CatalogModel>>(`${SHARED}/models/${id}`, body).then((r) => r.data.data),
}

// ── Exchange programmes (which products accept a trade-in, and which old devices count) ──

export type DeviceIcon = "phone" | "tablet" | "laptop" | "headphones" | "earbuds" | "watch" | "speaker" | "camera" | "console" | "other"
export interface ExchangeDeviceType {
  key: string
  label: string
  icon: DeviceIcon
  needsImei: boolean
  hasScreen: boolean
  hasBattery: boolean
  hasCamera: boolean
  sortOrder: number
  isActive: boolean
}
export interface ExchangeProgram {
  id: string
  name: string
  deviceTypes: string[]
  categoryIds: string[]
  productIds: string[]
  maxValuePct: number
  isActive: boolean
  sortOrder: number
  categories: Array<{ id: string; name: string }>
  products: Array<{ id: string; name: string }>
}
export interface ExchangeProgramInput {
  name: string
  deviceTypes: string[]
  categoryIds: string[]
  productIds?: string[]
  maxValuePct: number
  isActive?: boolean
}
const XB = BASES.EXCHANGE
export const exchangeProgramsApi = {
  types: () => api.get<ApiResponse<ExchangeDeviceType[]>>(`${XB}/types`).then((r) => r.data.data),
  createType: (body: Partial<ExchangeDeviceType>) => api.post<ApiResponse<ExchangeDeviceType>>(`${XB}/types`, body).then((r) => r.data.data),
  updateType: (key: string, body: Partial<ExchangeDeviceType>) => api.put<ApiResponse<ExchangeDeviceType>>(`${XB}/types/${encodeURIComponent(key)}`, body).then((r) => r.data.data),
  programs: () => api.get<ApiResponse<ExchangeProgram[]>>(`${XB}/programs`).then((r) => r.data.data),
  createProgram: (body: ExchangeProgramInput) => api.post<ApiResponse<ExchangeProgram>>(`${XB}/programs`, body).then((r) => r.data.data),
  updateProgram: (id: string, body: Partial<ExchangeProgramInput>) => api.put<ApiResponse<ExchangeProgram>>(`${XB}/programs/${id}`, body).then((r) => r.data.data),
  deleteProgram: (id: string) => api.delete(`${XB}/programs/${id}`).then(() => undefined),
}

/** Pull the backend's human message out of an axios error. */
export function apiMessage(err: unknown, fallback = "Something went wrong"): string {
  const e = err as { response?: { data?: { message?: string } }; message?: string }
  return e?.response?.data?.message || e?.message || fallback
}

// ── Evidence (photos + QC video) and request-level QC ───────────────────

/** Turn an API-relative signed link into a URL the browser can load. */
export function mediaSrc(path: string): string {
  if (/^https?:\/\//.test(path)) return path
  const base = process.env.NEXT_PUBLIC_API_URL || ""
  try {
    return new URL(path, base || (typeof window !== "undefined" ? window.location.origin : "http://localhost")).toString()
  } catch {
    return path
  }
}

/** The backend reports per-file problems in `data.files[0]`; fall back to the generic message. */
export function uploadErrorMessage(err: unknown): string {
  const e = err as { response?: { status?: number; data?: { message?: string; data?: { files?: Array<{ message?: string }> } } }; code?: string; message?: string }
  const perFile = e?.response?.data?.data?.files?.[0]?.message
  if (perFile) return perFile
  if (e?.response?.status === 413) return "The file is too large for the server. Ask an admin to check the upload limits."
  if (e?.response?.status === 401) return "Your session expired. Sign in again, then retry."
  if (e?.code === "ECONNABORTED" || e?.code === "ERR_NETWORK") return "Network problem — the upload did not finish. Retry."
  return e?.response?.data?.message || e?.message || "Upload failed"
}

/**
 * Evidence + QC calls for one section. Uploads are one file per request so each file has its own
 * progress and can be retried alone. Uploads use no client timeout: the shared axios instance
 * cancels every request after 15 s, which is shorter than a QC video takes on a mobile network.
 */
export function evidenceApi(kind: RequestKind) {
  const BASE = BASES[kind]
  return {
    upload: async (file: File, opts: { onProgress?: (pct: number) => void; signal?: AbortSignal } = {}) => {
      const fd = new FormData()
      fd.append("files", file, file.name)
      const r = await api.post<ApiResponse<{ files: Array<{ ok: boolean; media?: EvidenceMedia; message?: string }> }>>(`${BASE}/media`, fd, {
        timeout: 0,
        signal: opts.signal,
        onUploadProgress: (e) => { if (e.total) opts.onProgress?.(Math.min(99, Math.round((e.loaded / e.total) * 100))) },
      })
      const f = r.data.data.files[0]
      if (!f?.ok || !f.media) throw new Error(f?.message || "Upload failed")
      opts.onProgress?.(100)
      return f.media
    },
    discard: (mediaId: string) => api.delete(`${BASE}/media/${mediaId}`).then(() => undefined),
    attach: (id: string, mediaIds: string[], stage: EvidenceStage) =>
      api.post<ApiResponse<SellRequest>>(`${BASE}/${id}/media`, { mediaIds, stage }).then((r) => r.data.data),
    verify: (mediaId: string, status: VerificationStatus, note?: string) =>
      api.post<ApiResponse<EvidenceMedia>>(`${BASE}/media/${mediaId}/verify`, { status, note }).then((r) => r.data.data),
    link: (mediaId: string) => api.get<ApiResponse<EvidenceMedia>>(`${BASE}/media/${mediaId}/link`).then((r) => r.data.data),
    qcStart: (id: string, inspectorId?: string) => api.post(`${BASE}/${id}/qc/start`, { inspectorId }).then((r) => r.data.data),
    qcInspection: (id: string, body: InspectionInput) => api.post(`${BASE}/${id}/qc/inspection`, body).then((r) => r.data.data),
    qcDecision: (id: string, body: { result: "PASSED" | "RECHECK" | "FAILED"; note?: string; finalValuation?: number }) =>
      api.post(`${BASE}/${id}/qc/decision`, body).then((r) => r.data.data),
    qcReopen: (id: string, reason: string) => api.post(`${BASE}/${id}/qc/reopen`, { reason }).then((r) => r.data.data),
  }
}

// ── Device brands (logo, order, popular, on/off) — shared by Sell, Repair, Exchange and the vendor app ──
export interface DeviceBrand {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  popular: boolean
  sortOrder: number
  isActive: boolean
  models: number
}
export const deviceBrandsApi = {
  list: () => api.get<ApiResponse<DeviceBrand[]>>("/admin/devices/brands").then((r) => r.data.data),
  update: (id: string, body: Partial<Pick<DeviceBrand, "logoUrl" | "popular" | "isActive" | "sortOrder">>) =>
    api.patch<ApiResponse<DeviceBrand>>(`/admin/devices/brands/${id}`, body).then((r) => r.data.data),
}
