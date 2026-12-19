"use client"

/** Brand / offer landing pages: create, open in the builder, copy a design, delete. */

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Copy, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createPromoPage, deletePromoPage, listPromoPages, type PromoPage } from "@/services/promo-pages.service"
import { slugify, starterBlocks } from "@/components/promo-pages/blocks"

const errorText = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? (e as Error).message
const BLANK = "starter"

export default function PromoPagesList() {
  const router = useRouter()
  const client = useQueryClient()
  const { data: pages, isLoading, isError } = useQuery({ queryKey: ["promo-pages"], queryFn: listPromoPages })
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [address, setAddress] = useState("")
  const [brand, setBrand] = useState("")
  const [design, setDesign] = useState(BLANK)
  const slug = address || slugify(title)

  const start = (from?: PromoPage) => {
    setDesign(from?.id ?? BLANK)
    setTitle(from ? `${from.title} copy` : "")
    setAddress("")
    setBrand("")
    setOpen(true)
  }

  const create = useMutation({
    mutationFn: () => {
      const source = pages?.find((p) => p.id === design)
      return createPromoPage({
        title: title.trim(),
        slug,
        accent: source?.accent ?? "#FFC400",
        blocks: source?.blocks ?? starterBlocks(title.trim(), brand.trim() || title.trim().split(" ")[0]),
      })
    },
    onSuccess: (page) => {
      client.invalidateQueries({ queryKey: ["promo-pages"] })
      router.push(`/promo-pages/${page.id}`)
    },
    onError: (e) => toast.error(errorText(e)),
  })
  const remove = useMutation({
    mutationFn: deletePromoPage,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["promo-pages"] })
      toast.success("Page deleted")
    },
    onError: (e) => toast.error(errorText(e)),
  })

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Promo pages</h1>
          <p className="text-sm text-muted-foreground">
            Brand and offer pages the app opens from a home chip or banner. Build one from blocks and watch it on the phone preview.
          </p>
        </div>
        <Button onClick={() => start()}><Plus className="mr-1 h-4 w-4" /> New page</Button>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {isError && <p className="text-sm text-red-600">Could not load promo pages. Check that the backend is updated.</p>}
      {pages?.length === 0 && <p className="text-sm text-muted-foreground">No pages yet.</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {pages?.map((p) => (
          <Card key={p.id} className="shadow-none">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.title}</p>
                <p className="truncate text-xs text-muted-foreground">/promo/{p.slug} · {p.blocks.length} blocks</p>
                <Badge variant="outline" className="mt-1">{p.isLive ? (p.hasUnpublishedChanges ? "Live · changes not published" : "Live") : "Not live"}</Badge>
              </div>
              <Button size="sm" onClick={() => router.push(`/promo-pages/${p.id}`)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit</Button>
              <Button size="icon" variant="ghost" aria-label={`Copy design of ${p.title}`} onClick={() => start(p)}><Copy className="h-4 w-4" /></Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Delete ${p.title}`}
                onClick={() => window.confirm(`Delete “${p.title}” for good? Home chips that open it will show “offer ended”.`) && remove.mutate(p.id)}
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New promo page</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Start from</Label>
              <Select value={design} onValueChange={setDesign}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={BLANK}>A simple starter layout</SelectItem>
                  {pages?.map((p) => <SelectItem key={p.id} value={p.id}>Design of “{p.title}”</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="promo-title">Title</Label>
              <Input id="promo-title" value={title} maxLength={80} placeholder="Vivo Week" onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="promo-slug">Address (cannot be changed later)</Label>
              <Input id="promo-slug" value={slug} onChange={(e) => setAddress(slugify(e.target.value) + (e.target.value.endsWith("-") ? "-" : ""))} />
            </div>
            {design === BLANK && (
              <div className="space-y-1">
                <Label htmlFor="promo-brand">Brand or search word</Label>
                <Input id="promo-brand" value={brand} placeholder="vivo" onChange={(e) => setBrand(e.target.value)} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button disabled={title.trim().length < 2 || slug.length < 2 || create.isPending} onClick={() => create.mutate()}>
              Create page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
