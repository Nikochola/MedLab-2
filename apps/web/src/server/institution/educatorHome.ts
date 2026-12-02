// What an educator needs each week: the work that is due, the students who need a look, the units
// their students find hardest, and the next week of each class's plan that is still to be set.
// Everything is limited to the students this educator follows (getStarterAnalytics does that).

import { CATALOG_BY_ID, COMPETENCIES, competenciesForUnit, getSemesterTemplate, type CompetencyId } from "@medlab/curriculum"

import { supabaseAdmin } from "@/server/supabaseAdmin"
import { getStarterAnalytics, listStarterAssignments } from "@/server/institution/starter"
import { getClassCurriculum } from "@/server/institution/classWork"
import type { InstitutionContext } from "@/server/institution/types"

const DAY = 86_400_000
const LOW_SCORE = 65
const QUIET_DAYS = 7

export type WeekAssignment = {
  id: string
  courseId: string
  courseName: string
  title: string
  dueAt: string
  done: number
  started: number
  notStarted: Array<{ userId: string; name: string }>
  total: number
  averageScore: number | null
}

export type NeedsLook = {
  userId: string
  courseId: string
  name: string
  reason: string
  averageScore: number | null
}

export type HardUnit = {
  unitId: string
  title: string
  averageScore: number
  attempts: number
  students: number
  competencies: string[]
}

export type UpNext = {
  courseId: string
  courseName: string
  planTitle: string
  week: number
  weeks: number
  title: string
  unitIds: string[]
  unitTitles: string[]
}

export type EducatorWeek = {
  classCount: number
  studentCount: number
  thisWeek: WeekAssignment[]
  needsLook: NeedsLook[]
  hardUnits: HardUnit[]
  upNext: UpNext[]
  recent: Array<{ id: string; studentId: string; courseId: string; studentName: string; unitTitle: string; score: number | null; createdAt: string }>
}

function daysSince(iso: string | null) {
  return iso ? Math.floor((Date.now() - new Date(iso).getTime()) / DAY) : null
}

