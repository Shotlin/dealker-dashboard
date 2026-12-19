import api from "@/lib/api"
import type { KycAction, KycDetail, KycRow, KycSummary } from "@/types/kyc.types"

const clean = (p: Record<string, unknown>) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined && v !== null && v !== "all"))

export const kycApi = {
  summary: () => api.get<{ data: KycSummary }>("/admin/vendor-kyc/summary").then((r) => r.data.data),
  list: (p: Record<string, unknown>) =>
    api.get<{ data: KycRow[]; pagination: { page: number; limit: number; total: number } }>("/admin/vendor-kyc", { params: clean({ ...p, limit: 20 }) }).then((r) => r.data),
  detail: (id: string) => api.get<{ data: KycDetail }>(`/admin/vendor-kyc/${id}`).then((r) => r.data.data),
  review: (id: string, b: { action: KycAction; comments?: string; override?: boolean }) => api.post<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/review`, b).then((r) => r.data.data),
  reviewDoc: (id: string, docId: string, b: { status: "VERIFIED" | "REJECTED" | "PENDING"; reason?: string }) =>
    api.post<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/documents/${docId}/review`, b).then((r) => r.data.data),
  /** The Active switch: on = approve (if needed) and make the store live, off = suspend + switch the shops off. */
  setActive: (id: string, active: boolean, comments?: string) =>
    api.post<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/active`, { active, ...(comments ? { comments } : {}) }).then((r) => r.data.data),
  setShopActive: (id: string, shopId: string, active: boolean) =>
    api.post<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/shops/${shopId}/active`, { active }).then((r) => r.data.data),
  /** Admin changes store name / legal name / GSTIN / PAN directly (no vendor approval; old + new are logged). */
  editDetails: (id: string, body: { name?: string; legal_name?: string; gstin?: string; pan_number?: string }) =>
    api.patch<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/details`, body).then((r) => r.data.data),
  /** Fix the document number. */
  editDoc: (id: string, docId: string, document_number: string) =>
    api.patch<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/documents/${docId}`, { document_number }).then((r) => r.data.data),
  /** "Edit": upload the right file on the vendor's behalf (goes back to "awaiting review"). */
  replaceDoc: (id: string, docId: string, file: File) => {
    const form = new FormData()
    form.append("file", file)
    return api
      .post<{ data: KycDetail }>(`/admin/vendor-kyc/${id}/documents/${docId}/replace`, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 60000 })
      .then((r) => r.data.data)
  },
}
