"use client"

/**
 * Header bell — two tabs: "To do" (work still waiting, per section, live counts; click opens that section)
 * and "Recent" (the latest alerts with per-admin read state). A speaker button mutes the alert sounds.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Volume2, VolumeX } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ComplaintPreview } from "@/components/disputes/DisputeSays"
import { useAlertActions, useAlertUnread, useAlerts, usePendingWork } from "@/hooks/useAlerts"
import { isAlertMuted, playAlertTone, setAlertMuted, unlockAlertSounds } from "@/lib/alertSound"
import { cn, formatRelativeTime } from "@/lib/utils"

export const SEVERITY_DOT: Record<string, string> = { CRITICAL: "bg-red-500", WARNING: "bg-amber-500", INFO: "bg-sky-500" }

export function NotificationPanel({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<"todo" | "recent">("todo")
  const [muted, setMuted] = useState(false)
  useEffect(() => {
    const sync = () => setMuted(isAlertMuted())
    sync()
    window.addEventListener("dealkr-alert-mute", sync)
    return () => window.removeEventListener("dealkr-alert-mute", sync)
  }, [])
  const unread = useAlertUnread()
  const feed = useAlerts({ limit: 40 })
  const work = usePendingWork()
  const { markRead, markAllRead } = useAlertActions()
  const count = unread.data?.total ?? 0
  const rows = feed.data?.data ?? []
  const todo = work.data?.items ?? []

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="end" sideOffset={8}>
        <div className="flex items-center justify-between p-4 pb-2">
          <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={muted ? "Unmute alert sounds" : "Mute alert sounds"}
              onClick={() => { unlockAlertSounds(); setAlertMuted(!muted); if (muted) playAlertTone("default") }}>
              {muted ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-muted-foreground" />}
            </Button>
            {tab === "recent" && count > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs text-brand-500 hover:text-brand-600" disabled={markAllRead.isPending} onClick={() => markAllRead.mutate(undefined)}>
                Mark all read
              </Button>
            )}
          </div>
        </div>
        <div className="flex gap-1 px-4 pb-2" role="tablist">
          {([["todo", `To do${work.data?.total ? ` (${work.data.total})` : ""}`], ["recent", `Recent${count ? ` (${count})` : ""}`]] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} data-testid={`bell-tab-${k}`} onClick={() => setTab(k)}
              className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", tab === k ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
        <Separator />
        <ScrollArea className="max-h-[380px]">
          {tab === "todo" ? (
            todo.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">Nothing is waiting for you 🎉</div>
            ) : todo.map((i) => (
              <button key={i.key} type="button" data-testid="bell-todo" onClick={() => { setOpen(false); router.push(i.key) }}
                className="flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-muted">
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">{i.count > 99 ? "99+" : i.count}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{i.label}</span>
              </button>
            ))
          ) : rows.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No notifications yet</div>
          ) : rows.map((a) => (
            <button key={a.id} type="button" data-testid="bell-alert"
              onClick={() => { if (!a.is_read) markRead.mutate([a.id]); setOpen(false); if (a.link) router.push(a.link) }}
              className={cn("flex w-full gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-muted", !a.is_read && "bg-brand-50/30")}>
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", SEVERITY_DOT[a.severity])} />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-sm text-foreground", !a.is_read && "font-medium")}>{a.title}</p>
                {a.complaint ? <ComplaintPreview complaint={a.complaint} /> : a.body && <p className="truncate text-xs text-muted-foreground">{a.body}</p>}
                <p className="mt-1 text-[10px] text-muted-foreground">{a.type_label ?? a.type} · {formatRelativeTime(a.created_at)}</p>
              </div>
            </button>
          ))}
        </ScrollArea>
        <Separator />
        <div className="p-2 text-center">
          <Button variant="ghost" size="sm" className="h-8 w-full text-xs" asChild><Link href="/alerts" onClick={() => setOpen(false)}>Open notification centre</Link></Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
