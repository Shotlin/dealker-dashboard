import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import DeletionForm from "@/app/(public)/delete-account/deletion-form"

const mockFetch = vi.fn<typeof fetch>()
const phone = "6123456789"
const otp = "012345"
const api = "https://example.test/api/v1"
const codeNotice = "If an account exists for this number, we’ll send a verification code by SMS."

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status })
}

function enterPhone() {
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "+91 61234-56789" } })
  fireEvent.click(screen.getByRole("button", { name: "Send code" }))
}

function enterCode() {
  fireEvent.change(screen.getByLabelText("6-digit code"), { target: { value: otp } })
  expect(screen.getByRole("button", { name: "Delete my account" })).toBeDisabled()
  fireEvent.click(screen.getByLabelText("I understand this cannot be undone"))
  fireEvent.click(screen.getByRole("button", { name: "Delete my account" }))
}

async function requestCode() {
  mockFetch.mockResolvedValueOnce(reply(200, { message: "ignored" }))
  render(<DeletionForm />)
  enterPhone()
  await screen.findByText(codeNotice)
}

beforeEach(() => {
  mockFetch.mockReset()
  vi.stubGlobal("fetch", mockFetch)
  vi.stubEnv("NEXT_PUBLIC_API_URL", `${api}/`)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe("public account deletion form", () => {
  it("shows sending, uses the same code-sent message, and submits verified deletion", async () => {
    let resolveRequest!: (response: Response) => void
    mockFetch.mockReturnValueOnce(new Promise((resolve) => { resolveRequest = resolve }))
    render(<DeletionForm />)
    enterPhone()
    expect(screen.getByRole("status")).toHaveTextContent("Sending code")
    expect(screen.getByRole("button", { name: "Sending code…" })).toBeDisabled()

    resolveRequest(reply(200, { message: "A server message the page should ignore" }))
    await screen.findByText(codeNotice)
    expect(mockFetch).toHaveBeenNthCalledWith(1, `${api}/public/account-deletion/request`, expect.objectContaining({
      method: "POST", credentials: "omit", body: JSON.stringify({ phone }),
    }))

    mockFetch.mockResolvedValueOnce(reply(200, { deleted: true }))
    enterCode()
    await screen.findByText("Your Dealkr account has been deleted.")
    expect(mockFetch).toHaveBeenNthCalledWith(2, `${api}/public/account-deletion/confirm`, expect.objectContaining({
      method: "POST", credentials: "omit", body: JSON.stringify({ phone, otp }),
    }))
    expect(screen.queryByLabelText("6-digit code")).toBeNull()
  })

  it("explains each blocker and starts a fresh request after a block", async () => {
    await requestCode()
    mockFetch.mockResolvedValueOnce(reply(409, {
      code: "DELETION_BLOCKED",
      blockers: [{ type: "ACTIVE_ORDERS" }, { type: "WALLET_BALANCE" }],
    }))
    enterCode()
    expect(await screen.findByText(/Active orders\. Wait/)).toBeInTheDocument()
    expect(screen.getByText(/Wallet balance\. Use/)).toBeInTheDocument()
    expect(screen.queryByLabelText("6-digit code")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Start a new request" }))
    expect(screen.getByLabelText("Mobile number")).toHaveValue("")
  })

  it("reports incorrect or expired codes and lets the user request another one", async () => {
    await requestCode()
    mockFetch.mockResolvedValueOnce(reply(400, { code: "INVALID_OTP" }))
    enterCode()
    expect(await screen.findByText(/incorrect or has expired/)).toBeInTheDocument()
    expect(screen.getByLabelText("6-digit code")).toHaveValue("")
    mockFetch.mockResolvedValueOnce(reply(200, {}))
    fireEvent.click(screen.getByRole("button", { name: "Send a new code" }))
    await screen.findByText(codeNotice)
    expect(screen.getByLabelText("I understand this cannot be undone")).not.toBeChecked()
  })

  it("shows a request rate limit and keeps the phone step available", async () => {
    mockFetch.mockResolvedValueOnce(reply(429, {}))
    render(<DeletionForm />)
    enterPhone()
    await screen.findByText(/Too many attempts/)
    expect(screen.getByRole("button", { name: "Send code" })).toBeEnabled()
  })

  it("shows a confirmation rate limit and keeps the code step available", async () => {
    await requestCode()
    mockFetch.mockResolvedValueOnce(reply(429, {}))
    enterCode()
    await screen.findByText(/Too many attempts/)
    expect(screen.getByLabelText("6-digit code")).toHaveValue(otp)
  })

  it("reports network failures during request and confirmation", async () => {
    mockFetch.mockRejectedValueOnce(new TypeError("offline"))
    render(<DeletionForm />)
    enterPhone()
    await screen.findByText(/couldn’t reach Dealkr/)
    mockFetch.mockResolvedValueOnce(reply(200, {}))
    fireEvent.click(screen.getByRole("button", { name: "Send code" }))
    await screen.findByText(codeNotice)
    mockFetch.mockRejectedValueOnce(new TypeError("offline"))
    enterCode()
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/couldn’t confirm the result/))
  })
})
