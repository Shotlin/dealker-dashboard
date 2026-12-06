import { describe, expect, it } from "vitest"
import { assertProductionLegalConfig, readLegalConfig } from "@/lib/legal-config-core.mjs"
import { isLegalConfigComplete, LEGAL_PLACEHOLDER } from "@/lib/legal-config"

describe("public legal configuration", () => {
  it("defaults support and the public domain and marks unknown owner values", () => {
    expect(readLegalConfig({})).toMatchObject({
      entityName: LEGAL_PLACEHOLDER,
      address: LEGAL_PLACEHOLDER,
      jurisdictionCity: LEGAL_PLACEHOLDER,
      supportEmail: "support@dealkr.com",
      supportPhone: "+91 70117 49005",
      publicDomain: "https://dealkr.com",
    })
    expect(isLegalConfigComplete({})).toBe(false)
  })

  it("lists all missing variables and explicit markers on production builds", () => {
    const env = {
      NODE_ENV: "production",
      NEXT_PUBLIC_LEGAL_ENTITY_NAME: "  ",
      NEXT_PUBLIC_LEGAL_SUPPORT_EMAIL: LEGAL_PLACEHOLDER,
    }
    expect(() => assertProductionLegalConfig(env)).toThrow(
      /NEXT_PUBLIC_LEGAL_ENTITY_NAME, NEXT_PUBLIC_LEGAL_ADDRESS, NEXT_PUBLIC_LEGAL_GRIEVANCE_OFFICER_NAME, NEXT_PUBLIC_LEGAL_GRIEVANCE_EMAIL, NEXT_PUBLIC_LEGAL_GRIEVANCE_PHONE, NEXT_PUBLIC_LEGAL_SUPPORT_EMAIL, NEXT_PUBLIC_LEGAL_JURISDICTION_CITY/,
    )
    expect(() => assertProductionLegalConfig({ ...env, LEGAL_ALLOW_PLACEHOLDERS: "0" })).toThrow()
  })

  it("permits development, the explicit staging opt-in, and complete production configuration", () => {
    expect(() => assertProductionLegalConfig({ NODE_ENV: "development" })).not.toThrow()
    expect(() => assertProductionLegalConfig({ NODE_ENV: "production", LEGAL_ALLOW_PLACEHOLDERS: "1" })).not.toThrow()

    const env = {
      NODE_ENV: "production",
      NEXT_PUBLIC_LEGAL_ENTITY_NAME: "Test entity",
      NEXT_PUBLIC_LEGAL_ADDRESS: "Test address",
      NEXT_PUBLIC_LEGAL_GRIEVANCE_OFFICER_NAME: "Test contact",
      NEXT_PUBLIC_LEGAL_GRIEVANCE_EMAIL: "test@example.test",
      NEXT_PUBLIC_LEGAL_GRIEVANCE_PHONE: "0000000000",
      NEXT_PUBLIC_LEGAL_JURISDICTION_CITY: "Test city",
    }
    expect(isLegalConfigComplete(env)).toBe(true)
    expect(() => assertProductionLegalConfig(env)).not.toThrow()
  })
})
