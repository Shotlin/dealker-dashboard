"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiMessage } from "@/services/sell-requests.service"
import { courierApi } from "@/services/courier.service"

const KEY = ["courier", "pricing"] as const

export const useDeliveryPricing = () => useQuery({ queryKey: KEY, queryFn: courierApi.pricing, retry: false })

export function useSaveDeliveryPricing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: courierApi.savePricing,
    onSuccess: () => { void qc.invalidateQueries({ queryKey: KEY }); toast.success("Saved. New orders use this price.") },
    onError: (e) => toast.error(apiMessage(e)),
  })
}
export const useDeliveryRate = () => useMutation({ mutationFn: courierApi.rate, onError: (e) => toast.error(apiMessage(e)) })
