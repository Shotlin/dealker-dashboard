import { render, screen, fireEvent } from "@testing-library/react"
import { DealProofPanel } from "@/components/sell-requests/DealProofPanel"
import type { EvidenceMedia, SellRequest } from "@/services/sell-requests.service"

const m = (id: string, stage: EvidenceMedia["stage"], role: EvidenceMedia["uploadedByRole"]): EvidenceMedia => ({
  id, stage, mediaType: "IMAGE", filename: `${id}.jpg`, mimeType: "image/jpeg", size: 1, checksum: "x", uploadedAt: "2026-12-18T10:00:00Z",
  uploadedByRole: role, attached: true, verification: { status: "PENDING", at: null }, url: `/m/${id}`,
})

const base = {
  id: "r1", code: "SELL-1", assignedVendor: "Shotlin Mobiles", qc: { status: "PASSED" },
  media: [m("a", "SELLER_ID", "CUSTOMER"), m("b", "SELLER_ID_BACK", "CUSTOMER"), m("c", "SELLER_SELFIE", "CUSTOMER"), m("d", "SELLER_INVOICE", "CUSTOMER"),
    m("e", "PICKUP_INSPECTION", "VENDOR"), m("f", "PAYMENT_PROOF", "VENDOR")],
  journey: {
    inspection: { status: "PASSED", finalValuation: 40000, customerDecision: "ACCEPTED", originalPrice: 42000 },
    sellerId: { required: true, submitted: true, type: "AADHAAR", submittedAt: "2026-12-18T10:00:00Z" },
    deal: { mode: "PICKUP", direct: true, store: false, sellerUpi: "x@upi", method: "UPI", reference: "UTR123456", amount: 40000, completedAt: "2026-12-18T11:00:00Z", amountDue: 0 },
    payout: null,
  },
} as unknown as SellRequest

describe("DealProofPanel", () => {
  it("shows customer documents, vendor proof and payment proof", () => {
    render(<DealProofPanel r={base} kind="SELL" />)
    for (const l of ["Seller ID (front)", "Seller ID (back)", "Seller selfie", "Phone bill / invoice", "Pickup inspection", "Payment proof"]) {
      expect(screen.getByRole("button", { name: `Open ${l}` })).toBeInTheDocument()
    }
    expect(screen.getByText("Aadhaar")).toBeInTheDocument()
    expect(screen.getByText("UTR123456")).toBeInTheDocument()
    expect(screen.getByText("Seller has been paid.")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Open Payment proof" }))
    expect(screen.getByRole("dialog")).toHaveTextContent("Added by vendor")
  })

  it("shows waiting states before anything is uploaded", () => {
    render(<DealProofPanel r={{ ...base, media: [], journey: { ...base.journey!, sellerId: { required: true, submitted: false, type: null, submittedAt: null }, deal: null, inspection: null } } as SellRequest} kind="SELL" />)
    expect(screen.getByText("No ID, selfie or bill uploaded yet.")).toBeInTheDocument()
    expect(screen.getByText("No payment photo yet.")).toBeInTheDocument()
  })
})
