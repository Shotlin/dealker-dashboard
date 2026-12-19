import { cn } from "@/lib/utils"

/**
 * Delhivery brand mark. Shows the saved logo (Shipping settings → Delhivery → Logo URL) when there is one, otherwise a
 * red wordmark badge in Delhivery's brand colour. No logo is bundled: the owner supplies the official file.
 */
export function DelhiveryBadge({ logoUrl, className, size = "md" }: { logoUrl?: string | null; className?: string; size?: "sm" | "md" }) {
  if (logoUrl) {
    // the official logo is usually white: it always sits on Delhivery red
    return (
      <span className={cn("inline-flex items-center rounded-md bg-[#E31E24]", size === "sm" ? "px-1.5 py-0.5" : "px-2.5 py-1.5", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="Delhivery" className={cn(size === "sm" ? "h-4" : "h-5", "w-auto object-contain")} />
      </span>
    )
  }
  return (
    <span className={cn("inline-flex items-center rounded-md bg-[#E31E24] font-extrabold uppercase tracking-wide text-white", size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs", className)} aria-label="Delhivery">
      Delhivery
    </span>
  )
}
