"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2, Paperclip, Phone, Send, Store, UserRound, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { uploadEvidenceFile } from "@/services/refund-case.service"
import { supportApi } from "@/services/support.service"
import type { CaseMessage, RefundCase } from "@/types/refund-case.types"
import type { SupportAttachment } from "@/types/support.types"
import { fmtDateTime } from "./meta"

const errMsg = (e: unknown) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "The message was not sent"

function Files({ list }: { list: unknown[] }) {
  const files = list.map((a) => (typeof a === "string" ? { url: a } : (a as SupportAttachment))).filter((a) => a?.url)
  if (!files.length) return null
  return (
    <div className="mt-1 flex flex-wrap gap-1.5">
      {files.map((a) => (
        <a key={a.url} href={a.url} target="_blank" rel="noreferrer" className="text-xs underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {a.type === "IMAGE" ? <img src={a.url} alt={a.name || "Photo"} className="max-h-32 rounded-lg" /> : a.name || "File"}
        </a>
      ))}
    </div>
  )
}

function Message({ m, who }: { m: CaseMessage; who: string }) {
  if (m.from === "SYSTEM") return <p className="px-4 text-center text-xs text-muted-foreground">{m.body}</p>
  const mine = m.from === "AGENT"
  return (
    <div className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
      <div className={cn("max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm",
        m.internal ? "border border-yellow-300 bg-yellow-50" : mine ? "bg-primary text-primary-foreground" : "border bg-white")}>
        {m.internal && <b className="block text-[11px]">Private note</b>}
        {m.body}
        <Files list={m.attachments} />
      </div>
      <span className="mt-0.5 px-1 text-[11px] text-muted-foreground">{mine ? m.name ?? "Our team" : who} · {fmtDateTime(m.at)}</span>
    </div>
  )
}

