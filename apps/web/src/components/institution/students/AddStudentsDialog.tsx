"use client"

// Add students to one class. One box: drop the student sheet, or paste emails.
// The result (invited, already there, problems) shows in the same window.

import { useEffect, useRef, useState } from "react"
import { useFormState, useFormStatus } from "react-dom"
import { CheckCircle, DownloadSimple, FileCsv, Plus, WarningCircle, X } from "@phosphor-icons/react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { addStudentsAction, type AddStudentsResult } from "@/server/actions/classStudents"

function Submit({ ready }: { ready: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button className="institution-button-primary" disabled={!ready || pending}>
      {pending ? "Sending invitations…" : "Invite students"}
    </button>
  )
}

export function AddStudentsDialog({ courseId, courseName, label = "Add students" }: { courseId: string; courseName: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  return (
    <>
      <button type="button" onClick={() => { setFormKey((k) => k + 1); setOpen(true) }} className="institution-button-primary">
        <Plus size={16} weight="bold" /> {label}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-6">
          <AddStudentsForm key={formKey} courseId={courseId} courseName={courseName} onDone={() => setOpen(false)} onAgain={() => setFormKey((k) => k + 1)} />
        </DialogContent>
      </Dialog>
    </>
  )
}

function AddStudentsForm({ courseId, courseName, onDone, onAgain }: { courseId: string; courseName: string; onDone: () => void; onAgain: () => void }) {
  const [result, formAction] = useFormState<AddStudentsResult, FormData>(addStudentsAction, null)
  const [file, setFile] = useState<File | null>(null)
  const [emails, setEmails] = useState("")
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement | null>(null)

  // Keep the hidden file input in sync with a dropped file, so the form submits it.
  useEffect(() => {
    if (!input.current) return
    const transfer = new DataTransfer()
    if (file) transfer.items.add(file)
    input.current.files = transfer.files
  }, [file])

  const emailCount = emails.split(/[\n;,]+/).map((s) => s.trim()).filter((s) => s.includes("@")).length

  if (result && (result.ok || result.problems.length)) {
    return (
      <div>
        <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-[#0E0F12]">
          {result.invited ? <CheckCircle size={22} weight="fill" className="text-[#16A34A]" /> : <WarningCircle size={22} weight="fill" className="text-[#B45309]" />}
          {result.invited ? `${result.invited} ${result.invited === 1 ? "student" : "students"} invited` : "No new students invited"}
        </DialogTitle>
        <DialogDescription className="mt-2 text-sm leading-6 text-[#6B6A65]">
          {result.invited ? `They'll get an email to set up their account and join ${courseName}. ` : ""}
          {result.skipped ? `${result.skipped} ${result.skipped === 1 ? "was" : "were"} already in the class or already invited, so ${result.skipped === 1 ? "was" : "were"} skipped.` : ""}
        </DialogDescription>
        {result.problems.length ? (
          <div className="mt-4 rounded-[12px] bg-[#FFF8EB] p-4">
            <p className="text-sm font-semibold text-[#8A4B00]">{result.problems.length} {result.problems.length === 1 ? "row needs" : "rows need"} fixing</p>
            <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[13px] text-[#6B4A10]">
              {result.problems.map((problem, index) => <li key={`${problem.email}-${index}`}><span className="font-medium">{problem.email || "(no email)"}</span>: {problem.reason}</li>)}
            </ul>
          </div>
        ) : null}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onAgain} className="institution-button-secondary">Add more</button>
          <button type="button" onClick={onDone} className="institution-button-primary">Done</button>
        </div>
      </div>
    )
  }

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <DialogTitle className="text-lg font-semibold text-[#0E0F12]">Add students to {courseName}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-[#6B6A65]">Each student gets an email to set up their account and join this class.</DialogDescription>
      </div>
      <input type="hidden" name="course_id" value={courseId} />
      <input ref={input} type="file" name="sheet" accept=".csv,text/csv" className="sr-only" tabIndex={-1} onChange={(event) => setFile(event.target.files?.[0] || null)} />

      {file ? (
        <div className="flex items-center gap-3 rounded-[12px] border-[1.5px] border-[#C7D9FF] bg-[#F5F8FF] p-4">
          <FileCsv size={28} className="shrink-0 text-[#0066FF]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#0E0F12]">{file.name}</p>
            <p className="text-xs text-[#6B6A65]">{(file.size / 1024).toFixed(file.size < 10240 ? 1 : 0)} KB, ready to import</p>
          </div>
          <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="rounded-full p-1.5 text-[#9B9A94] hover:bg-white hover:text-[#0E0F12]"><X size={14} weight="bold" /></button>
        </div>
      ) : (
        <div
          onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            const dropped = event.dataTransfer.files?.[0]
            if (dropped) { setFile(dropped); setEmails("") }
          }}
          className={`rounded-[12px] border-[1.5px] border-dashed transition-colors ${dragging ? "border-[#0066FF] bg-[#F5F8FF]" : "border-[#D3D8E2] bg-white"}`}
        >
          <textarea
            name="emails"
            value={emails}
            onChange={(event) => setEmails(event.target.value)}
            rows={5}
            placeholder={"Paste emails, one per line\nnino.beridze@university.edu\nLuka Kapanadze <luka@university.edu>"}
            className="block w-full resize-none rounded-t-[12px] bg-transparent px-4 py-3 text-sm text-[#0E0F12] outline-none placeholder:text-[#9B9A94]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#E3E6EC] px-4 py-2.5 text-[13px] text-[#6B6A65]">
            <span>
              or drop the student sheet here, or{" "}
              <button type="button" onClick={() => input.current?.click()} className="font-semibold text-[#0066FF] hover:underline">choose a file</button>
            </span>
            <a href={`/api/institution/courses/${courseId}/template?role=student`} className="inline-flex items-center gap-1 font-medium text-[#6B6A65] hover:text-[#0E0F12]">
              <DownloadSimple size={14} /> Get the sheet
            </a>
          </div>
        </div>
      )}

      {result?.message ? <p className="flex items-center gap-2 text-sm text-[#B42318]"><WarningCircle size={16} weight="fill" /> {result.message}</p> : null}

      <div className="flex items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[#8a8881]">{file ? "Students already in the class are skipped." : emailCount ? `${emailCount} ${emailCount === 1 ? "email" : "emails"}` : ""}</p>
        <div className="flex gap-2">
          <button type="button" onClick={onDone} className="institution-button-secondary">Cancel</button>
          <Submit ready={Boolean(file) || emailCount > 0} />
        </div>
      </div>
    </form>
  )
}
