import { readLegalConfig } from "./legal-config-core.mjs"

export { DEFAULT_PUBLIC_DOMAIN, isLegalConfigComplete, LEGAL_PLACEHOLDER } from "./legal-config-core.mjs"

export const legalConfig = readLegalConfig()
