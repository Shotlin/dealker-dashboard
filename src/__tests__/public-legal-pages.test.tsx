import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { readLegalConfig, LEGAL_PLACEHOLDER } from "@/lib/legal-config-core.mjs"
import PublicLayout from "@/app/(public)/layout"
import PrivacyPage, { metadata as privacy } from "@/app/(public)/privacy/page"
import TermsPage, { metadata as terms } from "@/app/(public)/terms/page"
import RefundPolicyPage, { metadata as refunds } from "@/app/(public)/refund-policy/page"
import DeleteAccountPage, { metadata as deletion } from "@/app/(public)/delete-account/page"
import { metadata as about } from "@/app/(public)/about/page"

vi.mock("@/lib/legal-config", async () => {
  const config = await import("@/lib/legal-config-core.mjs")
  return {
    DEFAULT_PUBLIC_DOMAIN: config.DEFAULT_PUBLIC_DOMAIN,
    LEGAL_PLACEHOLDER: config.LEGAL_PLACEHOLDER,
    legalConfig: config.readLegalConfig({}),
  }
})

describe("public legal pages", () => {
  it.each([
    { Page: PrivacyPage, title: "Privacy Policy", section: "Your rights and choices" },
    { Page: TermsPage, title: "Terms & Conditions", section: "Auctions" },
    { Page: RefundPolicyPage, title: "Returns, Refunds & Cancellation Policy", section: "Refund methods and timing" },
    { Page: DeleteAccountPage, title: "Delete your account and data", section: "Delete in the app" },
  ])("renders $title with the grievance block and owner placeholders", ({ Page, title, section }) => {
    render(<Page />)
    expect(screen.getByRole("heading", { name: title, level: 1 })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: section, level: 2 })).toBeInTheDocument()
    expect(screen.getByRole("region", { name: "Grievance Officer" })).toHaveTextContent(LEGAL_PLACEHOLDER)
    expect(screen.getByText(title === "Privacy Policy" ? "31 December 2026" : "30 November 2026")).toBeInTheDocument()
  })

  it("links to account deletion from the privacy policy and shares retention wording", () => {
    const { unmount } = render(<PrivacyPage />)
    expect(screen.getByRole("heading", { name: "Delete your account and data" })).toHaveAttribute("id", "data-deletion")
    expect(screen.getByRole("link", { name: "account deletion page" })).toHaveAttribute("href", "/delete-account")
    const retention = screen.getByRole("table").textContent
    unmount()
    render(<DeleteAccountPage />)
    expect(screen.getByRole("table").textContent).toBe(retention)
  })

  it("links only to the public pages in the header", () => {
    render(<PublicLayout><p>Page content</p></PublicLayout>)
    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"))
    expect(links.filter((href) => href?.startsWith("/"))).toEqual([
      "/about", "/about", "/privacy", "/terms", "/refund-policy", "/delete-account",
    ])
    expect(screen.getByRole("contentinfo")).toHaveTextContent(LEGAL_PLACEHOLDER)
  })

  it.each([
    [privacy, "/privacy"], [terms, "/terms"], [refunds, "/refund-policy"],
    [deletion, "/delete-account"], [about, "/about"],
  ] as const)("uses the public canonical origin and indexable metadata for %j", (metadata, path) => {
    expect(metadata.alternates?.canonical).toBe(`https://dealkr.com${path}`)
    expect(metadata.robots).toEqual({ index: true, follow: true })
  })
})
