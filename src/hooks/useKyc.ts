"use client"

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { kycApi } from "@/services/kyc.admin.service"
import type { KycAction } from "@/types/kyc.types"

const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Something went wrong"

export const useKycSummary = () => useQuery({ queryKey: ["kyc", "summary"], queryFn: kycApi.summary, refetchInterval: 60_000 })
export const useKycList = (p: Record<string, unknown>) => useQuery({ queryKey: ["kyc", "list", p], queryFn: () => kycApi.list(p), placeholderData: keepPreviousData })
export const useKycDetail = (id: string | null) => useQuery({ queryKey: ["kyc", "detail", id], queryFn: () => kycApi.detail(id as string), enabled: Boolean(id) })

export function useKycActions(id: string) {
  const qc = useQueryClient()
  const refresh = () => { qc.invalidateQueries({ queryKey: ["kyc"] }); qc.invalidateQueries({ queryKey: ["marketplace-summary"] }) }
  return {
    review: useMutation({
      mutationFn: (b: { action: KycAction; comments?: string; override?: boolean }) => kycApi.review(id, b),
      onSuccess: (_d, v) => { refresh(); toast.success({ START_REVIEW: "Review started", APPROVE: "Vendor verified", ACTIVATE: "Store is live", REQUEST_CORRECTION: "Sent back to the vendor", REJECT: "Application rejected", SUSPEND: "Vendor suspended", REINSTATE: "Vendor reinstated" }[v.action]) },
      onError: (e) => toast.error(errMsg(e)),
    }),
    reviewDoc: useMutation({
      mutationFn: ({ docId, ...b }: { docId: string; status: "VERIFIED" | "REJECTED" | "PENDING"; reason?: string }) => kycApi.reviewDoc(id, docId, b),
      onSuccess: refresh, onError: (e) => toast.error(errMsg(e)),
    }),
    setActive: useMutation({
      mutationFn: (b: { active: boolean; comments?: string }) => kycApi.setActive(id, b.active, b.comments),
      onSuccess: (_d, v) => { refresh(); toast.success(v.active ? "Vendor is active and the store is live" : "Vendor deactivated, the store is offline") },
      onError: (e) => toast.error(errMsg(e)),
    }),
    shopActive: useMutation({
      mutationFn: (b: { shopId: string; active: boolean }) => kycApi.setShopActive(id, b.shopId, b.active),
      onSuccess: (_d, v) => { refresh(); toast.success(v.active ? "Shop is on" : "Shop is off") },
      onError: (e) => toast.error(errMsg(e)),
    }),
    editDetails: useMutation({
      mutationFn: (b: { name?: string; legal_name?: string; gstin?: string; pan_number?: string }) => kycApi.editDetails(id, b),
      onSuccess: () => { refresh(); qc.invalidateQueries({ queryKey: ["vendor-name-changes"] }); toast.success("Saved") },
      onError: (e) => toast.error(errMsg(e)),
    }),
    editDoc: useMutation({
      mutationFn: async (b: { docId: string; number?: string; file?: File }) => {
        if (b.number !== undefined) await kycApi.editDoc(id, b.docId, b.number)
        if (b.file) await kycApi.replaceDoc(id, b.docId, b.file)
      },
      onSuccess: (_d, v) => { refresh(); toast.success(v.file ? "New document saved. Approve it when it looks right." : "Document details saved") },
      onError: (e) => toast.error(errMsg(e)),
    }),
  }
}
