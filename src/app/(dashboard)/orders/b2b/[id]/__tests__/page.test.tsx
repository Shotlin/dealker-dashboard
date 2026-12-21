import { describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }))
vi.mock("@/components/courier/DelhiveryPanel", () => ({ DelhiveryPanel: () => <div>delhivery</div> }))
vi.mock("@/components/orders/PackingProofs", () => ({ PackingProofs: () => <div>packing</div> }))

const detail = vi.hoisted(() => ({
  order: {
    id: "o1", order_number: "B2BO-1005", status: "DISPUTED", payment_status: "ESCROW_HELD", quantity: 4, unit_price: 2790, subtotal: 11160,
    commission_percent: 10, commission_amount: 1116, seller_payable: 10044, courier_name: "DTDC", awb: "DT66001122", dispute_reason: "Box was empty",
    created_at: new Date().toISOString(), fulfilment_type: "DELIVERY",
  },
  requirement: { product_name: "Philips Daily Collection Mixer", requirement_number: "R-1" },
  seller: { name: "Ethnic Elegance", city: "Pune" }, buyer: { name: "Kitchen Kart India" },
  devices: [{ unit_no: 1, status: "SOLD", score: 92, defects: 1, battery_health: 88, imei: "490154203237518", unit_price: 2790 }],
  payment: null, events: [{ type: "PAID", actor_label: "Kitchen Kart India", note: null, created_at: new Date().toISOString() }],
}))
vi.mock("@/services/b2b.admin.service", () => ({
  b2bAdminApi: { order: vi.fn().mockResolvedValue(detail), invoice: vi.fn(), setOrderStatus: vi.fn(), vendors: vi.fn() },
}))

import B2bOrderPage from "../page"

describe("B2B order detail page", () => {
  it("shows the order summary, devices, timeline and the dispute control", async () => {
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><B2bOrderPage params={{ id: "o1" }} /></QueryClientProvider>)
    await waitFor(() => expect(screen.getByText("Order B2BO-1005")).toBeTruthy())
    expect(screen.getByText(/Kitchen Kart India/, { selector: "b" })).toBeTruthy()
    expect(screen.getByText("Resolve dispute…")).toBeTruthy()
    expect(screen.getByText("490154203237518")).toBeTruthy()
    expect(screen.getByText("Buyer paid — held in escrow")).toBeTruthy()
    expect(screen.getByText(/Box was empty/, { selector: "li" })).toBeTruthy()
  })
})
