"use client"

/**
 * TanStack Query bindings for the two separate sections (SELL, EXCHANGE).
 * Every key carries the section, so a mutation in one never refetches or touches the other.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  apiMessage,
  deviceBrandsApi,
  evidenceApi,
  exchangeProgramsApi,
  type ExchangeDeviceType,
  type ExchangeProgramInput,
  journeyApi,
  requestsApi,
  sellSettingsApi,
  type CreateSellRequestInput,
  type EvidenceStage,
  type InspectionInput,
  type VerificationStatus,
  type ModelInput,
  type QuoteInput,
  type RequestKind,
  type SellRequestAction,
  type SellRequestFilters,
} from "@/services/sell-requests.service"

export const requestKeys = {
  section: (k: RequestKind) => ["requests", k] as const,
  stats: (k: RequestKind) => ["requests", k, "stats"] as const,
  list: (k: RequestKind, f: SellRequestFilters) => ["requests", k, "list", f] as const,
  detail: (k: RequestKind, id: string) => ["requests", k, "detail", id] as const,
  quote: (k: RequestKind, q: QuoteInput) => ["requests", k, "quote", q] as const,
  models: ["requests", "models"] as const,
  settings: ["requests", "settings"] as const,
}

export const useRequestStats = (kind: RequestKind) =>
  useQuery({ queryKey: requestKeys.stats(kind), queryFn: requestsApi(kind).stats })

export const useRequestList = (kind: RequestKind, filters: SellRequestFilters) =>
  useQuery({
    queryKey: requestKeys.list(kind, filters),
    queryFn: () => requestsApi(kind).list(filters),
    placeholderData: (prev) => prev,
  })

export const useRequest = (kind: RequestKind, id: string | null) =>
  useQuery({
    queryKey: requestKeys.detail(kind, id ?? ""),
    queryFn: () => requestsApi(kind).get(id as string),
    enabled: !!id,
  })

export function useRequestAction(kind: RequestKind) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; action: SellRequestAction; note?: string; vendorId?: string }) =>
      requestsApi(kind).act(v.id, v.action, { note: v.note, vendorId: v.vendorId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: requestKeys.section(kind) })
      toast.success("Request updated")
    },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useCreateRequest(kind: RequestKind) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSellRequestInput) => requestsApi(kind).create(input),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: requestKeys.section(kind) })
      toast.success(`${r.code} created`)
    },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

/** EXCHANGE only. */
export function useLinkOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; orderNumber: string }) => requestsApi("EXCHANGE").linkOrder(v.id, v.orderNumber),
    onSuccess: () => { qc.invalidateQueries({ queryKey: requestKeys.section("EXCHANGE") }); toast.success("Order linked") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export const useCatalogModels = (kind: RequestKind) =>
  useQuery({ queryKey: [...requestKeys.models, kind], queryFn: requestsApi(kind).models, staleTime: 5 * 60_000 })

/** Live server-side valuation for the create wizard. */
export const useRequestQuote = (kind: RequestKind, q: QuoteInput, enabled: boolean) =>
  useQuery({
    queryKey: requestKeys.quote(kind, q),
    queryFn: () => requestsApi(kind).quote(q),
    enabled,
    staleTime: 30_000,
  })

// ── shared settings + catalogue (edited from the Sell section) ─────────

export const useSellSettings = (enabled = true) => useQuery({ queryKey: requestKeys.settings, queryFn: sellSettingsApi.settings, enabled })

export function useUpdateSellSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: sellSettingsApi.updateSettings,
    onSuccess: () => { qc.invalidateQueries({ queryKey: requestKeys.settings }); toast.success("Settings saved — new quotes use them immediately") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useSaveSellModel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id?: string; body: Partial<ModelInput> }) =>
      v.id ? sellSettingsApi.updateModel(v.id, v.body) : sellSettingsApi.createModel(v.body as ModelInput),
    onSuccess: () => { qc.invalidateQueries({ queryKey: requestKeys.models }); toast.success("Model saved") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export const useSellModels = () =>
  useQuery({ queryKey: [...requestKeys.models, "admin"], queryFn: requestsApi("SELL").models, staleTime: 60_000 })

// ── evidence + QC ───────────────────────────────────────────────────────

function useRefreshRequest(kind: RequestKind) {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: requestKeys.section(kind) })
}

