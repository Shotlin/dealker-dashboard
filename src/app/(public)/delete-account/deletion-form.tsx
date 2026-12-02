"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"

type Phase = "phone" | "code" | "blocked" | "deleted"
type Status = { message: string; blockers?: string[] }

const codeNotice = "If an account exists for this number, we’ll send a verification code by SMS."
const rateLimit = "Too many attempts. Wait before trying again."
const networkError = "We couldn’t reach Dealkr. Check your connection and try again."

const blockerGuidance: Record<string, string> = {
  ACTIVE_ORDERS: "Active orders. Wait for the order to complete or resolve the cancellation in the app.",
  OPEN_RETURNS_OR_DISPUTES: "Open returns or disputes. Finish the case or contact support to resolve it.",
  WALLET_BALANCE: "Wallet balance. Use the remaining balance on eligible purchases or contact support about clearing it.",
  OPEN_AUCTION_BID_OR_WIN: "An open auction bid or win. Wait for the auction to end and resolve any payment or order.",
  PENDING_PAYOUT: "Pending payout. Wait for it to complete or contact support if it is delayed.",
  OPEN_SELL_OR_REPAIR: "Open sell, exchange or repair request. Finish or close the request in the app.",
  VENDOR_ACTIVE_LISTINGS_ORDERS: "Active vendor listings or work. Take down active listings and complete outstanding orders or fulfilment.",
}

const inputClass = "block w-full rounded-md border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:bg-slate-100"
const buttonClass = "rounded-md bg-indigo-800 px-4 py-2.5 font-semibold text-white hover:bg-indigo-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-500"
const secondaryClass = "w-fit rounded-sm py-1 text-sm font-medium text-indigo-800 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"

