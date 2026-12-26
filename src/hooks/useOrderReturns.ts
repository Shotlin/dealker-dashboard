"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { createRefundRequest } from "@/services/refund-requests.service"

const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Something went wrong"

export function useOrderReturnActions() {
  const qc = useQueryClient()
  const done = (m: string) => () => {
    qc.invalidateQueries({ queryKey: ["order-overview"] })
    qc.invalidateQueries({ queryKey: ["refund-requests"] })
    qc.invalidateQueries({ queryKey: ["support"] })
    toast.success(m)
  }
  return {
    create: useMutation({ mutationFn: createRefundRequest, onSuccess: done("Return started — review it below"), onError: (e) => toast.error(errMsg(e)) }),
  }
}
