"use client"

/**
 * SMS OTP — paste the 2Factor.in API key and the approved OTP template name, test the key, send a real test OTP,
 * and choose which few phone numbers keep the fixed demo OTP (store reviewers / demo accounts). Everyone else gets
 * a real SMS. Works for both mobile apps with no release (dealker-backend /api/v1/admin/sms-settings).
 * The key is stored encrypted and never shown again, only its last 4 characters.
 */

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CheckCircle2, Loader2, MessageSquareText, Plus, ShieldCheck, Smartphone, X, XCircle } from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { smsSettingsService } from "@/services/sms-settings.service"

function errorMessage(error: unknown): string {
  const resp = (error as { response?: { data?: { message?: string } } })?.response
  if (resp?.data?.message) return resp.data.message
  return error instanceof Error ? error.message : "Something went wrong"
}

const digits = (v: string) => v.replace(/\D/g, "").slice(-10)

export default function SmsOtpSettingsPage() {
  const qc = useQueryClient()
  const [apiKey, setApiKey] = useState("")
  const [template, setTemplate] = useState("")
  const [testPhone, setTestPhone] = useState("")
  const [testCode, setTestCode] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [demo, setDemo] = useState<string[]>([])
  const [newDemo, setNewDemo] = useState("")

  const { data, isLoading } = useQuery({ queryKey: ["sms-settings"], queryFn: () => smsSettingsService.get() })

  useEffect(() => {
    if (!data) return
    setTemplate(data.templateName)
    setDemo(data.demoPhones)
  }, [data])

  const refresh = (s: unknown) => qc.setQueryData(["sms-settings"], s)

  const testKey = useMutation({
    mutationFn: () => smsSettingsService.testKey(apiKey.trim()),
    onSuccess: (r) => (r.success ? toast.success(r.message) : toast.error(r.message)),
    onError: (e) => toast.error(errorMessage(e)),
  })

  const save = useMutation({
    mutationFn: (p: Parameters<typeof smsSettingsService.save>[0]) => smsSettingsService.save(p),
    onSuccess: (r) => {
      refresh(r.settings)
      setApiKey("")
      if (r.test && !r.test.success) toast.error(`Saved, but real SMS is not switched on: ${r.test.message}`)
      else toast.success("SMS OTP settings saved")
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const sendOtp = useMutation({
    mutationFn: () => smsSettingsService.sendTestOtp(digits(testPhone), apiKey.trim(), template.trim()),
    onSuccess: (r) => {
      if (r.sent) { setOtpSent(true); toast.success(r.message) } else toast.error(r.message)
      qc.invalidateQueries({ queryKey: ["sms-settings"] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const verifyOtp = useMutation({
    mutationFn: () => smsSettingsService.verifyTestOtp(digits(testPhone), testCode.trim()),
    onSuccess: (r) => {
      if (r.success) { toast.success(r.message); setOtpSent(false); setTestCode("") } else toast.error(r.message)
      qc.invalidateQueries({ queryKey: ["sms-settings"] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const addDemo = () => {
    const p = digits(newDemo)
    if (!/^[6-9]\d{9}$/.test(p)) return toast.error("Enter a valid 10-digit mobile number")
    if (!demo.includes(p)) setDemo([...demo, p])
    setNewDemo("")
  }

  const keyOrSaved = apiKey.trim() || data?.configured
  const demoChanged = !!data && JSON.stringify(demo) !== JSON.stringify(data.demoPhones)
  const templateChanged = !!data && template.trim() !== data.templateName

  return (
    <div className="space-y-6">
      <PageHeader
        title="SMS OTP"
        subtitle="Real OTP by SMS for login and sign-up in the customer and vendor apps. No app update is needed."
      />

      {isLoading || !data ? (
        <Skeleton className="h-64 w-full max-w-2xl" />
      ) : (
        <>
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareText className="h-5 w-5" /> 2Factor.in connection
              </CardTitle>
              <CardDescription>
                Paste your 2Factor API key and the name of your approved OTP template (DLT). A new key is checked
                with 2Factor before real SMS is switched on, and takes effect within a minute.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-2 text-sm" data-testid="sms-status">
                {data.isEnabled ? (
                  <><CheckCircle2 className="h-4 w-4 text-green-600" /> Real SMS is ON{data.maskedKey ? ` — key ${data.maskedKey}` : ""}</>
                ) : (
                  <><XCircle className="h-4 w-4 text-muted-foreground" /> {data.configured ? "Key saved but real SMS is switched off" : "Not set up — only the demo numbers below can log in"}</>
                )}
              </div>
              {data.lastTestedAt && (
                <p className="text-xs text-muted-foreground">
                  Last key check: {data.lastTestStatus === "SUCCESS" ? "passed" : "failed"} — {data.lastTestMessage} (
                  {new Date(data.lastTestedAt).toLocaleString()})
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sms-key">{data.configured ? "Replace API key" : "2Factor API key"}</Label>
                  <Input
                    id="sms-key"
                    type="password"
                    autoComplete="off"
                    value={apiKey}
                    placeholder={data.configured ? "Leave empty to keep the saved key" : "Paste your 2Factor API key"}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sms-template">OTP template name</Label>
                  <Input
                    id="sms-template"
                    autoComplete="off"
                    value={template}
                    placeholder="e.g. DealkrOTP"
                    onChange={(e) => setTemplate(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" disabled={!keyOrSaved || testKey.isPending} onClick={() => testKey.mutate()}>
                  {testKey.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Test key
                </Button>
                <Button
                  disabled={save.isPending || !template.trim() || (!apiKey.trim() && !data.configured)}
                  onClick={() => save.mutate({ ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}), templateName: template.trim(), isEnabled: true })}
                >
                  {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save &amp; turn on real SMS
                </Button>
              </div>
              {data.configured && (
                <div className="flex items-center justify-between rounded-md border p-3">
                  <div>
                    <p className="text-sm font-medium">Send real SMS OTPs</p>
                    <p className="text-xs text-muted-foreground">
                      Off = no real SMS is sent, so only the demo numbers can log in.
                      {templateChanged && " Save the new template name first."}
                    </p>
                  </div>
                  <Switch
                    checked={data.isEnabled}
                    disabled={save.isPending || templateChanged}
                    onCheckedChange={(v) => save.mutate({ isEnabled: v })}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5" /> Send a test OTP
              </CardTitle>
              <CardDescription>
                Sends one real SMS to your phone and checks the code you receive. This is the proof that login will
                really work. It uses one SMS credit.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="sms-test-phone">Your mobile number</Label>
                  <Input id="sms-test-phone" inputMode="numeric" value={testPhone} placeholder="10-digit number"
                    onChange={(e) => { setTestPhone(e.target.value); setOtpSent(false) }} />
                </div>
                <div className="flex items-end">
                  <Button variant="outline" disabled={digits(testPhone).length !== 10 || (!keyOrSaved) || sendOtp.isPending} onClick={() => sendOtp.mutate()}>
                    {sendOtp.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send test OTP
                  </Button>
                </div>
              </div>
              {otpSent && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sms-test-code">Code you received</Label>
                    <Input id="sms-test-code" inputMode="numeric" value={testCode} placeholder="6-digit code" onChange={(e) => setTestCode(e.target.value)} />
                  </div>
                  <div className="flex items-end">
                    <Button disabled={testCode.trim().length < 4 || verifyOtp.isPending} onClick={() => verifyOtp.mutate()}>
                      {verifyOtp.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Check the code
                    </Button>
                  </div>
                </div>
              )}
              {data.lastOtpTestAt && (
                <p className="text-xs text-muted-foreground" data-testid="sms-last-otp">
                  Last test OTP: {data.lastOtpTestStatus === "SUCCESS" ? "worked" : "failed"} — {data.lastOtpTestMessage} (
                  {new Date(data.lastOtpTestAt).toLocaleString()})
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" /> Demo numbers
              </CardTitle>
              <CardDescription>
                These numbers always log in with the demo code 123456 and never get a real SMS (Play Store reviewers and
                demo accounts). Every other number gets a real OTP.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2" data-testid="sms-demo-list">
                {demo.length === 0 && <p className="text-sm text-muted-foreground">No demo numbers.</p>}
                {demo.map((p) => (
                  <span key={p} className="inline-flex items-center gap-1 rounded-full border bg-muted px-3 py-1 text-sm">
                    {p}
                    <button type="button" aria-label={`Remove ${p}`} className="text-muted-foreground hover:text-foreground" onClick={() => setDemo(demo.filter((x) => x !== p))}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input className="max-w-[220px]" inputMode="numeric" value={newDemo} placeholder="Add a 10-digit number"
                  onChange={(e) => setNewDemo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addDemo() }} />
                <Button variant="outline" onClick={addDemo}><Plus className="mr-1 h-4 w-4" /> Add</Button>
                <Button disabled={!demoChanged || save.isPending} onClick={() => save.mutate({ demoPhones: demo })}>
                  {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save list
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
