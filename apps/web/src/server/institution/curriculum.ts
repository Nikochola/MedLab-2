import {
  CATALOG_BY_ID,
  COMPETENCIES,
  competenciesForUnit,
  getSemesterTemplate,
  type CompetencyId,
} from "@/lib/tracks/trackData"
import { createStarterAssignment, getStarterAnalytics } from "@/server/institution/starter"
import type { InstitutionContext } from "@/server/institution/types"

// Score (0–100) below which a student is flagged for a competency.
export const COMPETENCY_THRESHOLD = 70

// ─── Semester plans ───────────────────────────────────────────────────────────

function addDays(dateOnly: string, days: number) {
  const [year, month, day] = dateOnly.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return date.toISOString().slice(0, 10)
}

/**
 * Creates one published assignment per template week. Week N is due at the end of
 * day (startDate + 7·N − 1), so week 1 is due 6 days after the start date.
 */
export async function applySemesterTemplate(input: {
  context: InstitutionContext
  courseId: string
  templateId: string
  startDate: string
}) {
  const template = getSemesterTemplate(input.templateId)
  if (!template) throw new Error("Choose a semester plan")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate)) throw new Error("Choose a valid start date")

  const created: string[] = []
  for (const week of template.weeks) {
    // Only live units can be assigned. Weeks whose units are all still in preparation are skipped.
    const unitIds = week.unitIds.filter((unitId) => CATALOG_BY_ID.get(unitId)?.status === "live")
    if (!unitIds.length) continue
    const objectives = unitIds
      .flatMap((unitId) => CATALOG_BY_ID.get(unitId)?.objectives || [])
      .slice(0, 4)
    const instructions = [
      `${template.title}, week ${week.week} of ${template.weeks.length}.`,
      objectives.length ? `By the end of this week you should be able to:\n${objectives.map((objective) => `• ${objective}`).join("\n")}` : "",
    ].filter(Boolean).join("\n\n")

    const id = await createStarterAssignment({
      context: input.context,
      courseId: input.courseId,
      title: `Week ${week.week}: ${week.title}`,
      instructions,
      caseIds: unitIds,
      dueAt: `${addDays(input.startDate, week.week * 7 - 1)}T23:59`,
    })
    created.push(id)
  }
  if (!created.length) throw new Error("None of this plan's units are available yet")
  return created
}

// ─── Competency & outcomes report ─────────────────────────────────────────────

type ScoreAccumulator = { total: number; count: number }

function average(acc: ScoreAccumulator | undefined) {
  return acc && acc.count ? Number((acc.total / acc.count).toFixed(1)) : null
}

function inRange(iso: string, from: string | null, to: string | null) {
  const day = iso.slice(0, 10)
  if (from && day < from) return false
  if (to && day > to) return false
  return true
}

export type CompetencyReport = Awaited<ReturnType<typeof getCompetencyReport>>

