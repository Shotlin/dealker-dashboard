/** Packing photos / videos sellers upload for product orders. */

import api from "@/lib/api"

export interface PackingFile {
  id: string
  kind: "PHOTO" | "VIDEO"
  size: number
  createdAt: string
  /** Signed link, relative to the API base. */
  path: string
}

export const packingProofsApi = {
  forOrder: (kind: "seller" | "b2b", orderId: string) =>
    api.get<{ data: { files: PackingFile[] } }>(`/packing-proofs/${kind}/${orderId}`).then((r) => r.data.data.files),
  settings: () => api.get<{ data: { required: boolean } }>("/packing-proofs/settings").then((r) => r.data.data),
  save: (required: boolean) => api.put<{ data: { required: boolean } }>("/packing-proofs/settings", { required }).then((r) => r.data.data),
  url: (path: string) => `${process.env.NEXT_PUBLIC_API_URL ?? ""}${path}`,
}
