"use client"

import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import { PageHeader } from "@/components/shared/PageHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePermissions } from "@/hooks/usePermissions"
import { CourierCharges } from "@/components/repairs/CourierCharges"
import { CourierRules } from "@/components/repairs/CourierRules"
import { RepairDetailSheet } from "@/components/repairs/RepairDetailPanel"

export default function RepairCourierChargesPage() {
  return <Suspense><CourierChargesView /></Suspense>
}

function CourierChargesView() {
  const tab = useSearchParams().get("tab") === "rules" ? "rules" : "charges"
  const { can } = usePermissions()
  const [repair, setRepair] = useState<string | null>(null)
  return (
    <div className="space-y-5">
      <PageHeader title="Pickup & delivery charges" subtitle="Who pays the courier on repairs, and what has been collected." />
      {!can("repairs.view") ? (
        <p role="alert" className="rounded-lg border p-6 text-center text-sm text-muted-foreground">You need the “repairs.view” permission to see this page.</p>
      ) : (
        <Tabs defaultValue={tab}>
          <TabsList><TabsTrigger value="charges">Charges</TabsTrigger><TabsTrigger value="rules">Rules</TabsTrigger></TabsList>
          <TabsContent value="charges"><CourierCharges onOpen={setRepair} canAct={can("repairs.finance")} /></TabsContent>
          <TabsContent value="rules"><CourierRules canEdit={can("repairs.settings")} /></TabsContent>
        </Tabs>
      )}
      <RepairDetailSheet id={repair} onClose={() => setRepair(null)} />
    </div>
  )
}
