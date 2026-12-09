import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"

import { getStarterAnalytics, listStarterAssignments, requireStarterPortalContext } from "@/server/institution"
import { DeleteClass } from "@/components/institution/classwork/DeleteClass"
import { supabaseAdmin } from "@/server/supabaseAdmin"

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(value))
}

// A class's home: how it's doing, what's assigned, and who needs attention.
export default async function ClassOverviewPage({ params }: { params: { courseId: string } }) {
  const { context } = await requireStarterPortalContext(`/institution/courses/${params.courseId}`)
  const [analytics, allAssignments] = await Promise.all([
    getStarterAnalytics(context, params.courseId),
    listStarterAssignments(context),
  ])
  const course = analytics.courses[0]
  if (!course) notFound()

  // Administrators can delete a class, except the institution's default one.
  const { data: courseRow } = await supabaseAdmin.from("courses").select("code").eq("id", course.id).maybeSingle()
  const canDelete = context.membership.role === "INSTITUTION_ADMIN" && courseRow?.code !== "DEFAULT"

  const assignments = allAssignments.filter((assignment) => assignment.courseId === course.id && assignment.status !== "ARCHIVED")
  const scored = analytics.students.filter((student) => student.averageScore !== null)
  const classAverage = scored.length ? Math.round(scored.reduce((sum, s) => sum + (s.averageScore || 0), 0) / scored.length) : null
  const assignedTotal = assignments.reduce((sum, a) => sum + a.assignedCount, 0)
  const completedTotal = assignments.reduce((sum, a) => sum + a.completedCount, 0)
  const completion = assignedTotal ? Math.round((completedTotal / assignedTotal) * 100) : null
  const needsSupport = analytics.students
    .filter((student) => (student.averageScore !== null && student.averageScore < 60) || (student.assignmentsAssigned > 0 && student.attempts === 0))
    .slice(0, 6)

  const stats = [
    { label: "Students", value: course.studentCount },
    { label: "Educators", value: course.educatorCount },
    { label: "Average score", value: classAverage === null ? "None yet" : `${classAverage}%` },
    { label: "Assignments completed", value: completion === null ? "None yet" : `${completion}%` },
  ]

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="institution-stat-card">
            <p className="text-[13px] text-[#77746d]">{stat.label}</p>
            <p className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#0e0f12]">{stat.value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,.7fr)]">
        <div className="institution-panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-[#e8e6df] px-5 py-4">
            <h2 className="text-base font-semibold text-[#0e0f12]">Assignments</h2>
            <Link href={`/institution/library?courseId=${course.id}`} className="institution-button-secondary h-9 px-3 text-xs">Assign a unit</Link>
          </div>
          {assignments.length ? (
            <ul className="divide-y divide-[#efede7]">
              {assignments.map((assignment) => {
                const pct = assignment.assignedCount ? Math.round((assignment.completedCount / assignment.assignedCount) * 100) : 0
                return (
                  <li key={assignment.id} className="px-5 py-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="truncate text-sm font-semibold text-[#252521]">{assignment.title}</p>
                      <p className="shrink-0 text-xs text-[#8a8881]">{assignment.dueAt ? `Due ${formatDate(assignment.dueAt)}` : "No deadline"}</p>
                    </div>
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F2F5]">
                        <div className="h-full rounded-full bg-[#0066FF]" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="w-28 shrink-0 text-right text-xs tabular-nums text-[#65635d]">{assignment.completedCount} of {assignment.assignedCount} done</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-semibold text-[#4f4d47]">Nothing assigned to this class yet</p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#8a8881]">Pick a unit from the library, or apply a whole semester plan in one go.</p>
              <Link href={`/institution/library?courseId=${course.id}`} className="institution-button-primary mt-4 h-9 px-3 text-xs">Open the library</Link>
            </div>
          )}
        </div>

        <div className="institution-panel overflow-hidden">
          <div className="border-b border-[#e8e6df] px-5 py-4">
            <h2 className="text-base font-semibold text-[#0e0f12]">Needs attention</h2>
            <p className="mt-0.5 text-xs text-[#8a8881]">Averaging under 60%, or not started an assignment.</p>
          </div>
          {needsSupport.length ? (
            <ul className="divide-y divide-[#efede7]">
              {needsSupport.map((student) => (
                <li key={student.studentId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#252521]">{student.name}</p>
                    <p className="truncate text-xs text-[#8a8881]">{student.attempts === 0 ? "Hasn't started" : `${student.attempts} attempts`}</p>
                  </div>
                  <p className={`shrink-0 text-sm font-semibold tabular-nums ${student.averageScore !== null && student.averageScore < 60 ? "text-[#B42318]" : "text-[#65635d]"}`}>
                    {student.averageScore === null ? "None" : `${Math.round(student.averageScore)}%`}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-[#8a8881]">{course.studentCount ? "Everyone is on track." : "No students in this class yet."}</p>
          )}
          <div className="border-t border-[#e8e6df] px-5 py-3">
            <Link href={`/institution/courses/${course.id}/students`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066ff]">All students <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
      </section>

      {canDelete ? <DeleteClass courseId={course.id} courseName={course.name} studentCount={course.studentCount} attemptCount={analytics.attempts.length} /> : null}
    </div>
  )
}