async function postDeletion(action: "request" | "confirm", fields: { phone: string; otp?: string }) {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "")
  if (!base) throw new Error("Missing API base URL")

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(`${base}/public/account-deletion/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal,
      body: JSON.stringify(fields),
    })
    const body: { code?: string; deleted?: boolean; blockers?: { type: string }[] } =
      action === "confirm" && response.status !== 429 ? await response.json().catch(() => ({})) ?? {} : {}
    return { response, body }
  } finally {
    clearTimeout(timeout)
  }
}

function normalizePhone(value: string) {
  const digits = value.replace(/[\s-]/g, "")
  return digits.replace(/^(?:\+91|91(?=\d{10}$))/, "")
}

export default function DeletionForm() {
  const [phase, setPhase] = useState<Phase>("phone")
  const [phone, setPhone] = useState("")
  const [otp, setOtp] = useState("")
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState<"request" | "confirm" | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const inFlight = useRef(false)
  const codeInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (phase === "code") codeInput.current?.focus()
  }, [phase])

  function reset() {
    setPhone("")
    setOtp("")
    setConfirmed(false)
    setStatus(null)
    setPhase("phone")
  }

  async function sendCode() {
    if (inFlight.current) return

    const normalized = normalizePhone(phone)
    if (!/^[6-9]\d{9}$/.test(normalized)) {
      setStatus({ message: "Enter the 10-digit Indian mobile number linked to your account." })
      return
    }

    inFlight.current = true
    setBusy("request")
    setStatus({ message: "Sending code…" })
    try {
      const { response } = await postDeletion("request", { phone: normalized })
      if (response.ok) {
        setPhone(normalized)
        setOtp("")
        setConfirmed(false)
        setPhase("code")
        setStatus({ message: codeNotice })
      } else {
        setStatus({ message: response.status === 429 ? rateLimit : "We couldn’t request a code. Try again or contact support." })
      }
    } catch {
      setStatus({ message: networkError })
    } finally {
      inFlight.current = false
      setBusy(null)
    }
  }

  async function deleteAccount() {
    if (inFlight.current || !confirmed || !/^\d{6}$/.test(otp)) return

    inFlight.current = true
    setBusy("confirm")
    setStatus({ message: "Verifying the code and checking your account…" })
    try {
      const { response, body } = await postDeletion("confirm", { phone, otp })
      if (response.ok && body.deleted === true) {
        reset()
        setPhase("deleted")
        setStatus({ message: "Your Dealkr account has been deleted." })
      } else if (body.code === "DELETION_BLOCKED") {
        setPhone("")
        setOtp("")
        setConfirmed(false)
        setPhase("blocked")
        const blockers = Array.isArray(body.blockers) ? body.blockers.map(({ type }) =>
          Object.prototype.hasOwnProperty.call(blockerGuidance, type) ? blockerGuidance[type] : "An account issue needs attention. Contact support for help.",
        ) : []
        setStatus({
          message: "Your account is still active. Resolve these issues and request a new code to try again.",
          blockers: blockers.length ? blockers : ["Contact support to find out what needs to be resolved."],
        })
      } else if (response.status === 429) {
        setStatus({ message: rateLimit })
      } else if (body.code === "INVALID_OTP" || body.code === "OTP_EXPIRED") {
        setOtp("")
        setStatus({ message: "That code is incorrect or has expired. Check the code or request a new one." })
      } else if (response.status === 403) {
        reset()
        setStatus({ message: "This account can’t be deleted here. Contact support for help." })
      } else {
        setStatus({ message: "We couldn’t confirm deletion. Try again or contact support." })
      }
    } catch {
      setStatus({ message: "We couldn’t confirm the result. Check your connection and try again, or contact support." })
    } finally {
      inFlight.current = false
      setBusy(null)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (phase === "phone") void sendCode()
    if (phase === "code") void deleteAccount()
  }

  return (
    <div className="mt-4 rounded-lg border border-slate-300 bg-slate-50 p-4 sm:p-6 print:hidden">
      {phase === "phone" || phase === "code" ? (
        <form onSubmit={submit}>
          <fieldset disabled={busy !== null} className="grid gap-4">
            <legend className="sr-only">{phase === "phone" ? "Request a verification code" : "Confirm account deletion"}</legend>
            {phase === "phone" ? (
              <>
                <div>
                  <label htmlFor="deletion-phone" className="mb-1 block font-semibold">Mobile number</label>
                  <input id="deletion-phone" type="tel" autoComplete="tel" required maxLength={24} aria-describedby="deletion-phone-help" value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} />
                  <span id="deletion-phone-help" className="mt-1 block text-sm text-slate-600">Use the Indian mobile number registered to your Dealkr account.</span>
                </div>
                <button type="submit" className={buttonClass}>{busy === "request" ? "Sending code…" : "Send code"}</button>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="deletion-code" className="mb-1 block font-semibold">6-digit code</label>
                  <input ref={codeInput} id="deletion-code" type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} className={inputClass} />
                </div>
                <label className="flex items-start gap-3">
                  <input type="checkbox" className="mt-1.5 size-4 accent-indigo-800" required checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                  <span>I understand this cannot be undone</span>
                </label>
                <button type="submit" disabled={!confirmed || otp.length !== 6} className={buttonClass}>
                  {busy === "confirm" ? "Deleting account…" : "Delete my account"}
                </button>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  <button type="button" onClick={() => void sendCode()} className={secondaryClass}>Send a new code</button>
                  <button type="button" onClick={reset} className={secondaryClass}>Use a different number</button>
                </div>
              </>
            )}
          </fieldset>
        </form>
      ) : null}
      <div role="status" aria-live="polite" aria-atomic="true">
        {status && (
          <>
            <p>{status.message}</p>
            {status.blockers && <ul>{status.blockers.map((blocker, index) => <li key={index}>{blocker}</li>)}</ul>}
          </>
        )}
      </div>
      {phase === "blocked" && <button type="button" className={secondaryClass} onClick={reset}>Start a new request</button>}
    </div>
  )
}
