import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { applyFilter, newBlock, slugify, starterBlocks, toPreviewProduct, BLOCK_META, type BlockType } from "../blocks"
import { PromoPhonePreview } from "../PromoPhonePreview"

const phone = toPreviewProduct({ id: "1", name: "Apple iPhone 15", price: "80000", sale_price: "60000", stock_quantity: 3, condition: "NEW" })
const used = toPreviewProduct({ id: "2", name: "Apple iPhone 15", price: "40000", stock_quantity: 0, condition: "USED_GOOD" })

vi.mock("@/services/promo-pages.service", () => ({
  fetchSourceProducts: vi.fn(async () => [phone]),
}))

describe("promo page blocks", () => {
  it("filters like the app: condition prefix, words, stock, price", () => {
    const all = [phone, used]
    expect(applyFilter(all, { conditions: ["USED"] })).toEqual([used])
    expect(applyFilter(all, { conditions: ["NEW"] })).toEqual([phone])
    expect(applyFilter(all, { exclude: ["iphone"] })).toEqual([])
    expect(applyFilter(all, { inStockOnly: true })).toEqual([phone])
    expect(applyFilter(all, { maxPrice: 50000 })).toEqual([used])
  })

  it("keeps the cheapest in-stock listing of one name and condition", () => {
    const cheaper = { ...phone, id: "3", price: 50000, inStock: false }
    expect(applyFilter([cheaper, phone], {}).map((p) => p.id)).toEqual(["1"])
  })

  it("gives every block type a unique id and builds a valid starter page", () => {
    const types = Object.keys(BLOCK_META) as BlockType[]
    const ids = types.map((t) => newBlock(t, "vivo").id)
    expect(new Set(ids).size).toBe(types.length)
    const starter = starterBlocks("Vivo Week", "vivo")
    expect(starter[0].type).toBe("hero")
    expect(starter.find((b) => b.id === "grid")?.source?.query).toBe("vivo")
    expect(slugify("  Vivo Week!! ")).toBe("vivo-week")
  })

  it("draws the page on the phone with real product data", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PromoPhonePreview accent="#FFC400" selectedId={null} onSelect={() => {}} blocks={starterBlocks("Vivo Week", "vivo")} />
      </QueryClientProvider>,
    )
    expect(screen.getByText("Vivo Week")).toBeTruthy()
    expect((await screen.findAllByText("Apple iPhone 15")).length).toBeGreaterThan(0)
    expect(screen.getAllByText("25% OFF").length).toBeGreaterThan(0)
  })
})