export function useAttachEvidence(kind: RequestKind) {
  const refresh = useRefreshRequest(kind)
  return useMutation({
    mutationFn: (v: { id: string; mediaIds: string[]; stage: EvidenceStage }) => evidenceApi(kind).attach(v.id, v.mediaIds, v.stage),
    onSuccess: () => { refresh(); toast.success("Evidence added") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useVerifyEvidence(kind: RequestKind) {
  const refresh = useRefreshRequest(kind)
  return useMutation({
    mutationFn: (v: { mediaId: string; status: VerificationStatus; note?: string }) => evidenceApi(kind).verify(v.mediaId, v.status, v.note),
    onSuccess: () => refresh(),
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export type QcCall =
  | { type: "start"; id: string }
  | { type: "inspection"; id: string; body: InspectionInput }
  | { type: "decision"; id: string; result: "PASSED" | "RECHECK" | "FAILED"; note?: string; finalValuation?: number }
  | { type: "reopen"; id: string; reason: string }

export function useQcAction(kind: RequestKind) {
  const refresh = useRefreshRequest(kind)
  return useMutation({
    mutationFn: (c: QcCall) => {
      const api = evidenceApi(kind)
      switch (c.type) {
        case "start": return api.qcStart(c.id)
        case "inspection": return api.qcInspection(c.id, c.body)
        case "decision": return api.qcDecision(c.id, { result: c.result, note: c.note, finalValuation: c.finalValuation })
        case "reopen": return api.qcReopen(c.id, c.reason)
      }
    },
    onSuccess: () => { refresh(); toast.success("QC updated") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

// ── Sell-your-phone journey (buyer steps + finance) ─────────────────────

export type JourneyCall =
  | { type: "fundingConfirm"; id: string; method?: string; reference?: string }
  | { type: "pickup"; id: string; provider: "DELHIVERY" | "SHIPROCKET" | "PORTER" | "BLUEDART" | "SELF"; awb?: string; courierName?: string; trackingUrl?: string; scheduledAt?: string }
  | { type: "pickupStatus"; id: string; status: "PICKED_UP" | "IN_TRANSIT" | "RECEIVED" | "FAILED" | "CANCELLED" }
  | { type: "pickupSync"; id: string }
  | { type: "received"; id: string }
  | { type: "returned"; id: string }
  | { type: "payoutPaid"; id: string; reference: string }
  | { type: "payoutFailed"; id: string; reason: string }
  | { type: "refundPaid"; id: string; reference: string }

export function useJourneyAction(success = "Updated") {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (c: JourneyCall) => {
      switch (c.type) {
        case "fundingConfirm": return journeyApi.fundingConfirm(c.id, { method: c.method, reference: c.reference, idempotencyKey: crypto.randomUUID() })
        case "pickup": return journeyApi.saveMarketPickup(c.id, c)
        case "pickupStatus": return journeyApi.pickupStatus(c.id, c.status)
        case "pickupSync": return journeyApi.pickupSync(c.id)
        case "received": return journeyApi.received(c.id)
        case "returned": return journeyApi.returned(c.id)
        case "payoutPaid": return journeyApi.payoutPaid(c.id, c.reference)
        case "payoutFailed": return journeyApi.payoutFailed(c.id, c.reason)
        case "refundPaid": return journeyApi.refundPaid(c.id, c.reference)
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["requests"] }); qc.invalidateQueries({ queryKey: ["sell-finance"] }); toast.success(success) },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export const useFinanceQueue = () => useQuery({ queryKey: ["sell-finance", "queue"], queryFn: journeyApi.financeQueue, refetchInterval: 60_000 })
export const useBlocklist = (q: string) => useQuery({ queryKey: ["sell-finance", "blocklist", q], queryFn: () => journeyApi.blocklist(q), placeholderData: (p) => p })

export function useBlockImei() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (b: { imei: string; reason: string; source: string }) => journeyApi.block(b),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["sell-finance", "blocklist"] }); toast.success("IMEI blocked") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useUnblockImei() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (imei: string) => journeyApi.unblock(imei),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["sell-finance", "blocklist"] }); toast.success("IMEI removed from the blocklist") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

// ── exchange programmes ─────────────────────────────────────────────────

const xKeys = { types: ["exchange", "types"] as const, programs: ["exchange", "programs"] as const }

export const useExchangeTypes = () => useQuery({ queryKey: xKeys.types, queryFn: exchangeProgramsApi.types, staleTime: 60_000 })
export const useExchangePrograms = () => useQuery({ queryKey: xKeys.programs, queryFn: exchangeProgramsApi.programs })

export function useSaveExchangeType() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { key?: string; body: Partial<ExchangeDeviceType> }) =>
      v.key ? exchangeProgramsApi.updateType(v.key, v.body) : exchangeProgramsApi.createType(v.body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: xKeys.types }); toast.success("Device type saved") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useSaveExchangeProgram() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id?: string; body: Partial<ExchangeProgramInput> }) =>
      v.id ? exchangeProgramsApi.updateProgram(v.id, v.body) : exchangeProgramsApi.createProgram(v.body as ExchangeProgramInput),
    onSuccess: () => { qc.invalidateQueries({ queryKey: xKeys.programs }); toast.success("Exchange programme saved — the product pages update immediately") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useDeleteExchangeProgram() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: exchangeProgramsApi.deleteProgram,
    onSuccess: () => { qc.invalidateQueries({ queryKey: xKeys.programs }); toast.success("Programme removed") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}

export function useDeviceBrands() {
  return useQuery({ queryKey: ["device-brands"], queryFn: deviceBrandsApi.list, staleTime: 60_000 })
}
export function useSaveDeviceBrand() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; body: Parameters<typeof deviceBrandsApi.update>[1] }) => deviceBrandsApi.update(v.id, v.body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["device-brands"] }); qc.invalidateQueries({ queryKey: requestKeys.models }); toast.success("Brand saved") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}
