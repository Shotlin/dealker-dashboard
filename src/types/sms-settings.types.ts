/** SMS OTP (2Factor.in) settings — mirror dealker-backend `sms_settings` (migration 260) and /admin/sms-settings. */

export type SmsTestStatus = "SUCCESS" | "FAILED"

/** Admin-safe view — the API key is never returned, only a masked tail. */
export interface SmsSettings {
  configured: boolean
  templateName: string
  isEnabled: boolean
  maskedKey: string | null
  demoPhones: string[]
  lastTestedAt: string | null
  lastTestStatus: SmsTestStatus | null
  lastTestMessage: string | null
  lastOtpTestAt: string | null
  lastOtpTestStatus: SmsTestStatus | null
  lastOtpTestMessage: string | null
  updatedAt: string | null
}

export interface SmsKeyTestResult {
  success: boolean
  balance: number | null
  message: string
}

export interface SmsSaveResult {
  settings: SmsSettings
  test: SmsKeyTestResult | null
}

/** A field left out stays as it is; `apiKey: ""` clears the key. */
export interface SaveSmsSettingsPayload {
  apiKey?: string
  templateName?: string
  isEnabled?: boolean
  demoPhones?: string[]
}

export interface SmsTestOtpSendResult {
  sent: boolean
  message: string
}

export interface SmsTestOtpVerifyResult {
  success: boolean
  message: string
}
