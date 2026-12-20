"use client"

/**
 * Distinct alert tones per notification family, synthesised with the Web Audio API (no audio files to
 * ship). An admin can tell a repair from an auction or a return by ear. Browsers block audio until a user
 * gesture, so `unlockAlertSounds()` runs on the first click/key. A mute switch is kept in localStorage.
 */

export type AlertTone = "order" | "repair" | "auction" | "sell" | "return" | "support" | "vendor" | "payment" | "default"

// [frequency Hz, duration s] sequences
const TONES: Record<AlertTone, Array<[number, number]>> = {
  order: [[880, 0.12], [1175, 0.12], [1568, 0.2]],
  repair: [[520, 0.15], [520, 0.15], [780, 0.25]],
  auction: [[660, 0.1], [880, 0.1], [660, 0.1], [1100, 0.25]],
  sell: [[700, 0.15], [933, 0.15], [1245, 0.2]],
  return: [[990, 0.18], [740, 0.18], [495, 0.3]],
  support: [[1046, 0.1], [1318, 0.18]],
  vendor: [[587, 0.15], [740, 0.15], [880, 0.15], [1175, 0.25]],
  payment: [[1318, 0.1], [1568, 0.25]],
  default: [[880, 0.2]],
}

/** Which tone each alert type uses. */
export const TONE_FOR_TYPE: Record<string, AlertTone> = {
  NEW_ORDER: "order", B2B_ORDER: "order", SCHEDULED_ORDER_DUE: "order", ORDER_CANCELLED: "return",
  REPAIR_REQUEST: "repair", REPAIR_UPDATE: "repair",
  AUCTION_STARTED: "auction", AUCTION_ENDING: "auction", AUCTION_WON: "auction", AUCTION_REQUEST: "auction",
  SELL_REQUEST: "sell", SELL_PAYOUT: "sell", EXCHANGE_REQUEST: "sell",
  REFUND_REQUEST: "return", PICKUP_FAILED: "return", DELIVERY_FAILED: "return", RTO: "return",
  DISPUTE_RAISED: "return", VENDOR_REPLIED: "support",
  NEW_SUPPORT_TICKET: "support", SUPPORT_MESSAGE: "support",
  NEW_VENDOR: "vendor", VENDOR_KYC: "vendor", PRODUCT_REQUEST: "vendor", DEMAND_POSTED: "vendor", QC_FAILED: "vendor",
  VENDOR_PAYOUT: "payment", CAMPAIGN_PURCHASED: "payment",
}

const MUTE_KEY = "dealkr.alertSound.muted"
let ctx: AudioContext | null = null
let lastPlay = 0

export const isAlertMuted = () => typeof window !== "undefined" && localStorage.getItem(MUTE_KEY) === "1"
export function setAlertMuted(muted: boolean) {
  localStorage.setItem(MUTE_KEY, muted ? "1" : "0")
  window.dispatchEvent(new Event("dealkr-alert-mute"))
}

function audio() {
  if (typeof window === "undefined") return null
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  return ctx
}

export function unlockAlertSounds() {
  const c = audio()
  if (c && c.state === "suspended") void c.resume()
}

export function playAlertTone(tone: AlertTone) {
  if (isAlertMuted()) return
  const now = Date.now()
  if (now - lastPlay < 700) return // a burst of alerts rings once
  lastPlay = now
  const c = audio()
  if (!c) return
  if (c.state === "suspended") void c.resume()
  let t = c.currentTime + 0.02
  for (const [freq, dur] of TONES[tone] ?? TONES.default) {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = "sine"
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain).connect(c.destination)
    osc.start(t)
    osc.stop(t + dur + 0.02)
    t += dur + 0.04
  }
}
