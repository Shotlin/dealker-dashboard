"use client"

import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"

import { PromoPageEditor } from "@/components/promo-pages/PromoPageEditor"
import { getPromoPage } from "@/services/promo-pages.service"

export default function EditPromoPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading } = useQuery({
    queryKey: ["promo-page", id],
    queryFn: () => getPromoPage(id),
    refetchOnWindowFocus: false,
  })
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (!data) return <p className="text-sm text-muted-foreground">This page could not be loaded.</p>
  return <PromoPageEditor key={data.id} page={data} />
}
