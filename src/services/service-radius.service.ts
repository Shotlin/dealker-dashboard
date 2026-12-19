import api from "@/lib/api"
import type { ApiResponse } from "@/types/api.types"

/** The three km limits (dealker-backend /api/v1/admin/service-radius). */
export interface ServiceRadius {
  exchangeKm: number
  sellKm: number
  repairKm: number
  limits: Record<"exchangeKm" | "sellKm" | "repairKm", { min: number; max: number; decimals: number; label: string }>
}

export async function getServiceRadius() {
  const { data } = await api.get<ApiResponse<ServiceRadius>>("/admin/service-radius")
  return data.data
}

export async function saveServiceRadius(payload: Partial<Pick<ServiceRadius, "exchangeKm" | "sellKm" | "repairKm">>) {
  const { data } = await api.put<ApiResponse<ServiceRadius>>("/admin/service-radius", payload)
  return data.data
}
