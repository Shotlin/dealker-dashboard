"use client"

import { useQuery } from "@tanstack/react-query"
import { useListing } from "@/hooks/useListings"
import { listingsApi } from "@/services/listings.service"

/** Phones often record HEVC, which many browsers cannot play: ask Cloudinary for an H.264 copy first. */
export function playableSources(url: string): string[] {
  const marker = "/video/upload/"
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return [url]
  return [url.replace(marker, `${marker}vc_h264/`), url]
}

export function VideoPlayer({ url, label }: { url: string; label: string }) {
  return (
    <figure className="space-y-1">
      <video controls preload="metadata" playsInline className="aspect-video w-full rounded-xl border bg-black" aria-label={label}>
        {playableSources(url).map((src) => <source key={src} src={src} />)}
      </video>
      <figcaption className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <a href={url} target="_blank" rel="noreferrer" className="underline">Open original</a>
      </figcaption>
    </figure>
  )
}

/** The videos a seller attached to a listing: the product video plus any per-device videos. */
export function ListingVideos({ listingId }: { listingId: string }) {
  const { data: listing } = useListing(listingId)
  const { data: units } = useQuery({
    queryKey: ["listings", "units", listingId],
    queryFn: () => listingsApi.units(listingId),
  })
  const videos = [
    ...(listing?.video_url ? [{ url: listing.video_url, label: "Product video" }] : []),
    ...(units ?? []).filter((u) => u.qc_video_url).map((u) => ({ url: u.qc_video_url as string, label: `Device ${u.unit_no} video` })),
  ]
  if (!videos.length) return null
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Seller video</h3>
      {videos.map((v) => <VideoPlayer key={v.url + v.label} url={v.url} label={v.label} />)}
    </section>
  )
}
