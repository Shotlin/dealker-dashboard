"use client"

import { useEffect } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

export interface LightboxItem {
  src: string
  type: "IMAGE" | "VIDEO"
  title?: string
}

interface Props {
  items: LightboxItem[]
  /** Index of the open item, or null when closed. */
  index: number | null
  onIndexChange: (i: number | null) => void
}

/** Pop-up viewer for photos and videos. Never navigates; Esc / outside click / X close it. */
export function MediaLightbox({ items, index, onIndexChange }: Props) {
  const open = index !== null && index >= 0 && index < items.length
  const item = open ? items[index as number] : null
  const many = items.length > 1
  const go = (d: number) => index !== null && onIndexChange((index + d + items.length) % items.length)

  useEffect(() => {
    if (!open || !many) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1)
      else if (e.key === "ArrowRight") go(1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, many, index, items.length])

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onIndexChange(null) }}>
      <DialogContent className="flex h-[92vh] w-[96vw] max-w-[96vw] items-center justify-center gap-0 border-0 bg-black/90 p-2 text-white sm:rounded-lg">
        <DialogTitle className="sr-only">{item?.title ?? (item?.type === "VIDEO" ? "Video" : "Photo")}</DialogTitle>
        <DialogDescription className="sr-only">Media preview</DialogDescription>
        {item && (item.type === "VIDEO" ? (
          // key forces a fresh player when moving between items
          <video key={item.src} src={item.src} controls autoPlay playsInline className="max-h-full max-w-full rounded" data-testid="lightbox-video" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={item.src} src={item.src} alt={item.title ?? "Photo"} className="max-h-full max-w-full rounded object-contain" />
        ))}
        {many && (
          <>
            <button type="button" aria-label="Previous" onClick={() => go(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2 hover:bg-white/40"><ChevronLeft className="h-6 w-6" /></button>
            <button type="button" aria-label="Next" onClick={() => go(1)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-2 hover:bg-white/40"><ChevronRight className="h-6 w-6" /></button>
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded bg-black/60 px-2 py-0.5 text-xs">{(index as number) + 1} / {items.length}</span>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
