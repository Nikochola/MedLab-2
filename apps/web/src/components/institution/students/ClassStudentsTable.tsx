"use client"

// The student list for one class: search, sort, the educator who follows each student, and remove.

import Link from "next/link"
import { useMemo, useState } from "react"
import { CaretDown, CaretUp, MagnifyingGlass, X } from "@phosphor-icons/react"

import { FormSelect } from "@/components/ui/form-controls"
import { removeClassStudentAction, setClassStudentEducatorAction } from "@/server/actions/classStudents"

export type ClassStudentRow = {
  userId: string
  name: string | null
  email: string
  averageScore: number | null
  attempts: number
  completion: number | null
  lastActive: string | null
  educatorUserId: string | null
  educatorName: string | null
}

type SortKey = "name" | "score" | "attempts" | "lastActive"

function relative(value: string | null) {
  if (!value) return "Not started"
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 14) return `${days} days ago`
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

function scoreTone(score: number | null) {
  if (score === null) return "text-[#9B9A94]"
  if (score < 60) return "text-[#B42318]"
  if (score < 75) return "text-[#B45309]"
  return "text-[#15803D]"
}

export function ClassStudentsTable({ courseId, rows, educators, canManage }: {
  courseId: string
  rows: ClassStudentRow[]
  educators: Array<{ userId: string; name: string }>
  canManage: boolean
}) {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "name", dir: 1 })
  const [confirming, setConfirming] = useState<string | null>(null)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = rows.filter((row) => !q || `${row.name || ""} ${row.email}`.toLowerCase().includes(q))
    const value = (row: ClassStudentRow) =>
      sort.key === "name" ? (row.name || row.email).toLowerCase()
        : sort.key === "score" ? row.averageScore ?? -1
          : sort.key === "attempts" ? row.attempts
            : row.lastActive ? new Date(row.lastActive).getTime() : 0
    return [...list].sort((a, b) => (value(a) > value(b) ? 1 : value(a) < value(b) ? -1 : 0) * sort.dir)
  }, [rows, query, sort])

  const header = (key: SortKey, label: string, align = "") => {
    const active = sort.key === key
    return (
      <button
        type="button"
        onClick={() => setSort({ key, dir: active ? (sort.dir === 1 ? -1 : 1) : key === "name" ? 1 : -1 })}
        className={`inline-flex items-center gap-1 hover:text-[#0E0F12] ${active ? "text-[#0E0F12]" : ""} ${align}`}
      >
        {label}
        {active ? (sort.dir === 1 ? <CaretUp size={11} weight="bold" /> : <CaretDown size={11} weight="bold" />) : null}
      </button>
    )
  }

  const grid = "md:grid-cols-[minmax(0,1.6fr)_90px_80px_110px_minmax(0,1.2fr)_auto]"

  return (
    <div>
      <div className="relative mb-3 max-w-sm">
        <MagnifyingGlass size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9A94]" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students" aria-label="Search students" className="institution-input pl-10" />
      </div>
      <div className="overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
        <div className={`hidden gap-4 border-b border-[#EFEDE7] bg-[#FAFAF9] px-5 py-2.5 text-xs font-medium text-[#8a8881] md:grid ${grid}`}>
          {header("name", "Student")}
          {header("score", "Average", "justify-end")}
          {header("attempts", "Cases", "justify-end")}
          {header("lastActive", "Last active")}
          <span>Educator who follows them</span>
          <span />
        </div>
        <ul className="divide-y divide-[#EFEDE7]">
          {visible.map((row) => (
            <li key={row.userId} className={`grid gap-2 px-5 py-3 md:items-center md:gap-4 ${grid}`}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F6FA] text-sm font-semibold text-[#4A4A48]">{(row.name || row.email).slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0">
                  <Link href={`/institution/courses/${courseId}/students/${row.userId}`} className="block truncate text-sm font-semibold text-[#252521] hover:text-[#0066FF]">{row.name || row.email}</Link>
                  <p className="truncate text-xs text-[#8a8881]">{row.email}</p>
                </div>
              </div>
              <p className={`text-sm font-semibold tabular-nums md:text-right ${scoreTone(row.averageScore)}`}>
                <span className="mr-1 font-normal text-[#8a8881] md:hidden">Average</span>
                {row.averageScore === null ? "None" : `${Math.round(row.averageScore)}%`}
              </p>
              <p className="text-sm tabular-nums text-[#4A4A48] md:text-right"><span className="mr-1 text-[#8a8881] md:hidden">Cases</span>{row.attempts}</p>
              <p className={`text-sm ${row.lastActive ? "text-[#4A4A48]" : "text-[#B45309]"}`}>{relative(row.lastActive)}</p>
              <div>
                {canManage && educators.length ? (
                  <form action={setClassStudentEducatorAction}>
                    <input type="hidden" name="course_id" value={courseId} />
                    <input type="hidden" name="student_user_id" value={row.userId} />
                    <FormSelect name="educator_user_id" submitOnChange ariaLabel={`Educator for ${row.name || row.email}`} defaultValue={row.educatorUserId || ""} options={[{ value: "", label: "No one yet" }, ...educators.map((educator) => ({ value: educator.userId, label: educator.name }))]} />
                  </form>
                ) : <span className="text-sm text-[#8a8881]">{row.educatorName || (educators.length ? "No one yet" : "No educator in this class")}</span>}
              </div>
              <div className="flex justify-end">
                {canManage ? (
                  confirming === row.userId ? (
                    <form action={removeClassStudentAction} className="flex items-center gap-1">
                      <input type="hidden" name="course_id" value={courseId} />
                      <input type="hidden" name="user_id" value={row.userId} />
                      <button className="whitespace-nowrap rounded-[8px] bg-[#B42318] px-2.5 py-1.5 text-xs font-semibold text-white">Remove</button>
                      <button type="button" onClick={() => setConfirming(null)} aria-label="Keep student" className="rounded-[8px] p-1.5 text-[#9B9A94] hover:text-[#0E0F12]"><X size={13} weight="bold" /></button>
                    </form>
                  ) : (
                    <button type="button" onClick={() => setConfirming(row.userId)} aria-label={`Remove ${row.name || row.email} from this class`} title="Remove from class" className="rounded-[8px] p-2 text-[#C3C1BA] hover:bg-[#FDF0F0] hover:text-[#B42318]">
                      <X size={14} weight="bold" />
                    </button>
                  )
                ) : null}
              </div>
            </li>
          ))}
          {!visible.length ? <li className="px-5 py-10 text-center text-sm text-[#8a8881]">No student matches “{query}”.</li> : null}
        </ul>
      </div>
      <p className="mt-2 text-xs text-[#8a8881]">Removing a student takes away their access to this class. Their past attempts stay in your reports.</p>
    </div>
  )
}
