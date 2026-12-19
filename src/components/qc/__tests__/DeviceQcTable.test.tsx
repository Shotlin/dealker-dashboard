import { describe, expect, it } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { DeviceQcTable } from "../DeviceQcTable"

const report = { passed: 1, failed: 1, sections: [{ key: "s", title: "Screen", items: [
  { key: "a", label: "Touch", value: "Works", ok: true }, { key: "b", label: "Dead pixels", value: "Few", ok: false }] }] }

describe("DeviceQcTable", () => {
  it("shows IMEI, battery, invoice link and expands the checklist", () => {
    render(<DeviceQcTable devices={[{ unitNo: 1, imei: "490154203237518", batteryHealth: 90, score: 88, invoiceUrl: "https://x/inv", checklistReport: report }]} />)
    expect(screen.getByText("490154203237518")).toBeTruthy()
    expect(screen.getByText("90%")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Invoice/ }).getAttribute("target")).toBe("_blank")
    expect(screen.queryByText(/Dead pixels/)).toBeNull()
    fireEvent.click(screen.getByText(/1 passed/))
    expect(screen.getByText(/Dead pixels: Few/)).toBeTruthy()
  })
})
