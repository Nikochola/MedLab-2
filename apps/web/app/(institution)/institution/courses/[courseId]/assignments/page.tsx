import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"

import { NewAssignmentDialog, type AssignableUnit, type ClassPlan } from "@/components/institution/classwork/NewAssignmentDialog"
import { CATALOG_BY_ID, getSemesterTemplate } from "@/lib/tracks/trackData"
import { teachClassAction } from "@/server/actions/classWork"
import { getStarterAnalytics, listInstitutionAssignableCases, listStarterAssignments, requireStarterPortalContext } from "@/server/institution"
import { getClassCurriculum, isClassEducator } from "@/server/institution/classWork"

function dueLabel(value: string | null) {
  if (!value) return "No deadline"
  const due = new Date(value)
  // Whole calendar days between today and the due date, so 17:00 on Friday is "in 4 days" on Monday.
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = due.getTime() < Date.now() ? -1 : Math.round((startOf(due) - startOf(new Date())) / 86_400_000)
  const date = due.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
  if (days < 0) return `Was due ${date}`
  if (days === 0) return "Due today"
  if (days === 1) return "Due tomorrow"
  if (days <= 7) return `Due in ${days} days`
  return `Due ${date}`
}

export default async function ClassAssignmentsPage({ params, searchParams }: { params: { courseId: string }; searchParams?: { new?: string } }) {
  const { context } = await requireStarterPortalContext(`/institution/courses/${params.courseId}/assignments`)
  const [analytics, all, teaches, curriculum, assignable] = await Promise.all([
    getStarterAnalytics(context, params.courseId),
    listStarterAssignments(context),
    isClassEducator(context, params.courseId),
    getClassCurriculum(params.courseId),
    listInstitutionAssignableCases(context),
  ])
  const course = analytics.courses[0]
  if (!course) notFound()
  const isAdmin = context.membership.role === "INSTITUTION_ADMIN"

  const assignments = all.filter((item) => item.courseId === course.id)
  const now = Date.now()
  const upcoming = assignments.filter((item) => !item.dueAt || new Date(item.dueAt).getTime() >= now).sort((a, b) => (a.dueAt ? new Date(a.dueAt).getTime() : Infinity) - (b.dueAt ? new Date(b.dueAt).getTime() : Infinity))
  const past = assignments.filter((item) => item.dueAt && new Date(item.dueAt).getTime() < now).sort((a, b) => new Date(b.dueAt as string).getTime() - new Date(a.dueAt as string).getTime())

  const scoreByAssignment = new Map<string, number[]>()
  for (const attempt of analytics.attempts) {
    if (!attempt.assignmentId || attempt.score === null) continue
    scoreByAssignment.set(attempt.assignmentId, [...(scoreByAssignment.get(attempt.assignmentId) || []), attempt.score])
  }

  const assignableIds = new Set(assignable.map((item) => item.id))
  const fromCurriculum = curriculum.unitIds.length > 0
  const fromLibrary = (searchParams?.new || "").split(",").map((id) => id.trim()).filter((id) => assignableIds.has(id))
  const baseIds = fromCurriculum ? curriculum.unitIds.filter((id) => assignableIds.has(id)) : assignable.map((item) => item.id)
  const units: AssignableUnit[] = Array.from(new Set([...baseIds, ...fromLibrary])).map((id) => {
    const unit = CATALOG_BY_ID.get(id)
    const custom = assignable.find((item) => item.id === id)
    return { id, title: unit?.title || custom?.title || id, detail: unit ? `${unit.modality === "ECG" ? "ECG" : "Chest X-ray"}, ${unit.difficulty.toLowerCase()}` : "Custom case" }
  })
  const template = curriculum.curriculum?.planId ? getSemesterTemplate(curriculum.curriculum.planId) : null
  const plan: ClassPlan | null = template ? {
    id: template.id,
    title: template.title,
    weeks: template.weeks.map((week) => ({ week: week.week, title: week.title, live: week.unitIds.some((id) => CATALOG_BY_ID.get(id)?.status === "live") })),
  } : null

  const Row = ({ item }: { item: (typeof assignments)[number] }) => {
    const pct = item.assignedCount ? Math.round((item.completedCount / item.assignedCount) * 100) : 0
    const scores = scoreByAssignment.get(item.id) || []
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null
    const overdue = item.dueAt && new Date(item.dueAt).getTime() < now && item.completedCount < item.assignedCount
    return (
      <li>
        <Link href={`/institution/courses/${course.id}/assignments/${item.id}`} className="grid gap-3 px-5 py-4 transition-colors hover:bg-[#FAFAF9] md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_80px_20px] md:items-center md:gap-6">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#252521]">{item.title}</p>
            <p className={`mt-0.5 text-xs ${overdue ? "text-[#B45309]" : "text-[#8a8881]"}`}>{dueLabel(item.dueAt)}, {item.caseIds.length} {item.caseIds.length === 1 ? "unit" : "units"}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F2F5]"><div className="h-full rounded-full bg-[#0066FF]" style={{ width: `${pct}%` }} /></div>
            <span className="w-24 shrink-0 text-right text-xs tabular-nums text-[#65635d]">{item.completedCount} of {item.assignedCount} done</span>
          </div>
          <p className="text-sm tabular-nums text-[#4A4A48] md:text-right">{avg === null ? <span className="text-[#9B9A94]">No scores</span> : `${avg}% avg`}</p>
          <ArrowRight className="hidden h-4 w-4 text-[#C3C1BA] md:block" />
        </Link>
      </li>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-[#0E0F12]">{assignments.length} {assignments.length === 1 ? "assignment" : "assignments"}</h2>
          <p className="mt-0.5 text-sm text-[#77746d]">{upcoming.length} upcoming{past.length ? `, ${past.length} past` : ""}</p>
        </div>
        {teaches ? <NewAssignmentDialog courseId={course.id} courseName={course.name} units={units} fromCurriculum={fromCurriculum} plan={plan} initialUnitIds={fromLibrary} /> : null}
      </div>

      {!teaches && isAdmin ? (
        <form action={teachClassAction} className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#F4F6FA] px-5 py-4">
          <input type="hidden" name="course_id" value={course.id} />
          <p className="text-sm text-[#4A4A48]">Educators of this class set its assignments. {course.educatorCount ? "" : "This class has no educator yet. "}Teach it yourself?</p>
          <button className="institution-button-secondary h-9 px-3 text-xs">I teach this class</button>
        </form>
      ) : null}

      {assignments.length ? (
        <>
          {upcoming.length ? (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-[#4A4A48]">Upcoming</h3>
              <ul className="divide-y divide-[#EFEDE7] overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">{upcoming.map((item) => <Row key={item.id} item={item} />)}</ul>
            </section>
          ) : null}
          {past.length ? (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-[#4A4A48]">Past</h3>
              <ul className="divide-y divide-[#EFEDE7] overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">{past.map((item) => <Row key={item.id} item={item} />)}</ul>
            </section>
          ) : null}
        </>
      ) : (
        <section className="rounded-[20px] bg-[#F4F6FA] px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-[#0E0F12]">Nothing assigned yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6B6A65]">
            {teaches
              ? plan ? "Schedule the class's semester plan in one step, or create a single assignment." : "Create an assignment from the class's units, with a deadline."
              : "Once an educator assigns work, it appears here with each student's progress."}
          </p>
        </section>
      )}
    </div>
  )
}
