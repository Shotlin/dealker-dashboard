"use client"

/**
 * Offer chips beside the home search bar ("Apple devices · 50% off", "Accessories · 20% off", …).
 * Each chip: title + subtitle + colours (or artwork), a link to any category / offer bundle / product /
 * search / URL, and an optional "only near a vendor offering exchange (5 km)" switch.
 */

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ThemeColorPicker } from "@/components/themes/ThemeColorPicker"
import { ThemeImageUploader } from "@/components/themes/ThemeImageUploader"
import { LinkPicker } from "@/components/builder/LinkPicker"
import { SEARCH_BOX_IMAGE_SPEC, type PromoChip } from "@/types/theme.types"

const MAX_CHIPS = 6

const newChip = (): PromoChip => ({
  id: `chip_${Math.random().toString(36).slice(2, 9)}`,
  title: "Apple devices",
  subtitle: "Up to 50% off",
  imageUrl: null,
  bgColor: "#1D2A6B",
  textColor: "#FFFFFF",
  link: "",
  nearbyExchangeOnly: false,
  active: true,
})

export function PromoChipsEditor({
  chips,
  onChange,
}: {
  chips: PromoChip[]
  onChange: (next: PromoChip[]) => void
}) {
  const patch = (i: number, p: Partial<PromoChip>) =>
    onChange(chips.map((c, idx) => (idx === i ? { ...c, ...p } : c)))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= chips.length) return
    const next = [...chips]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <div>
        <p className="text-sm font-semibold text-slate-900">Offer chips</p>
        <p className="text-xs text-slate-500">
          Tappable offers right of the search bar. When at least one chip is set, they replace the single promo box.
          Link a chip to a category, an offer bundle (Categories → Bundles), a product, a search (e.g. /search?q=Apple) or a URL.
        </p>
      </div>

      {chips.map((chip, i) => (
        <div key={chip.id} className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex h-10 min-w-0 flex-1 flex-col justify-center rounded-md px-3"
              style={{ background: chip.bgColor, color: chip.textColor }}
            >
              <span className="truncate text-xs font-bold leading-tight">{chip.title || "Title"}</span>
              <span className="truncate text-[10px] leading-tight opacity-90">{chip.subtitle}</span>
            </div>
            <Button type="button" size="icon" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => move(i, 1)} disabled={i === chips.length - 1} aria-label="Move down">
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => onChange(chips.filter((_, idx) => idx !== i))} aria-label="Remove chip">
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Title</Label>
              <Input value={chip.title} maxLength={24} onChange={(e) => patch(i, { title: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Offer line</Label>
              <Input value={chip.subtitle ?? ""} maxLength={28} placeholder="Up to 50% off" onChange={(e) => patch(i, { subtitle: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ThemeColorPicker label="Chip colour" value={chip.bgColor} onChange={(hex) => patch(i, { bgColor: hex })} />
            <ThemeColorPicker label="Text colour" value={chip.textColor} onChange={(hex) => patch(i, { textColor: hex })} />
          </div>
          <ThemeImageUploader
            label="Artwork (optional)"
            hint={`Upload ${SEARCH_BOX_IMAGE_SPEC.promo.label} to replace the drawn chip with your own image.`}
            value={chip.imageUrl ?? null}
            onChange={(imageUrl) => patch(i, { imageUrl })}
          />
          <div className="space-y-1">
            <Label className="text-xs">Opens</Label>
            <LinkPicker value={chip.link} onChange={(link) => patch(i, { link })} />
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <Switch checked={!!chip.nearbyExchangeOnly} onCheckedChange={(v) => patch(i, { nearbyExchangeOnly: v })} />
            <span>
              Exchange offer — show only to customers within 5 km of a vendor who offers exchange. Everyone else will not see this chip.
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <Switch checked={chip.active !== false} onCheckedChange={(v) => patch(i, { active: v })} />
            Visible
          </label>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={chips.length >= MAX_CHIPS}
        onClick={() => onChange([...chips, newChip()])}
      >
        <Plus className="mr-1 h-4 w-4" /> Add offer chip
      </Button>
    </div>
  )
}
