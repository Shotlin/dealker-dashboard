"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiMessage } from "@/services/sell-requests.service"
import { repairCourierApi, type CourierRuleInput } from "@/services/repair-courier.service"

// Under "repairs", so every repair action (which refreshes that key) refreshes the charges too.
const RULES = ["repairs", "courier-rules"] as const
const CHARGES = ["repairs", "courier-charges"] as const

export const useCourierRules = () => useQuery({ queryKey: RULES, queryFn: repairCourierApi.rules })
export const useCourierCharges = (f: Record<string, unknown>) => useQuery({ queryKey: [...CHARGES, f], queryFn: () => repairCourierApi.charges(f), placeholderData: (p) => p })

function useRuleMutation<V>(fn: (v: V) => Promise<unknown>, done?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => { qc.invalidateQueries({ queryKey: RULES }); if (done) toast.success(done) },
    onError: (e) => toast.error(apiMessage(e)),
  })
}
export const useSaveCourierRule = () => useRuleMutation((v: { id: string | null; body: Partial<CourierRuleInput> }) => repairCourierApi.saveRule(v.id, v.body), "Rule saved")
export const useDeleteCourierRule = () => useRuleMutation((id: string) => repairCourierApi.deleteRule(id), "Rule deleted")
export const useOrderCourierRules = () => useRuleMutation((ids: string[]) => repairCourierApi.orderRules(ids))

export function useCourierChargeAction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; action: "WAIVE" | "RECEIVED"; note: string }) => repairCourierApi.act(v.id, v.action, v.note),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["repairs"] }); toast.success("Charge updated") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}
