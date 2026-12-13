"use client"

import { CartsView } from "@/components/abandoned-carts/CartsView"
import { PageHeader } from "@/components/shared/PageHeader"

export default function AbandonedCartsPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Abandoned carts · B2C" subtitle="Customer carts left behind — send a reminder or a coupon" />
      <CartsView channel="B2C" />
    </div>
  )
}
