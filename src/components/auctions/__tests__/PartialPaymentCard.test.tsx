import { useState } from "react"
import { describe, expect, it } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { PartialBadge, PartialPaymentCard, emptyPartial, partialPayload, validatePartial, type PartialPaymentValue } from "../PartialPaymentCard"

function Harness({ price = 10000, globallyEnabled }: { price?: number; globallyEnabled?: boolean }) {
  const [v, setV] = useState<PartialPaymentValue>(emptyPartial)
  return <PartialPaymentCard value={v} onChange={setV} price={price} globallyEnabled={globallyEnabled} />
}

describe("PartialPaymentCard", () => {
  it("shows the live preview once enabled with a value", () => {
    render(<Harness />)
    expect(screen.queryByLabelText("Partial payment value")).toBeNull()
    fireEvent.click(screen.getByRole("switch"))
    fireEvent.change(screen.getByLabelText("Partial payment value"), { target: { value: "20" } })
    expect(screen.getByText(/Customer pays/).textContent).toContain("₹2,000")
    expect(screen.getByText(/Customer pays/).textContent).toContain("₹8,000")
  })
  it("shows the global-off note only when globally disabled", () => {
    const { unmount } = render(<Harness globallyEnabled={false} />)
    fireEvent.click(screen.getByRole("switch"))
    expect(screen.getByRole("note")).toBeTruthy()
    unmount()
    render(<Harness globallyEnabled />)
    fireEvent.click(screen.getByRole("switch"))
    expect(screen.queryByRole("note")).toBeNull()
  })
})

describe("validatePartial / payload / badge", () => {
  it("validates like the product form", () => {
    expect(validatePartial(emptyPartial, 100)).toBeNull()
    expect(validatePartial({ on: true, type: "PERCENT", value: "" }, 100)).toMatch(/Enter/)
    expect(validatePartial({ on: true, type: "PERCENT", value: "101" }, 100)).toMatch(/100/)
    expect(validatePartial({ on: true, type: "FLAT", value: "100" }, 100)).toMatch(/less than/)
    expect(validatePartial({ on: true, type: "FLAT", value: "50" }, 100)).toBeNull()
  })
  it("builds the request keys", () => {
    expect(partialPayload({ on: true, type: "PERCENT", value: "20" })).toEqual({ partialPaymentEnabled: true, partialType: "PERCENT", partialValue: 20 })
    expect(partialPayload(emptyPartial).partialValue).toBe(0)
  })
  it("renders the badge text", () => {
    render(<PartialBadge enabled type="PERCENT" value="20.00" />)
    expect(screen.getByText("Partial payment: 20% now")).toBeTruthy()
  })
})
