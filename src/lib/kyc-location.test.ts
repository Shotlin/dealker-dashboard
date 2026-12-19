import { describe, expect, it } from "vitest"
import { googleMapsUrl, joinAddress, osmEmbedUrl, pickPin } from "./kyc-location"

describe("kyc-location", () => {
  it("skips empty and 0,0 pins and falls back to the next", () => {
    expect(pickPin({ lat: null, lng: null }, { lat: "0", lng: "0" }, { lat: "12.97", lng: "77.59" })).toEqual({ lat: 12.97, lng: 77.59 })
    expect(pickPin({ lat: 200, lng: 1 })).toBeNull()
  })
  it("builds map links", () => {
    expect(osmEmbedUrl({ lat: 10, lng: 20 })).toContain("marker=10,20")
    expect(googleMapsUrl(null, "A b, C")).toContain("query=A%20b%2C%20C")
    expect(googleMapsUrl({ lat: 1, lng: 2 }, "x")).toContain("query=1,2")
    expect(joinAddress("a", null, " ", "b")).toBe("a, b")
  })
})
