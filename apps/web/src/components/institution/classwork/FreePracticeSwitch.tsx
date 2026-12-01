"use client"

import { useRef, useState } from "react"

import { setFreePracticeAction } from "@/server/actions/classWork"

// Administrators decide whether students may practise units outside the class's curriculum.
export function FreePracticeSwitch({ courseId, enabled }: { courseId: string; enabled: boolean }) {
  const [on, setOn] = useState(enabled)
  const form = useRef<HTMLFormElement | null>(null)
  return (
    <form ref={form} action={setFreePracticeAction} className="flex items-start justify-between gap-6 rounded-[14px] border-[1.5px] border-[#E8E6DF] p-5">
      <input type="hidden" name="course_id" value={courseId} />
      {on ? <input type="hidden" name="value" value="on" /> : null}
      <div>
        <p className="text-sm font-semibold text-[#0E0F12]">Free practice</p>
        <p className="mt-1 max-w-xl text-sm leading-6 text-[#6B6A65]">
          {on
            ? "Students can practise any unit in MedLab, as well as what's assigned to them."
            : "Students can practise only this class's curriculum and what's assigned to them."}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Free practice"
        onClick={() => { setOn(!on); requestAnimationFrame(() => form.current?.requestSubmit()) }}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-[#0066FF]" : "bg-[#D3D8E2]"}`}
      >
        <span className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${on ? "translate-x-[22px]" : "translate-x-0.5"}`} />
      </button>
    </form>
  )
}
