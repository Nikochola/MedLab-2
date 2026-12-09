"use client"

// The classes a member of staff teaches, on the Educators page: quiet chips with a remove button that
// shows on hover, and a small "Add class" pill that opens a menu of the classes they don't teach yet.

import { useEffect, useRef, useState } from "react"
import { Plus, X } from "@phosphor-icons/react"

type ClassRef = { id: string; name: string }

export function EducatorClasses({
  userId,
  personName,
  classes,
  available,
  action,
}: {
  userId: string
  personName: string
  classes: ClassRef[]
  available: ClassRef[]
  action: (formData: FormData) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => { if (menu.current && !menu.current.contains(event.target as Node)) setOpen(false) }
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false) }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey) }
  }, [open])

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {classes.map((course) => (
        <span key={course.id} className="group inline-flex h-7 items-center rounded-full border border-[#E8E6DF] bg-white pl-3 pr-1 text-[13px] text-[#353431]">
          <a href={`/institution/courses/${course.id}`} className="max-w-[180px] truncate hover:text-[#0066FF]">{course.name}</a>
          <form action={action} className="flex">
            <input type="hidden" name="user_id" value={userId} />
            <input type="hidden" name="course_id" value={course.id} />
            <input type="hidden" name="teaches" value="0" />
            <button
              aria-label={`Remove ${personName} from ${course.name}`}
              title="Remove from class"
              className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[#B5B3AC] opacity-60 transition group-hover:opacity-100 hover:bg-[#FDF0F0] hover:text-[#B42318] focus-visible:opacity-100"
            >
              <X size={10} weight="bold" />
            </button>
          </form>
        </span>
      ))}

      {available.length ? (
        <div ref={menu} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={`Add ${personName} to a class`}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-[#C9CCD2] px-2.5 text-[13px] text-[#6B6A65] transition hover:border-[#0066FF] hover:bg-[#F5F8FF] hover:text-[#0066FF]"
          >
            <Plus size={11} weight="bold" />
            {classes.length ? "Add" : "Add to a class"}
          </button>
          {open ? (
            <div role="menu" className="absolute left-0 top-full z-20 mt-1.5 w-64 overflow-hidden rounded-[12px] border border-[#E6E8EC] bg-white p-1 shadow-[0_16px_32px_-16px_rgba(20,40,90,0.25)]">
              {available.map((course) => (
                <form key={course.id} action={action}>
                  <input type="hidden" name="user_id" value={userId} />
                  <input type="hidden" name="course_id" value={course.id} />
                  <input type="hidden" name="teaches" value="1" />
                  <button role="menuitem" className="block w-full truncate rounded-[8px] px-3 py-2 text-left text-[13px] text-[#252521] hover:bg-[#F4F6FA]">
                    {course.name}
                  </button>
                </form>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {!classes.length && !available.length ? <span className="text-[13px] text-[#9B9A94]">No classes yet</span> : null}
    </div>
  )
}
