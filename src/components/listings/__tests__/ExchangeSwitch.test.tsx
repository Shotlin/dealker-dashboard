import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mutate = vi.fn()
vi.mock("@/hooks/useListings", () => ({ useListingActions: () => ({ setExchange: { mutate, isPending: false } }) }))
vi.mock("@/hooks/useSellRequests", () => ({ useExchangePrograms: () => ({ data: [] }), useSaveExchangeProgram: () => ({ mutate: vi.fn(), isPending: false }) }))

import { ExchangeSwitch } from "../ExchangeSwitch"

const row = { id: "l1", product_id: "p1", name: "iPhone", exchange_enabled: true, category_exchange_enabled: true, exchange_has_programme: true }

describe("ExchangeSwitch", () => {
  beforeEach(() => mutate.mockClear())

  it("turns exchange off and on for the product", () => {
    const { rerender } = render(<ExchangeSwitch row={row} />)
    const sw = screen.getByRole("switch", { name: "Exchange on iPhone" })
    expect(sw).toBeChecked()
    fireEvent.click(sw)
    expect(mutate).toHaveBeenLastCalledWith({ id: "l1", on: false })
    rerender(<ExchangeSwitch row={{ ...row, exchange_enabled: false }} />)
    fireEvent.click(screen.getByRole("switch"))
    expect(mutate).toHaveBeenLastCalledWith({ id: "l1", on: true })
  })

  it("says why an ON product still shows no offer", () => {
    render(<ExchangeSwitch row={{ ...row, exchange_has_programme: false }} />)
    expect(screen.getByText(/no programme/)).toBeInTheDocument()
  })

  it("is locked off, with a link, when the category does not allow exchange", () => {
    render(<ExchangeSwitch row={{ ...row, category_exchange_enabled: false }} />)
    expect(screen.getByRole("switch")).toBeDisabled()
    expect(screen.getByRole("switch")).not.toBeChecked()
    expect(screen.getByRole("link", { name: "Change" })).toHaveAttribute("href", "/categories")
  })
})
