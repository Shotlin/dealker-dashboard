import type { ListParams } from "./common.types"

export type RefundRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED"
/** Where the return is. Money is sent only after RECEIVED. */
export type ReturnStep = "TALK" | "APPROVED" | "PICKUP" | "RECEIVED" | "PROBLEM" | "REFUNDING" | "REFUNDED" | "REJECTED" | "CANCELLED"
export type RefundTo = "wallet" | "original" | "upi"
export type RefundRequestItemScope = "ALL" | "SPECIFIC"

export interface RefundRequestItem {
  productId: string
  name: string
  quantity: number
  total: number
}

/** Row shape for the Refund Requests list table and detail view. */
export interface RefundRequest {
  id: string
  order_id: string
  order_number: string
  order_created_at: string | null
  user_id: string
  customer_name: string | null
  customer_phone: string | null
  item_scope: RefundRequestItemScope
  items: RefundRequestItem[] | null
  description: string
  status: RefundRequestStatus
  step?: ReturnStep
  admin_note: string | null
  processed_by: string | null
  processed_at: string | null
  refund_amount: number | null
  refund_to: RefundTo | null
  total_amount: number
  wallet_amount_used: number
  investigation_status?: "NOT_STARTED" | "OPEN" | "WAITING_CUSTOMER" | "WAITING_SELLER" | "READY_TO_DECIDE" | "DECIDED"
  investigation_owner_name?: string | null
  investigation_due_at?: string | null
  created_at: string
  updated_at: string
}

export interface RefundRequestFilters extends ListParams {
  status?: RefundRequestStatus
  startDate?: string
  endDate?: string
}

export interface ApproveRefundRequestPayload {
  refundTo: RefundTo
  upiId?: string
  /** Optional reason, kept in the staff-only case file. */
  note?: string
}

export interface RejectRefundRequestPayload {
  adminNote?: string
}

/** Send the refund now: the item is back, or (with a written reason) nothing is sent back. */
export interface SendRefundPayload {
  refundTo?: RefundTo
  upiId?: string
  withoutReturn?: string
}
