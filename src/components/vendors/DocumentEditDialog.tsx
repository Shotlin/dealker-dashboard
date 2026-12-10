"use client"

/** "Edit" on a vendor document: correct its number and/or upload the right file on the vendor's behalf. */

import { useEffect, useRef, useState } from "react"
import { Loader2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useKycActions } from "@/hooks/useKyc"
import type { KycDocument } from "@/types/kyc.types"

const MAX = 8 * 1024 * 1024

export function DocumentEditDialog({ vendorId, doc, label, onClose }: { vendorId: string; doc: KycDocument | null; label: string; onClose: () => void }) {
  const { editDoc } = useKycActions(vendorId)
  const [number, setNumber] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { setNumber(doc?.document_number ?? ""); setFile(null) }, [doc?.id, doc?.document_number])

  const pick = (f: File | undefined) => {
    if (!f) return
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)) return toast.error("Choose a JPG, PNG, WebP or PDF file")
    if (f.size > MAX) return toast.error("The file is larger than 8 MB")
    setFile(f)
  }
  const numberChanged = (doc?.document_number ?? "") !== number.trim()
  const save = () => {
    if (!doc || (!numberChanged && !file)) return
    editDoc.mutate({ docId: doc.id, number: numberChanged ? number.trim() : undefined, file: file ?? undefined }, { onSuccess: onClose })
  }

  return (
    <Dialog open={Boolean(doc)} onOpenChange={(o) => !o && !editDoc.isPending && onClose()}>
      <DialogContent className="sm:max-w-md" data-testid="doc-edit-dialog">
        <DialogHeader>
          <DialogTitle>Edit {label}</DialogTitle>
          <DialogDescription>Fix the number, or upload the right file for the vendor. A new file goes back to “awaiting review” so you can approve it.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="doc-number">Document number</Label>
            <Input id="doc-number" value={number} maxLength={100} onChange={(e) => setNumber(e.target.value)} placeholder="Not provided" />
          </div>
          <div className="space-y-1.5">
            <Label>New file (optional)</Label>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" data-testid="doc-edit-file" onChange={(e) => pick(e.target.files?.[0])} />
            <Button type="button" variant="outline" className="w-full justify-start" onClick={() => input.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />{file ? file.name : "Choose a file to upload instead"}
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" disabled={editDoc.isPending} onClick={onClose}>Cancel</Button>
          <Button disabled={editDoc.isPending || (!numberChanged && !file)} onClick={save} data-testid="doc-edit-save">
            {editDoc.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
