import api from "@/lib/api"
import type { ApiResponse } from "@/types"
import type {
  SaveSmsSettingsPayload,
  SmsKeyTestResult,
  SmsSaveResult,
  SmsSettings,
  SmsTestOtpSendResult,
  SmsTestOtpVerifyResult,
} from "@/types/sms-settings.types"

/** SMS OTP settings — talks to dealker-backend `/api/v1/admin/sms-settings`. The key is entered only here. */
export const smsSettingsService = {
  async get(): Promise<SmsSettings> {
    const { data } = await api.get<ApiResponse<SmsSettings>>("/admin/sms-settings")
    return data.data
  },

  /** Check a key (typed, or the saved one when empty) with 2Factor. No SMS is sent. */
  async testKey(apiKey: string): Promise<SmsKeyTestResult> {
    const { data } = await api.post<ApiResponse<SmsKeyTestResult>>("/admin/sms-settings/test", { apiKey })
    return data.data
  },

  async save(payload: SaveSmsSettingsPayload): Promise<SmsSaveResult> {
    const { data } = await api.put<ApiResponse<SmsSaveResult>>("/admin/sms-settings", payload)
    return data.data
  },

  /** Sends one REAL SMS to this phone. */
  async sendTestOtp(phone: string, apiKey: string, templateName: string): Promise<SmsTestOtpSendResult> {
    const { data } = await api.post<ApiResponse<SmsTestOtpSendResult>>("/admin/sms-settings/test-otp/send", {
      phone,
      apiKey,
      templateName,
    })
    return data.data
  },

  async verifyTestOtp(phone: string, otp: string): Promise<SmsTestOtpVerifyResult> {
    const { data } = await api.post<ApiResponse<SmsTestOtpVerifyResult>>("/admin/sms-settings/test-otp/verify", {
      phone,
      otp,
    })
    return data.data
  },
}
