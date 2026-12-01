"use client"

// "Find a student": search everyone in the institution and jump to their class.

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { MagnifyingGlass } from "@phosphor-icons/react"

export type FindableStudent = { userId: string; name: string | null; email: string; classes: Array<{ id: string; name: string }> }

export function FindStudent({ students }: { students: FindableStudent[] }) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const close = (event: PointerEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false) }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [])

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    return students.filter((student) => `${student.name || ""} ${student.email}`.toLowerCase().includes(q)).slice(0, 8)
  }, [students, query])

  return (
    <div ref={box} className="relative w-full sm:w-[320px]">
      <MagnifyingGlass size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9A94]" />
      <input
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => { if (event.key === "Escape") setOpen(false) }}
        placeholder={`Find a student (${students.length})`}
        aria-label="Find a student"
        className="institution-input pl-10"
      />
      {open && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-[14px] border-[1.5px] border-[#E8E6DF] bg-white shadow-[0_12px_32px_-12px_rgba(14,15,18,0.18)]">
          {matches.length ? (
            <ul className="max-h-80 divide-y divide-[#F1F2F5] overflow-y-auto">
              {matches.map((student) => (
                <li key={student.userId} className="px-4 py-3">
                  <p className="truncate text-sm font-semibold text-[#0E0F12]">{student.name || student.email}</p>
                  <p className="truncate text-xs text-[#8a8881]">{student.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {student.classes.length ? student.classes.map((course) => (
                      <Link key={course.id} href={`/institution/courses/${course.id}/students`} className="rounded-full bg-[#F4F6FA] px-2.5 py-1 text-xs font-medium text-[#4A4A48] hover:bg-[#EEF3FF] hover:text-[#0047CC]">{course.name}</Link>
                    )) : <span className="text-xs text-[#8a8881]">Not in a class</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="px-4 py-4 text-sm text-[#8a8881]">No student matches “{query.trim()}”.</p>}
        </div>
      ) : null}
    </div>
  )
}
