/** Visual QC + IMEI + invoice data per device (auction `devices[]`, listing units). */
export interface ChecklistReportItem { key: string; label: string; icon?: string; value: string; ok: boolean | null }
export interface ChecklistReportSection { key: string; title: string; items: ChecklistReportItem[] }
export interface ChecklistReport { passed: number; failed: number; sections: ChecklistReportSection[] }

export interface DeviceQcRow {
  /** unit_no on listing units, unitNo on auction devices — the table reads either. */
  unit_no?: number | string
  unitNo?: number | string
  imei?: string | null
  imeiMasked?: string | null
  battery_health?: number | null
  batteryHealth?: number | null
  score?: number | null
  /** Signed, short-lived link (owner vendor / admin only). */
  invoice_url?: string | null
  invoiceUrl?: string | null
  hasInvoice?: boolean
  has_invoice?: boolean
  checklist_report?: ChecklistReport | null
  checklistReport?: ChecklistReport | null
}
