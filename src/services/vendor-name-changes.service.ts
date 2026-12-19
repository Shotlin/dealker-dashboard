import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

/** dealker-backend /api/v1/admin/vendor-name-changes */
export type NameChangeStatus = "PENDING" | "APPROVED" | "REJECTED" | "RESUBMIT" | "CANCELLED"

export interface NameChangeRequest {
  id: string
  vendorId: string
  vendorPhone?: string
  vendorEmail?: string
  vendorStatus?: string
  currentName?: string
  oldName: string
  newName: string
  reason: string
  status: NameChangeStatus
  adminNote: string
  reviewedBy: string | null
  reviewedAt: string | null
  createdAt: string
  documents: { index: number; label: string; url: string; type: "pdf" | "image" }[]
}

export interface NameChangeList {
  data: NameChangeRequest[]
  counts: Partial<Record<NameChangeStatus, number>>
  meta: { page: number; limit: number; total: number; totalPages: number }
}

const base = "/admin/vendor-name-changes"

export async function listNameChanges(params: { status?: string; search?: string; page?: number; limit?: number }) {
  const { data } = await api.get<{ success: boolean } & NameChangeList>(base, { params })
  return { data: data.data, counts: data.counts, meta: data.meta } as NameChangeList
}

export async function vendorNameChanges(vendorId: string) {
  const { data } = await api.get<ApiResponse<NameChangeRequest[]>>(`${base}/vendor/${vendorId}`)
  return data.data
}

export async function decideNameChange(id: string, body: { action: "APPROVE" | "REJECT" | "RESUBMIT"; note?: string }) {
  const { data } = await api.post<ApiResponse<NameChangeRequest>>(`${base}/${id}/decide`, body)
  return data.data
}
