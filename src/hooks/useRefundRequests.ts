"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import {
  getRefundRequests,
  getRefundRequestDetail,
  approveRefundRequest,
  rejectRefundRequest,
  retryRefund,
  saveUpiPaid,
  sendRefund,
} from "@/services/refund-requests.service"
import { qk } from "@/lib/query-keys"
import type {
  RefundRequestFilters,
  ApproveRefundRequestPayload,
  RefundRequest,
  RejectRefundRequestPayload,
  SendRefundPayload,
} from "@/types/refund-request.types"

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: unknown }).response === "object"
  ) {
    const resp = (error as { response?: { data?: { message?: string } } }).response
    if (resp?.data?.message) return resp.data.message
  }
  if (error instanceof Error) return error.message
  return "Something went wrong"
}

export function useRefundRequests(filters: RefundRequestFilters = {}) {
  return useQuery({
    queryKey: qk.refundRequests(filters),
    queryFn: () => getRefundRequests(filters),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}

export function useRefundRequestDetail(id: string | null) {
  return useQuery({
    queryKey: qk.refundRequest(id ?? ""),
    queryFn: () => getRefundRequestDetail(id!),
    enabled: !!id,
    staleTime: 15_000,
  })
}

/** Every step of a return: approve (no money), send the refund, retry, save a UPI payment, reject. */
export function useReturnActions(id: string) {
  const qc = useQueryClient()
  const done = (message: (r: RefundRequest) => string) => (r: RefundRequest) => {
    for (const queryKey of [["refund-requests"], ["disputes"], ["order-overview"], ["return-journey", id], ["support"]]) qc.invalidateQueries({ queryKey })
    toast.success(message(r))
  }
  const onError = (e: unknown) => {
    qc.invalidateQueries({ queryKey: ["refund-requests"] }) // someone else may have moved it on
    toast.error(getErrorMessage(e))
  }
  const sent = (r: RefundRequest) => (r.status === "APPROVED" ? "Refund sent to the customer" : "Refund started")
  return {
    approve: useMutation({ mutationFn: (p: ApproveRefundRequestPayload) => approveRefundRequest(id, p), onSuccess: done((r) => (r.step === "REFUNDED" || r.step === "REFUNDING" ? sent(r) : "Return approved. The seller was told to arrange the pickup")), onError }),
    refund: useMutation({ mutationFn: (p: SendRefundPayload) => sendRefund(id, p), onSuccess: done(sent), onError }),
    retry: useMutation({ mutationFn: () => retryRefund(id), onSuccess: done((r) => (r.status === "APPROVED" ? "Refund sent to the customer" : "Tried again. The money is not sent yet")), onError }),
    upiPaid: useMutation({ mutationFn: (utr: string) => saveUpiPaid(id, utr), onSuccess: done(() => "Payment saved"), onError }),
    reject: useMutation({ mutationFn: (p: RejectRefundRequestPayload) => rejectRefundRequest(id, p), onSuccess: done(() => "Return rejected"), onError }),
  }
}
