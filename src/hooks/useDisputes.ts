"use client"

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { disputesApi, type DisputeEntity } from "@/services/disputes.service"

export const useDisputes = (filters: Record<string, unknown>) =>
  useQuery({ queryKey: ["disputes", "list", filters], queryFn: () => disputesApi.list(filters), placeholderData: keepPreviousData, refetchInterval: 30_000 })

export const useDispute = (type: DisputeEntity, id: string | null | undefined) =>
  useQuery({ queryKey: ["disputes", type, id], queryFn: () => disputesApi.get(type, id as string), enabled: Boolean(id), refetchInterval: 30_000, retry: false })

export function useAddVendorNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ type, id, ...body }: { type: DisputeEntity; id: string; note: string; vendorId?: string }) => disputesApi.addVendorNote(type, id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["disputes"] }); qc.invalidateQueries({ queryKey: ["alerts"] }); toast.success("Vendor's answer saved") },
    onError: (e) => toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Could not save"),
  })
}
