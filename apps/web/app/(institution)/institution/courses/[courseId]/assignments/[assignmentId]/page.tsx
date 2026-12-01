import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { DatePicker } from "@/components/ui/form-controls"
import { CATALOG_BY_ID } from "@/lib/tracks/trackData"
import { archiveAssignmentAction, updateDeadlineAction } from "@/server/actions/classWork"
import { requireStarterPortalContext } from "@/server/institution"
import { getAssignmentDetail, isClassEducator, type AssignmentStudentStatus } from "@/server/institution/classWork"

const STATUS: Record<AssignmentStudentStatus, { label: string; tone: string }> = {
  late: { label: "Late", tone: "bg-[#FDF0F0] text-[#B42318]" },
  "not-started": { label: "Not started", tone: "bg-[#FFF8EB] text-[#8A4B00]" },
  started: { label: "Started", tone: "bg-[#EEF3FF] text-[#0047CC]" },
  done: { label: "Done", tone: "bg-[#EDF8EF] text-[#15803D]" },
}

export default async function AssignmentPage({ params }: { params: { courseId: string; assignmentId: string } }) {
  const { context } = await requireStarterPortalContext(`/institution/courses/${params.courseId}/assignments/${params.assignmentId}`)
  const [detail, teaches] = await Promise.all([getAssignmentDetail(context, params.assignmentId), isClassEducator(context, params.courseId)])
  if (!detail || detail.courseId !== params.courseId) notFound()

  const counts = detail.students.reduce((acc, s) => ({ ...acc, [s.status]: (acc[s.status] || 0) + 1 }), {} as Record<string, number>)
  const scored = detail.students.filter((s) => s.score !== null)
  const avg = scored.length ? Math.round(scored.reduce((a, s) => a + (s.score || 0), 0) / scored.length) : null

  return (
    <div className="space-y-6">
      <Link href={`/institution/courses/${params.courseId}/assignments`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#77746d] hover:text-[#0E0F12]"><ArrowLeft className="h-4 w-4" /> Assignments</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#0E0F12]">{detail.title}</h2>
          {(() => {
            const units = detail.caseIds.map((id) => CATALOG_BY_ID.get(id)?.title || "Custom case").join(", ")
            return units !== detail.title ? <p className="mt-1 text-sm text-[#6B6A65]">{units}</p> : null
          })()}
          {detail.instructions ? <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-6 text-[#4A4A48]">{detail.instructions}</p> : null}
        </div>
        {teaches ? (
          <div className="flex items-end gap-2">
            <form action={updateDeadlineAction} className="w-[240px]">
              <input type="hidden" name="course_id" value={params.courseId} />
              <input type="hidden" name="assignment_id" value={detail.id} />
              <span className="mb-1.5 block text-xs font-medium text-[#65635d]">Deadline</span>
              <DatePicker name="due_at" withTime submitOnChange defaultValue={detail.dueAt ? new Date(detail.dueAt).toISOString().slice(0, 16) : ""} placeholder="No deadline" ariaLabel="Deadline" />
            </form>
            <form action={archiveAssignmentAction}>
              <input type="hidden" name="course_id" value={params.courseId} />
              <input type="hidden" name="assignment_id" value={detail.id} />
              <button className="h-11 rounded-[9px] px-3 text-sm font-medium text-[#8a8881] hover:bg-[#FDF0F0] hover:text-[#B42318]">Archive</button>
            </form>
          </div>
        ) : <p className="text-sm text-[#6B6A65]">{detail.dueAt ? `Due ${new Date(detail.dueAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "No deadline"}</p>}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Done", value: counts.done || 0 },
          { label: "Started", value: counts.started || 0 },
          { label: "Not started", value: counts["not-started"] || 0 },
          { label: "Late", value: counts.late || 0 },
          { label: "Average score", value: avg === null ? "None yet" : `${avg}%` },
        ].map((stat) => (
          <article key={stat.label} className="institution-stat-card">
            <p className="text-[13px] text-[#77746d]">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#0e0f12]">{stat.value}</p>
          </article>
        ))}
      </section>

      <ul className="divide-y divide-[#EFEDE7] overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
        {detail.students.map((student) => (
          <li key={student.userId} className="grid gap-2 px-5 py-3 md:grid-cols-[minmax(0,1.6fr)_120px_90px_120px] md:items-center md:gap-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#252521]">{student.name}</p>
              <p className="truncate text-xs text-[#8a8881]">{student.email}</p>
            </div>
            <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[student.status].tone}`}>{STATUS[student.status].label}</span>
            <p className="text-sm tabular-nums text-[#4A4A48] md:text-right">{student.score === null ? <span className="text-[#9B9A94]">No score</span> : `${student.score}%`}</p>
            <p className="text-sm text-[#8a8881] md:text-right">{student.completedAt ? new Date(student.completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : `${student.attempts} ${student.attempts === 1 ? "attempt" : "attempts"}`}</p>
          </li>
        ))}
        {!detail.students.length ? <li className="px-5 py-10 text-center text-sm text-[#8a8881]">No students were in the class when this was assigned.</li> : null}
      </ul>
    </div>
  )
}