/** One private chat. Writing the first message starts it; there is nothing to set up. */
export function CaseChat({ c, side, vendorId }: { c: RefundCase; side: "customer" | "vendor"; vendorId?: string }) {
  const qc = useQueryClient()
  const vendor = side === "vendor"
  const seller = c.sellers.find((s) => s.id === vendorId)
  const name = (vendor ? seller?.name : c.request.customer.name) ?? (vendor ? "Vendor" : "Customer")
  const phone = vendor ? seller?.phone : c.request.customer.phone
  // The chat about this return wins over an older chat about the same order.
  const mine = c.conversations.filter((v) => v.by_seller === vendor && (!vendor || !v.vendor_id || v.vendor_id === vendorId))
  const conv = [...mine].reverse().find((v) => v.linked_to_request) ?? mine[mine.length - 1]
  const [text, setText] = useState("")
  const [files, setFiles] = useState<SupportAttachment[]>([])
  const [uploading, setUploading] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const count = conv?.messages.length ?? 0
  const unread = conv?.unread ?? 0

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }) }, [count])
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["refund-requests", "case", c.request.id] })
    qc.invalidateQueries({ queryKey: ["support"] })
  }
  // On the screen means read, once the page is really looked at.
  useEffect(() => {
    if (!conv || !unread) return
    const read = () => { if (document.visibilityState === "visible") supportApi.markRead(conv.id).then(refresh).catch(() => {}) }
    read()
    document.addEventListener("visibilitychange", read)
    return () => document.removeEventListener("visibilitychange", read)
  }, [conv?.id, unread]) // eslint-disable-line react-hooks/exhaustive-deps

  const send = useMutation({
    mutationFn: async () => {
      const id = conv?.linked_to_request && !["CLOSED", "RESOLVED"].includes(conv.status)
        ? conv.id
        : (await supportApi.start({ refundRequestId: c.request.id, ...(vendor ? { vendorId } : {}) })).ticket.id
      return supportApi.send(id, text.trim(), false, files)
    },
    onSuccess: () => { setText(""); setFiles([]) },
    onError: (e) => toast.error(errMsg(e)),
    onSettled: refresh,
  })
  const add = async (picked: FileList | null) => {
    if (!picked?.length) return
    setUploading(true)
    try {
      for (const f of Array.from(picked).slice(0, 5 - files.length)) {
        if (f.size > 10 * 1024 * 1024) { toast.error(`${f.name} is larger than 10 MB`); continue }
        const { url } = await uploadEvidenceFile(f)
        setFiles((x) => [...x, { url, name: f.name, type: f.type.startsWith("image/") ? "IMAGE" : "FILE", size: f.size }])
      }
    } catch { toast.error("The file could not be uploaded") } finally {
      setUploading(false)
      if (file.current) file.current.value = ""
    }
  }
  const ready = (text.trim() || files.length > 0) && !send.isPending && !uploading
  const Icon = vendor ? Store : UserRound

  return (
    <section className={cn("flex h-[460px] min-w-0 flex-col overflow-hidden rounded-xl border border-t-4 bg-white", vendor ? "border-t-yellow-400" : "border-t-red-400")} data-testid={`chat-${side}`}>
      <header className="flex items-center gap-2.5 border-b px-4 py-3">
        <Icon className={cn("h-5 w-5 shrink-0", vendor ? "text-yellow-700" : "text-red-600")} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{name}</p><p className="text-xs text-muted-foreground">{vendor ? "Vendor" : "Customer"} · only you and they see this chat</p></div>
        {phone && <Button size="sm" variant="outline" asChild><a href={`tel:${phone}`}><Phone className="mr-1.5 h-3.5 w-3.5" />{phone}</a></Button>}
      </header>
      <div ref={list} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
        {!count ? <p className="pt-24 text-center text-sm text-muted-foreground">No messages yet. Write the first one below.</p>
          : conv!.messages.map((m) => <Message key={m.id} m={m} who={name} />)}
      </div>
      <footer className="space-y-2 border-t p-3">
        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{files.map((f) => (
            <button key={f.url} type="button" onClick={() => setFiles((x) => x.filter((y) => y.url !== f.url))} className="inline-flex max-w-[180px] items-center gap-1 rounded-full border px-2 py-0.5 text-xs" aria-label={`Remove ${f.name}`}><span className="truncate">{f.name}</span><X className="h-3 w-3" /></button>
          ))}</div>
        )}
        <div className="flex items-end gap-2">
          <input ref={file} type="file" multiple hidden onChange={(e) => add(e.target.files)} />
          <Button size="icon" variant="ghost" aria-label="Add a photo or file" disabled={uploading || files.length >= 5} onClick={() => file.current?.click()}>{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}</Button>
          <Textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} className="min-h-[40px] flex-1 resize-none" placeholder={`Write to the ${side}`} aria-label={`Write to the ${side}`}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (ready) send.mutate() } }} />
          <Button size="icon" aria-label={`Send to the ${side}`} disabled={!ready} onClick={() => send.mutate()}><Send className="h-4 w-4" /></Button>
        </div>
      </footer>
    </section>
  )
}

export function BothChats({ c }: { c: RefundCase }) {
  const vendors = c.sellers.filter((s, i, all) => s.id && all.findIndex((x) => x.id === s.id) === i)
  // Only the shops whose items are in this return, when we know which.
  const asked = new Set(c.products.filter((p) => p.disputed && p.seller?.id).map((p) => p.seller!.id))
  const shown = vendors.filter((v) => asked.size === 0 || asked.has(v.id))
  const [picked, setPicked] = useState<string | null>(null)
  const vendorId = picked ?? shown[0]?.id ?? null
  return (
    <div className="space-y-2">
      {shown.length > 1 && (
        <div className="flex flex-wrap justify-end gap-1.5">{shown.map((v) => <Button key={v.id} size="sm" variant={v.id === vendorId ? "default" : "outline"} onClick={() => setPicked(v.id)}>{v.name ?? "Vendor"}</Button>)}</div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <CaseChat c={c} side="customer" />
        {vendorId ? <CaseChat key={vendorId} c={c} side="vendor" vendorId={vendorId} /> : <p className="flex items-center justify-center rounded-xl border bg-white p-8 text-sm text-muted-foreground">This order has no vendor to talk to.</p>}
      </div>
    </div>
  )
}
