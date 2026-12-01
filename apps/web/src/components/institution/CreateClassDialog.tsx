"use client"

import { useEffect, useState } from "react"
import { useFormStatus } from "react-dom"
import { Plus } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DatePicker } from "@/components/ui/form-controls"

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button className="institution-button-primary" disabled={pending}>
      {pending ? "Creating…" : "Create class"}
    </button>
  )
}

export function CreateClassDialog({ action, openInitially = false }: { action: (formData: FormData) => Promise<void>; openInitially?: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => { if (openInitially) setOpen(true) }, [openInitially])
  const label = "mb-1.5 block text-xs font-medium text-[#65635d]"

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="institution-button-primary">
        <Plus className="h-4 w-4" /> New class
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md overflow-visible rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-6">
          <DialogTitle className="text-lg font-semibold text-[#0E0F12]">New class</DialogTitle>
          <DialogDescription className="-mt-2 text-sm text-[#6B6A65]">
            One class per cohort or module. You&apos;ll add educators and students next.
          </DialogDescription>
          <form action={action} className="space-y-4">
            <label className="block">
              <span className={label}>Class name</span>
              <input name="name" required autoFocus className="institution-input" placeholder="Clinical ECG, Year 3" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={label}>Code (optional)</span>
                <input name="code" className="institution-input" placeholder="MED-301" />
              </label>
              <label className="block">
                <span className={label}>Term (optional)</span>
                <input name="term" className="institution-input" placeholder="Spring 2027" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className={label}>Starts (optional)</span>
                <DatePicker name="start_date" placeholder="Pick a date" ariaLabel="Starts" />
              </div>
              <div>
                <span className={label}>Ends (optional)</span>
                <DatePicker name="end_date" placeholder="Pick a date" ariaLabel="Ends" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="institution-button-secondary">Cancel</button>
              <SubmitButton />
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