export async function getCompetencyReport(
  context: InstitutionContext,
  options: { courseId?: string | null; from?: string | null; to?: string | null }
) {
  const from = options.from && /^\d{4}-\d{2}-\d{2}$/.test(options.from) ? options.from : null
  const to = options.to && /^\d{4}-\d{2}-\d{2}$/.test(options.to) ? options.to : null
  const analytics = await getStarterAnalytics(context, options.courseId || null)
  const attempts = analytics.attempts.filter((attempt) => inRange(attempt.createdAt, from, to))
  const scored = attempts.filter((attempt) => typeof attempt.score === "number")

  // Cohort summary
  const activeStudentIds = new Set(attempts.map((attempt) => attempt.studentId))
  const assigned = analytics.students.reduce((total, student) => total + student.assignmentsAssigned, 0)
  const completed = analytics.students.reduce((total, student) => total + student.assignmentsCompleted, 0)
  const chronological = [...scored].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const third = Math.floor(chronological.length / 3)
  const mean = (rows: typeof chronological) => rows.length ? rows.reduce((total, row) => total + (row.score as number), 0) / rows.length : null
  const earlyAverage = third >= 2 ? mean(chronological.slice(0, third)) : null
  const lateAverage = third >= 2 ? mean(chronological.slice(-third)) : null

  // Per competency and per student × competency
  const cohortByCompetency = new Map<CompetencyId, ScoreAccumulator & { attempts: number }>()
  const studentByCompetency = new Map<string, Map<CompetencyId, ScoreAccumulator>>()
  const studentOverall = new Map<string, ScoreAccumulator & { attempts: number }>()

  for (const attempt of attempts) {
    const overall = studentOverall.get(attempt.studentId) || { total: 0, count: 0, attempts: 0 }
    overall.attempts += 1
    if (typeof attempt.score === "number") { overall.total += attempt.score; overall.count += 1 }
    studentOverall.set(attempt.studentId, overall)

    for (const competency of competenciesForUnit(attempt.caseId)) {
      const cohort = cohortByCompetency.get(competency) || { total: 0, count: 0, attempts: 0 }
      cohort.attempts += 1
      if (typeof attempt.score === "number") { cohort.total += attempt.score; cohort.count += 1 }
      cohortByCompetency.set(competency, cohort)

      if (typeof attempt.score !== "number") continue
      const perStudent = studentByCompetency.get(attempt.studentId) || new Map<CompetencyId, ScoreAccumulator>()
      const acc = perStudent.get(competency) || { total: 0, count: 0 }
      acc.total += attempt.score
      acc.count += 1
      perStudent.set(competency, acc)
      studentByCompetency.set(attempt.studentId, perStudent)
    }
  }

  const students = analytics.students.map((student) => {
    const perStudent = studentByCompetency.get(student.studentId)
    const competencyScores = Object.fromEntries(
      COMPETENCIES.map((competency) => [competency.id, average(perStudent?.get(competency.id))])
    ) as Record<CompetencyId, number | null>
    const belowThreshold = COMPETENCIES
      .filter((competency) => {
        const score = competencyScores[competency.id]
        return score !== null && score < COMPETENCY_THRESHOLD
      })
      .map((competency) => competency.id)
    const overall = studentOverall.get(student.studentId)
    return {
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      attempts: overall?.attempts || 0,
      averageScore: average(overall),
      assignmentCompletion: student.assignmentCompletion,
      competencyScores,
      belowThreshold,
    }
  }).sort((a, b) => b.belowThreshold.length - a.belowThreshold.length || a.name.localeCompare(b.name))

  const competencies = COMPETENCIES.map((competency) => {
    const cohort = cohortByCompetency.get(competency.id)
    const assessed = students.filter((student) => student.competencyScores[competency.id] !== null)
    return {
      id: competency.id,
      label: competency.label,
      description: competency.description,
      attempts: cohort?.attempts || 0,
      averageScore: average(cohort),
      studentsAssessed: assessed.length,
      studentsBelowThreshold: assessed.filter((student) => (student.competencyScores[competency.id] as number) < COMPETENCY_THRESHOLD).length,
    }
  })

  return {
    institutionName: context.institution.name,
    courses: analytics.courses,
    courseName: options.courseId ? analytics.courses.find((course) => course.id === options.courseId)?.name || null : null,
    from,
    to,
    threshold: COMPETENCY_THRESHOLD,
    summary: {
      enrolledStudents: analytics.students.length,
      activeStudents: activeStudentIds.size,
      attempts: attempts.length,
      averageScore: scored.length ? Number((scored.reduce((total, row) => total + (row.score as number), 0) / scored.length).toFixed(1)) : null,
      assignmentCompletion: assigned ? Number(((completed / assigned) * 100).toFixed(1)) : null,
      earlyAverage: earlyAverage === null ? null : Number(earlyAverage.toFixed(1)),
      lateAverage: lateAverage === null ? null : Number(lateAverage.toFixed(1)),
      studentsFlagged: students.filter((student) => student.belowThreshold.length > 0).length,
    },
    competencies,
    students,
  }
}
