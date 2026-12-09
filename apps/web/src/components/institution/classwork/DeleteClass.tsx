"use client"

// Delete a class, at the bottom of its Overview tab. Deleting removes its assignments and every attempt
// recorded in it, so the administrator confirms by typing the class name.

import { useState } from "react"
import { useFormState, useFormStatus } from "react-dom"

import { deleteClassAction, type FormResult } from "@/server/actions/classWork"

function Submit({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="h-10 rounded-[9px] border-[1.5px] border-[#9F1D14] bg-[#B42318] px-4 text-sm font-semibold text-white shadow-[0_3px_0_#9F1D14] transition hover:brightness-110 active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Deleting…" : "Delete class"}
    </button>
  )
}

export function DeleteClass({ courseId, courseName, studentCount, attemptCount }: { courseId: string; courseName: string; studentCount: number; attemptCount: number }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState("")
  const [state, action] = useFormState<FormResult, FormData>(deleteClassAction, null)

  return (
    <section className="mt-10 rounded-[16px] border-[1.5px] border-[#F3D3D0] p-5" aria-labelledby="delete-class-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="delete-class-heading" className="text-base font-semibold text-[#0E0F12]">Delete this class</h2>
          <p className="mt-0.5 text-sm text-[#77746d]">Removes its assignments and every attempt recorded in it. Students and educators keep their accounts.</p>
        </div>
        {!open ? (
          <button type="button" onClick={() => setOpen(true)} className="h-10 shrink-0 rounded-[9px] border-[1.5px] border-[#F3D3D0] bg-white px-4 text-sm font-semibold text-[#B42318] shadow-[0_3px_0_#F3D3D0] transition hover:bg-[#FDF3F2] active:translate-y-[3px] active:shadow-none">
            Delete class
          </button>
        ) : null}
      </div>

      {open ? (
        <form action={action} className="mt-5 border-t border-[#F3D3D0] pt-5">
          <input type="hidden" name="course_id" value={courseId} />
          <p className="text-sm leading-6 text-[#4A4A48]">
            This can&apos;t be undone. {studentCount} {studentCount === 1 ? "student" : "students"} will be removed from the class and {attemptCount} recorded {attemptCount === 1 ? "attempt" : "attempts"} will be deleted. Type <span className="font-semibold text-[#0E0F12]">{courseName}</span> to confirm.
          </p>
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            aria-label="Type the class name to confirm"
            autoComplete="off"
            className="mt-3 h-11 w-full max-w-md rounded-[9px] border-[1.5px] border-[#E8E6DF] bg-white px-3.5 text-sm text-[#0E0F12] outline-none focus:border-[#B42318]"
          />
          {state && !state.ok ? <p className="mt-2 text-sm text-[#B42318]">{state.message}</p> : null}
          <div className="mt-4 flex gap-2">
            <Submit disabled={typed.trim() !== courseName.trim()} />
            <button type="button" onClick={() => { setOpen(false); setTyped("") }} className="h-10 rounded-[9px] px-4 text-sm font-semibold text-[#4A4A48] hover:bg-[#F4F6FA]">Keep class</button>
          </div>
        </form>
      ) : null}
    </section>
  )
}
