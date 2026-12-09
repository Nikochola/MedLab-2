"use client"

import { useEffect, useRef, useState } from "react"
import { useFormStatus } from "react-dom"
import { Plus } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { FormSelect } from "@/components/ui/form-controls"

// Closes the window once the send finishes, so the result message behind it shows.
function Submit({ onDone }: { onDone: () => void }) {
  const { pending } = useFormStatus()
  const wasPending = useRef(false)
  useEffect(() => {
    if (wasPending.current && !pending) onDone()
    wasPending.current = pending
  }, [pending, onDone])
  return <button className="institution-button-primary" disabled={pending}>{pending ? "Sending…" : "Send invitation"}</button>
}

export function InviteEducatorDialog({ action, courses, label = "Invite educator", variant = "primary" }: {
  action: (formData: FormData) => Promise<void>
  courses: Array<{ id: string; name: string }>
  label?: string
  variant?: "primary" | "secondary"
}) {
  const [open, setOpen] = useState(false)
  const field = "mb-1.5 block text-xs font-medium text-[#65635d]"
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={variant === "primary" ? "institution-button-primary" : "institution-button-secondary"}>
        <Plus className="h-4 w-4" /> {label}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md overflow-visible rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-6">
          <DialogTitle className="text-lg font-semibold text-[#0E0F12]">Invite an educator</DialogTitle>
          <DialogDescription className="-mt-2 text-sm text-[#6B6A65]">
            They get an email with a link to join, valid for seven days, and land straight in the class you choose.
          </DialogDescription>
          <form action={action} className="space-y-4">
            <label className="block">
              <span className={field}>Full name</span>
              <input name="name" required autoFocus className="institution-input" placeholder="Dr Avery Smith" />
            </label>
            <label className="block">
              <span className={field}>Work email</span>
              <input name="email" type="email" required autoComplete="off" className="institution-input" placeholder="avery@university.edu" />
            </label>
            <div>
              <span className={field}>Class</span>
              <FormSelect name="course_id" required ariaLabel="Class" placeholder="Choose a class" options={courses.map((course) => ({ value: course.id, label: course.name }))} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="institution-button-secondary">Cancel</button>
              <Submit onDone={() => setOpen(false)} />
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