export async function getEducatorWeek(context: InstitutionContext): Promise<EducatorWeek> {
  const [analytics, assignments] = await Promise.all([getStarterAnalytics(context), listStarterAssignments(context)])
  const courses = analytics.courses
  const visible = new Map(analytics.students.map((student) => [student.studentId, student]))
  const courseOf = new Map<string, string>()
  for (const attempt of analytics.attempts) if (!courseOf.has(attempt.studentId)) courseOf.set(attempt.studentId, attempt.courseId)

  // ── This week: assignments due in the next seven days, or overdue by up to three.
  const now = Date.now()
  const current = assignments
    .filter((assignment) => assignment.status === "PUBLISHED" && assignment.dueAt)
    .filter((assignment) => {
      const due = new Date(assignment.dueAt as string).getTime()
      return due >= now - 3 * DAY && due <= now + 7 * DAY
    })
    .sort((a, b) => new Date(a.dueAt as string).getTime() - new Date(b.dueAt as string).getTime())

  const currentIds = current.map((assignment) => assignment.id)
  const { data: targets } = currentIds.length && visible.size
    ? await supabaseAdmin
      .from("case_assignment_students")
      .select("assignment_id,student_user_id,status")
      .in("assignment_id", currentIds)
      .in("student_user_id", Array.from(visible.keys()))
    : { data: [] as Array<{ assignment_id: string; student_user_id: string; status: string }> }

  const thisWeek: WeekAssignment[] = current.map((assignment) => {
    const rows = (targets || []).filter((target) => String(target.assignment_id) === assignment.id)
    const scores = analytics.attempts.filter((attempt) => attempt.assignmentId === assignment.id && attempt.score !== null).map((attempt) => attempt.score as number)
    for (const row of rows) courseOf.set(String(row.student_user_id), assignment.courseId)
    return {
      id: assignment.id,
      courseId: assignment.courseId,
      courseName: assignment.courseName,
      title: assignment.title,
      dueAt: assignment.dueAt as string,
      done: rows.filter((row) => row.status === "COMPLETED").length,
      started: rows.filter((row) => row.status === "IN_PROGRESS").length,
      notStarted: rows
        .filter((row) => row.status !== "COMPLETED" && row.status !== "IN_PROGRESS")
        .map((row) => ({ userId: String(row.student_user_id), name: visible.get(String(row.student_user_id))?.name || "Student" }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      total: rows.length,
      averageScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    }
  })

  // ── Needs a look: one reason per student, most pressing first.
  const notStartedNow = new Map<string, string>()
  for (const item of thisWeek) for (const student of item.notStarted) if (!notStartedNow.has(student.userId)) notStartedNow.set(student.userId, item.title)

  const needsLook: Array<NeedsLook & { rank: number }> = []
  for (const student of analytics.students) {
    const quiet = daysSince(student.lastActive)
    const courseId = courseOf.get(student.studentId) || courses[0]?.id || ""
    let reason: string | null = null
    let rank = 0
    if (quiet === null) { reason = "Hasn't practised yet"; rank = 4 }
    else if (student.averageScore !== null && student.averageScore < LOW_SCORE) { reason = `Averaging ${Math.round(student.averageScore)}%`; rank = 3 + (LOW_SCORE - student.averageScore) / 100 }
    else if (quiet >= QUIET_DAYS) { reason = `No practice in ${quiet} days`; rank = 2 }
    else if (notStartedNow.has(student.studentId)) { reason = `Hasn't started ${notStartedNow.get(student.studentId)?.replace(/^Week \d+:\s*/, "")}`; rank = 1 }
    if (reason) needsLook.push({ userId: student.studentId, courseId, name: student.name, reason, averageScore: student.averageScore, rank })
  }
  needsLook.sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name))

  // ── Where students struggle: lowest-scoring units with enough attempts to mean something.
  const byUnit = new Map<string, { total: number; count: number; students: Set<string> }>()
  for (const attempt of analytics.attempts) {
    if (attempt.score === null) continue
    const entry = byUnit.get(attempt.caseId) || { total: 0, count: 0, students: new Set<string>() }
    entry.total += attempt.score
    entry.count += 1
    entry.students.add(attempt.studentId)
    byUnit.set(attempt.caseId, entry)
  }
  const labels = new Map(COMPETENCIES.map((competency) => [competency.id, competency.label]))
  const hardUnits: HardUnit[] = Array.from(byUnit.entries())
    .filter(([, value]) => value.count >= 4)
    .map(([unitId, value]) => ({
      unitId,
      title: CATALOG_BY_ID.get(unitId)?.title || analytics.attempts.find((attempt) => attempt.caseId === unitId)?.caseTitle || "Unit",
      averageScore: Math.round(value.total / value.count),
      attempts: value.count,
      students: value.students.size,
      competencies: competenciesForUnit(unitId).map((id: CompetencyId) => labels.get(id) || id),
    }))
    .sort((a, b) => a.averageScore - b.averageScore)
    .slice(0, 3)

  // ── Up next: the first week of each class's plan that no assignment covers yet.
  const upNext: UpNext[] = []
  for (const course of courses) {
    const { curriculum } = await getClassCurriculum(course.id)
    const template = curriculum?.planId ? getSemesterTemplate(curriculum.planId) : undefined
    if (!template) continue
    const assigned = new Set(assignments.filter((assignment) => assignment.courseId === course.id && assignment.status !== "ARCHIVED").flatMap((assignment) => assignment.caseIds))
    const next = template.weeks.find((week) => !week.unitIds.every((unitId) => assigned.has(unitId)))
    if (!next) continue
    upNext.push({
      courseId: course.id,
      courseName: course.name,
      planTitle: template.title,
      week: next.week,
      weeks: template.weeks.length,
      title: next.title,
      unitIds: next.unitIds,
      unitTitles: next.unitIds.map((unitId) => CATALOG_BY_ID.get(unitId)?.title || unitId),
    })
  }

  return {
    classCount: courses.length,
    studentCount: analytics.students.length,
    thisWeek,
    needsLook: needsLook.slice(0, 6).map(({ rank: _rank, ...rest }) => rest),
    hardUnits,
    upNext,
    recent: analytics.attempts.slice(0, 6).map((attempt) => ({
      id: attempt.id,
      studentId: attempt.studentId,
      courseId: attempt.courseId,
      studentName: attempt.studentName,
      unitTitle: attempt.caseTitle,
      score: attempt.score,
      createdAt: attempt.createdAt,
    })),
  }
}

// ─── One student ──────────────────────────────────────────────────────────────

