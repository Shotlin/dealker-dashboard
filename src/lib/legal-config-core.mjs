// Shared by Next's build configuration and the server-rendered public pages.
export const LEGAL_PLACEHOLDER = "[TO BE PROVIDED BY OWNER]"
export const DEFAULT_PUBLIC_DOMAIN = "https://dealkr.com"

const fields = {
  entityName: ["NEXT_PUBLIC_LEGAL_ENTITY_NAME"],
  address: ["NEXT_PUBLIC_LEGAL_ADDRESS"],
  grievanceOfficerName: ["NEXT_PUBLIC_LEGAL_GRIEVANCE_OFFICER_NAME"],
  grievanceEmail: ["NEXT_PUBLIC_LEGAL_GRIEVANCE_EMAIL"],
  grievancePhone: ["NEXT_PUBLIC_LEGAL_GRIEVANCE_PHONE"],
  supportEmail: ["NEXT_PUBLIC_LEGAL_SUPPORT_EMAIL", "support@dealkr.com"],
  supportPhone: ["NEXT_PUBLIC_LEGAL_SUPPORT_PHONE", "+91 70117 49005"],
  jurisdictionCity: ["NEXT_PUBLIC_LEGAL_JURISDICTION_CITY"],
  publicDomain: ["NEXT_PUBLIC_LEGAL_PUBLIC_DOMAIN", DEFAULT_PUBLIC_DOMAIN],
}

const publicEnv = () => ({
  NEXT_PUBLIC_LEGAL_ENTITY_NAME: process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME,
  NEXT_PUBLIC_LEGAL_ADDRESS: process.env.NEXT_PUBLIC_LEGAL_ADDRESS,
  NEXT_PUBLIC_LEGAL_GRIEVANCE_OFFICER_NAME: process.env.NEXT_PUBLIC_LEGAL_GRIEVANCE_OFFICER_NAME,
  NEXT_PUBLIC_LEGAL_GRIEVANCE_EMAIL: process.env.NEXT_PUBLIC_LEGAL_GRIEVANCE_EMAIL,
  NEXT_PUBLIC_LEGAL_GRIEVANCE_PHONE: process.env.NEXT_PUBLIC_LEGAL_GRIEVANCE_PHONE,
  NEXT_PUBLIC_LEGAL_SUPPORT_EMAIL: process.env.NEXT_PUBLIC_LEGAL_SUPPORT_EMAIL,
  NEXT_PUBLIC_LEGAL_SUPPORT_PHONE: process.env.NEXT_PUBLIC_LEGAL_SUPPORT_PHONE,
  NEXT_PUBLIC_LEGAL_JURISDICTION_CITY: process.env.NEXT_PUBLIC_LEGAL_JURISDICTION_CITY,
  NEXT_PUBLIC_LEGAL_PUBLIC_DOMAIN: process.env.NEXT_PUBLIC_LEGAL_PUBLIC_DOMAIN,
})

/** @param {NodeJS.ProcessEnv} env */
export function readLegalConfig(env = publicEnv()) {
  /** @param {string[]} field */
  const value = ([name, fallback = LEGAL_PLACEHOLDER]) => env[name]?.trim() || fallback

  return {
    entityName: value(fields.entityName),
    address: value(fields.address),
    grievanceOfficerName: value(fields.grievanceOfficerName),
    grievanceEmail: value(fields.grievanceEmail),
    grievancePhone: value(fields.grievancePhone),
    supportEmail: value(fields.supportEmail),
    supportPhone: value(fields.supportPhone),
    jurisdictionCity: value(fields.jurisdictionCity),
    publicDomain: value(fields.publicDomain),
  }
}

/** @param {NodeJS.ProcessEnv} env */
function missingLegalVariables(env) {
  const config = readLegalConfig(env)
  return /** @type {(keyof typeof fields)[]} */ (Object.keys(fields))
    .filter((key) => config[key] === LEGAL_PLACEHOLDER)
    .map((key) => fields[key][0])
}

/** @param {NodeJS.ProcessEnv} env */
export function isLegalConfigComplete(env = publicEnv()) {
  return missingLegalVariables(env).length === 0
}

/** @param {NodeJS.ProcessEnv} env */
export function assertProductionLegalConfig(env = process.env) {
  if (env.NODE_ENV !== "production" || env.LEGAL_ALLOW_PLACEHOLDERS === "1") return

  const missing = missingLegalVariables(env)
  if (missing.length > 0) {
    throw new Error(`Missing required public legal configuration: ${missing.join(", ")}. Set these variables before building for production. LEGAL_ALLOW_PLACEHOLDERS=1 is for staging only.`)
  }
}
