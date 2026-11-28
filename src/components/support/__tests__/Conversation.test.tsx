import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Conversation } from "../Conversation"
import type { SupportDetail } from "@/types/support.types"

vi.mock("@/services/support.service", () => ({
  supportApi: { canned: vi.fn().mockResolvedValue([]), markRead: vi.fn(), send: vi.fn(), update: vi.fn() },
}))
vi.mock("@/services/refund-case.service", () => ({ uploadEvidenceFile: vi.fn() }))

Element.prototype.scrollIntoView = vi.fn()
const at = "2026-11-20T09:05:00.000Z"
const detail = {
  ticket: {
    id: "t1", ticket_number: "TKT-1", subject: "Help", status: "OPEN", priority: "NORMAL", category: "GENERAL", channel: "APP",
    customer: { id: "u1", name: "Asha Rao", phone: null, email: null }, assignee: null, order: null, refund: null,
    last_message_at: at, last_message_preview: "x", last_sender_type: "CUSTOMER", agent_unread: 0,
    first_response_at: null, resolved_at: null, created_at: at,
  },
  messages: [
    { id: "m1", sender_type: "CUSTOMER", sender_id: "u1", sender_name: "Asha Rao", body: "See attached", is_internal: false, created_at: at,
      attachments: [{ url: "https://x.test/a.png", name: "a.png", type: "IMAGE" }, { url: "https://x.test/b.pdf", name: "bill.pdf", type: "FILE" }] },
  ],
  events: [],
  context: null,
} as SupportDetail

const wrap = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)

describe("support Conversation", () => {
  it("shows attach buttons, message time and received attachments", () => {
    wrap(<Conversation detail={detail} isLoading={false} onBack={() => {}} onShowInfo={() => {}} />)
    expect(screen.getByLabelText("Attach photo")).toBeTruthy()
    expect(screen.getByLabelText("Attach file")).toBeTruthy()
    expect(screen.getByText(/Asha Rao · \d{1,2}:\d{2}/)).toBeTruthy()
    expect(screen.getByAltText("a.png")).toBeTruthy()
    expect(screen.getByText("bill.pdf")).toBeTruthy()
  })
  it("hides the composer when the conversation is closed", () => {
    const closed = { ...detail, ticket: { ...detail.ticket, status: "CLOSED" as const } }
    wrap(<Conversation detail={closed} isLoading={false} onBack={() => {}} onShowInfo={() => {}} />)
    expect(screen.queryByLabelText("Attach photo")).toBeNull()
  })
})