export type StudentProfile = {
  userId: string
  name: string
  email: string
  courseName: string
  averageScore: number | null
  attempts: number
  minutes: number
  lastActive: string | null
  firstScore: number | null
  recentScore: number | null
  competencies: Array<{ id: string; label: string; score: number | null; attempts: number }>
  assignments: Array<{ id: string; title: string; dueAt: string | null; status: "done" | "started" | "not-started" | "late"; score: number | null }>
  history: Array<{ id: string; unitTitle: string; modality: string; score: number | null; durationSec: number | null; createdAt: string; assignmentTitle: string | null }>
}

/** A student's work in one class, or null when this educator cannot see them. */
export async function getStudentProfile(context: InstitutionContext, courseId: string, studentId: string): Promise<StudentProfile | null> {
  const [analytics, assignments] = await Promise.all([getStarterAnalytics(context, courseId), listStarterAssignments(context)])
  const student = analytics.students.find((row) => row.studentId === studentId)
  if (!student) return null

  const attempts = analytics.attempts.filter((attempt) => attempt.studentId === studentId)
  const classAssignments = assignments.filter((assignment) => assignment.courseId === courseId && assignment.status === "PUBLISHED")
  const titleOf = new Map(classAssignments.map((assignment) => [assignment.id, assignment.title]))

  const { data: targets } = classAssignments.length
    ? await supabaseAdmin
      .from("case_assignment_students")
      .select("assignment_id,status")
      .eq("student_user_id", studentId)
      .in("assignment_id", classAssignments.map((assignment) => assignment.id))
    : { data: [] as Array<{ assignment_id: string; status: string }> }
  const statusOf = new Map((targets || []).map((row) => [String(row.assignment_id), String(row.status)]))

  const competencyTotals = new Map<string, { total: number; count: number }>()
  for (const attempt of attempts) {
    if (attempt.score === null) continue
    for (const id of competenciesForUnit(attempt.caseId)) {
      const entry = competencyTotals.get(id) || { total: 0, count: 0 }
      entry.total += attempt.score
      entry.count += 1
      competencyTotals.set(id, entry)
    }
  }

  const scored = attempts.filter((attempt) => attempt.score !== null).slice().reverse()
  const third = Math.max(1, Math.floor(scored.length / 3))
  const mean = (rows: typeof scored) => rows.length ? Math.round(rows.reduce((sum, row) => sum + (row.score as number), 0) / rows.length) : null

  return {
    userId: studentId,
    name: student.name,
    email: student.email,
    courseName: analytics.courses[0]?.name || "Class",
    averageScore: student.averageScore,
    attempts: attempts.length,
    minutes: Math.round(attempts.reduce((sum, attempt) => sum + (attempt.durationSec || 0), 0) / 60),
    lastActive: student.lastActive,
    firstScore: scored.length >= 3 ? mean(scored.slice(0, third)) : null,
    recentScore: scored.length >= 3 ? mean(scored.slice(-third)) : null,
    competencies: COMPETENCIES.map((competency) => {
      const entry = competencyTotals.get(competency.id)
      return { id: competency.id, label: competency.label, score: entry ? Math.round(entry.total / entry.count) : null, attempts: entry?.count || 0 }
    }),
    assignments: classAssignments
      .slice()
      .sort((a, b) => new Date(b.dueAt || b.createdAt).getTime() - new Date(a.dueAt || a.createdAt).getTime())
      .map((assignment) => {
        const raw = statusOf.get(assignment.id)
        const scores = attempts.filter((attempt) => attempt.assignmentId === assignment.id && attempt.score !== null).map((attempt) => attempt.score as number)
        let status: "done" | "started" | "not-started" | "late" = raw === "COMPLETED" ? "done" : raw === "IN_PROGRESS" ? "started" : "not-started"
        if (status !== "done" && assignment.dueAt && new Date(assignment.dueAt).getTime() < Date.now()) status = "late"
        return { id: assignment.id, title: assignment.title, dueAt: assignment.dueAt, status, score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null }
      }),
    history: attempts.slice(0, 30).map((attempt) => ({
      id: attempt.id,
      unitTitle: attempt.caseTitle,
      modality: attempt.modality,
      score: attempt.score,
      durationSec: attempt.durationSec,
      createdAt: attempt.createdAt,
      assignmentTitle: attempt.assignmentId ? titleOf.get(attempt.assignmentId) || null : null,
    })),
  }
}
