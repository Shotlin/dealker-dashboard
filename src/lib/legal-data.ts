export const LEGAL_UPDATED_DATE = "30 November 2026"
export const LEGAL_UPDATED_ISO = "2026-11-30"

export const retentionRows = [
  {
    data: "Consent records",
    duration: "Kept after account deletion.",
    reason: "What you agreed to, the policy version, language and time are kept against an internal account reference as proof of consent.",
  },
  {
    data: "Profile, activity and sign-in data",
    duration: "Removed from the active account when deletion is confirmed.",
    reason: "We clear your name, phone, email, date of birth, profile image, saved addresses, push tokens, sessions, wishlist, cart and referral links. Account-linked activity is removed or stripped of direct identifiers.",
  },
  {
    data: "Messages, photos and device evidence",
    duration: "Account links and file references are removed when deletion is confirmed. Files in Dealkr’s storage are queued for removal.",
    reason: "This covers support chats and attachments, and uploaded device photos and IMEI evidence for closed sell, exchange and repair requests. Open disputes and requests must be resolved first.",
  },
  {
    data: "Orders, invoices, payments, refunds and wallet history",
    duration: "We use eight years as a guide for tax and GST records. Payment and wallet ledgers are kept for the applicable recordkeeping period.",
    reason: "We keep the records needed for tax, payment obligations and reconciliation. Transaction records can use an internal account reference after deletion. Issued invoices are kept for recordkeeping.",
  },
  {
    data: "Vendor identity checks and payout records",
    duration: "For the applicable statutory recordkeeping period.",
    reason: "We keep the records required for vendor verification, payouts and related audits.",
  },
  {
    data: "Protected phone identifier and deletion record",
    duration: "For as long as needed for fraud prevention and deletion accountability.",
    reason: "We keep a protected, salted hash of the phone number to enforce bans and a minimal record of the deletion linked to an internal account reference.",
  },
  {
    data: "Backups",
    duration: "Removed during normal backup rotation, with a target of 35 days or less.",
    reason: "Backups support service recovery while older copies rotate out.",
  },
] as const
