"use client"

/** Block list on the left, live phone in the middle, the selected block's settings on the right. */

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ArrowDown, ArrowLeft, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ThemeColorPicker } from "@/components/themes/ThemeColorPicker"
import { publishPromoPage, savePromoPage, unpublishPromoPage, type PromoPage, type PromoPageDraft } from "@/services/promo-pages.service"
import { BLOCK_META, newBlock, newBlockId, type BlockType, type PromoBlock } from "./blocks"
import { BlockForm } from "./BlockForm"
import { PromoPhonePreview } from "./PromoPhonePreview"

const draftOf = (p: PromoPage): PromoPageDraft => ({ title: p.title, accent: p.accent, blocks: p.blocks })
const errorText = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? (e as Error).message

function BlockRow({ block, index, count, selected, onSelect, onMove, onCopy, onRemove }: {
  block: PromoBlock
  index: number
  count: number
  selected: boolean
  onSelect: () => void
  onMove: (to: number) => void
  onCopy: () => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: block.id })
  const name = BLOCK_META[block.type].name
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-lg border bg-card ${selected ? "border-primary ring-1 ring-primary" : ""}`}
    >
      <div className="flex items-center gap-1 p-2">
        <button type="button" className="cursor-grab text-muted-foreground" aria-label={`Drag ${name}`} {...attributes} {...listeners}>
          <GripVertical className="h-4 w-4" />
        </button>
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onSelect}>
          <span className="block text-xs font-semibold">{name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{block.title ?? block.label ?? block.items?.map((i) => i.title).join(" · ") ?? ""}</span>
        </button>
      </div>
      {selected && (
        <div className="flex justify-end gap-1 border-t p-1">
          <Button type="button" size="icon" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp className="h-4 w-4" /></Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Move down" disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown className="h-4 w-4" /></Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Duplicate block" onClick={onCopy}><Copy className="h-4 w-4" /></Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Delete block" onClick={onRemove}><Trash2 className="h-4 w-4 text-red-600" /></Button>
        </div>
      )}
    </div>
  )
}

export function PromoPageEditor({ page }: { page: PromoPage }) {
  const router = useRouter()
  const client = useQueryClient()
  const [saved, setSaved] = useState(page)
  const [draft, setDraft] = useState<PromoPageDraft>(() => draftOf(page))
  const [selectedId, setSelectedId] = useState<string | null>(page.blocks[0]?.id ?? null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(saved))
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const done = (next: PromoPage, message: string) => {
    setSaved(next)
    setDraft(draftOf(next))
    client.setQueryData(["promo-page", next.id], next)
    client.invalidateQueries({ queryKey: ["promo-pages"] })
    toast.success(message)
  }
  const save = useMutation({
    mutationFn: () => savePromoPage(page.id, draft),
    onSuccess: (p) => done(p, "Draft saved"),
    onError: (e) => toast.error(errorText(e)),
  })
  const publish = useMutation({
    mutationFn: async () => {
      if (dirty) await savePromoPage(page.id, draft)
      return publishPromoPage(page.id)
    },
    onSuccess: (p) => done(p, "Published — the app shows it now"),
    onError: (e) => toast.error(errorText(e)),
  })
  const unpublish = useMutation({
    mutationFn: () => unpublishPromoPage(page.id),
    onSuccess: (p) => {
      // Keep unsaved edits: only the live state changed.
      setSaved((s) => ({ ...s, isLive: p.isLive, hasUnpublishedChanges: false }))
      client.invalidateQueries({ queryKey: ["promo-pages"] })
      toast.success("Taken down")
    },
    onError: (e) => toast.error(errorText(e)),
  })
  const busy = save.isPending || publish.isPending || unpublish.isPending

  const setBlocks = (fn: (b: PromoBlock[]) => PromoBlock[]) => setDraft((d) => ({ ...d, blocks: fn(d.blocks) }))
  const selected = draft.blocks.find((b) => b.id === selectedId)
  const brand = draft.blocks.find((b) => b.source?.query)?.source?.query ?? draft.title.split(" ")[0]

  const add = (type: BlockType) => {
    const block = newBlock(type, brand)
    // The collapsing header must be first; everything else goes after the selection.
    setBlocks((all) => {
      if (type === "hero" && all[0]?.type !== "hero") return [block, ...all]
      const at = all.findIndex((b) => b.id === selectedId)
      return at < 0 ? [...all, block] : [...all.slice(0, at + 1), block, ...all.slice(at + 1)]
    })
    setSelectedId(block.id)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    setBlocks((all) => arrayMove(all, all.findIndex((b) => b.id === active.id), all.findIndex((b) => b.id === over.id)))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to promo pages"
          onClick={() => (!dirty || window.confirm("Leave without saving your changes?")) && router.push("/promo-pages")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold">{draft.title || "Untitled"}</h1>
          <p className="text-xs text-muted-foreground">App link: /promo/{saved.slug}</p>
        </div>
        <Badge variant="outline">{saved.isLive ? (saved.hasUnpublishedChanges || dirty ? "Live · changes not published" : "Live") : "Not live"}</Badge>
        {saved.isLive && <Button variant="ghost" disabled={busy} onClick={() => unpublish.mutate()}>Take down</Button>}
        <Button variant="outline" disabled={busy || !dirty} onClick={() => save.mutate()}>Save draft</Button>
        <Button disabled={busy} onClick={() => publish.mutate()}>Publish</Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[260px_minmax(440px,1fr)_360px]">
        <div className="space-y-3">
          <div className="space-y-2 rounded-lg border p-3">
            <Label className="text-xs">Page title</Label>
            <Input value={draft.title} maxLength={80} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <ThemeColorPicker label="Accent colour" value={draft.accent} onChange={(accent) => setDraft((d) => ({ ...d, accent }))} />
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={draft.blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {draft.blocks.map((b, i) => (
                  <BlockRow
                    key={b.id}
                    block={b}
                    index={i}
                    count={draft.blocks.length}
                    selected={b.id === selectedId}
                    onSelect={() => setSelectedId(b.id)}
                    onMove={(to) => setBlocks((all) => arrayMove(all, i, to))}
                    onCopy={() => {
                      const copy = { ...structuredClone(b), id: newBlockId(b.type) }
                      setBlocks((all) => [...all.slice(0, i + 1), copy, ...all.slice(i + 1)])
                      setSelectedId(copy.id)
                    }}
                    onRemove={() => {
                      setBlocks((all) => all.filter((x) => x.id !== b.id))
                      setSelectedId(null)
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full"><Plus className="mr-1 h-4 w-4" /> Add block</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              {(Object.keys(BLOCK_META) as BlockType[]).map((type) => (
                <DropdownMenuItem key={type} onClick={() => add(type)} className="flex-col items-start">
                  <span className="text-sm font-medium">{BLOCK_META[type].name}</span>
                  <span className="text-xs text-muted-foreground">{BLOCK_META[type].hint}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="overflow-x-auto">
          <PromoPhonePreview accent={draft.accent} blocks={draft.blocks} selectedId={selectedId} onSelect={setSelectedId} />
          <p className="mt-2 text-center text-[11px] text-muted-foreground">Preview with live products. Animations play in the app.</p>
        </div>

        <div className="max-h-[820px] overflow-y-auto rounded-lg border p-4">
          {selected ? (
            <>
              <p className="mb-3 text-sm font-semibold">{BLOCK_META[selected.type].name}</p>
              <BlockForm
                key={selected.id}
                block={selected}
                patch={(p) => setBlocks((all) => all.map((b) => (b.id === selected.id ? { ...b, ...p } : b)))}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Pick a block to edit it.</p>
          )}
        </div>
      </div>
    </div>
  )
}
