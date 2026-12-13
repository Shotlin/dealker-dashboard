"use client"

import { OrdersTab } from "@/components/b2b/OrdersTab"
import { OrdersHubTabs } from "@/components/order-page/OrdersHubTabs"
import { PageHeader } from "@/components/shared/PageHeader"

/** Vendor-to-vendor orders only. Customer orders live on /orders. */
export default function B2bOrdersPage() {
  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5">
      <OrdersHubTabs />
      <PageHeader title="B2B Orders" subtitle="Orders between vendors — payment, dispatch, delivery and disputes" />
      <OrdersTab />
    </div>
  )
}
