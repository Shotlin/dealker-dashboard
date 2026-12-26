import { fireEvent, render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { RefundCase, ReturnFlow } from "@/types/refund-case.types"

const m = { approve: vi.fn(), refund: vi.fn(), retry: vi.fn(), upiPaid: vi.fn(), reject: vi.fn(), setStatus: vi.fn() }
const mut = (mutate: unknown) => ({ mutate, isPending: false })
vi.mock("@/hooks/useRefundRequests", () => ({ useReturnActions: () => ({ approve: mut(m.approve), refund: mut(m.refund), retry: mut(m.retry), upiPaid: mut(m.upiPaid), reject: mut(m.reject) }) }))
vi.mock("@/hooks/useReturnJourney", () => ({ useReturnJourney: () => ({ data: undefined }), useReturnJourneyActions: () => ({ setStatus: mut(m.setStatus) }) }))
vi.mock("@/components/order-page/ReturnJourneyPanel", () => ({ PickupBlock: () => null, QcBlock: () => null }))

import { NextStep } from "../NextStep"
import { moneyWays } from "../MoneyChoice"

const make = (flow: Partial<ReturnFlow>, request: object = {}) => ({
  request: { id: "r1", amount: 1200, claimed_amount: 1200, preferred_destination: "wallet", upi_id: null, admin_note: null, ...request },
  flow: { step: "TALK", label: "", team_approved: false, return_approved_at: null, pickup: null, problem: null, waiting: null, no_return_reason: null, auto_refund_at: null, money: { amount: 1200, online: 200, other: 1000 }, parts: [], ...flow },
}) as unknown as RefundCase

beforeEach(() => Object.values(m).forEach((f) => f.mockReset()))

describe("NextStep", () => {
  it("approving says that no money moves, and sends no refund", () => {
    render(<NextStep c={make({})} />)
    fireEvent.click(screen.getByRole("button", { name: "Approve return" }))
    const d = screen.getByRole("dialog")
    expect(within(d).getByText(/No money is sent now/)).toBeTruthy()
    fireEvent.click(within(d).getByRole("button", { name: "Approve return" }))
    expect(m.approve.mock.calls[0][0]).toEqual({ refundTo: "wallet" })
    expect(m.refund).not.toHaveBeenCalled()
  })

  it("UPI needs a real UPI ID", () => {
    render(<NextStep c={make({})} />)
    fireEvent.click(screen.getByRole("button", { name: "Approve return" }))
    const d = screen.getByRole("dialog")
    fireEvent.click(within(d).getByText("To their UPI ID"))
    const ok = within(d).getByRole("button", { name: "Approve return" }) as HTMLButtonElement
    expect(ok.disabled).toBe(true)
    fireEvent.change(within(d).getByLabelText("Customer’s UPI ID"), { target: { value: "ravi@okaxis" } })
    fireEvent.click(ok)
    expect(m.approve.mock.calls[0][0]).toEqual({ refundTo: "upi", upiId: "ravi@okaxis" })
  })

  it("a refund without the item needs a written reason", () => {
    render(<NextStep c={make({})} />)
    fireEvent.click(screen.getByRole("button", { name: "Refund without return" }))
    const d = screen.getByRole("dialog")
    const ok = within(d).getByRole("button", { name: /Send ₹1,200/ }) as HTMLButtonElement
    expect(ok.disabled).toBe(true)
    fireEvent.change(within(d).getByLabelText("Why without a return?"), { target: { value: "Item never arrived" } })
    fireEvent.click(ok)
    expect(m.refund.mock.calls[0][0]).toEqual({ refundTo: "wallet", withoutReturn: "Item never arrived" })
  })

  it("on the way back: the item is marked received only after a question", () => {
    render(<NextStep c={make({ step: "PICKUP", team_approved: true })} />)
    fireEvent.click(screen.getByRole("button", { name: "Item is received" }))
    expect(m.setStatus).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "Yes, it is received" }))
    expect(m.setStatus.mock.calls[0][0]).toEqual({ status: "RECEIVED" })
  })

  it("only the seller agreed: our approval is still asked", () => {
    render(<NextStep c={make({ step: "PICKUP", team_approved: false })} />)
    expect(screen.getByRole("button", { name: "Approve return" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Item is received" })).toBeNull()
  })

  it("a seller’s problem shows in their words and the team decides", () => {
    render(<NextStep c={make({ step: "PROBLEM", team_approved: true, problem: "Another phone was in the box" })} />)
    expect(screen.getByText(/Another phone was in the box/)).toBeTruthy()
    expect(screen.getByRole("button", { name: "Refund anyway" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Reject" })).toBeTruthy()
  })

  it("a lower price that is not accepted yet: no refund button", () => {
    render(<NextStep c={make({ step: "RECEIVED", team_approved: true, money: { amount: 1200, online: 0, other: 1200, asked: { status: "PROPOSED", price: 900 } } })} />)
    expect(screen.getByText("Waiting for the customer to accept ₹900")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /refund now/i })).toBeNull()
  })

  it("an accepted lower price is what the button sends", () => {
    render(<NextStep c={make({ step: "RECEIVED", team_approved: true, money: { amount: 900, online: 0, other: 900 } })} />)
    fireEvent.click(screen.getByRole("button", { name: "Send refund now" }))
    expect(screen.getByRole("button", { name: "Send ₹900" })).toBeTruthy()
  })

  it("UPI by hand: asks for the reference number and confirms", () => {
    render(<NextStep c={make({ step: "REFUNDING", parts: [{ kind: "UPI", amount: 1000, status: "PENDING", reference: null, last_error: null, done_at: null }] }, { upi_id: "ravi@okaxis" })} />)
    expect(screen.getByText("Pay ₹1,000 by UPI to ravi@okaxis")).toBeTruthy()
    const paid = screen.getByRole("button", { name: "I have paid" }) as HTMLButtonElement
    expect(paid.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText("UTR number"), { target: { value: "512345678901" } })
    fireEvent.click(paid)
    fireEvent.click(screen.getByRole("button", { name: "Yes, it is paid" }))
    expect(m.upiPaid.mock.calls[0][0]).toBe("512345678901")
  })
})

describe("moneyWays", () => {
  it("cash only orders cannot go back through Razorpay", () => {
    expect(moneyWays({ online: 0, other: 500 }).map((w) => w.v)).toEqual(["upi", "wallet"])
    expect(moneyWays({ online: 500, other: 0 }).map((w) => w.v)).toEqual(["original", "wallet"])
  })
})
