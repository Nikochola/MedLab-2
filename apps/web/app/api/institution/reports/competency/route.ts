import { NextRequest, NextResponse } from "next/server"

import { COMPETENCIES } from "@/lib/tracks/trackData"
import { getSessionWithRole } from "@/server/auth/session"
import { getCompetencyReport, listStarterCourses, requireInstitutionRole } from "@/server/institution"

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value)
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safeText.replace(/"/g, '""')}"`
}

export async function GET(request: NextRequest) {
  const sessionWithRole = await getSessionWithRole()
  if (!sessionWithRole) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const context = await requireInstitutionRole(sessionWithRole.session.user.id, ["INSTITUTION_ADMIN", "EDUCATOR"])
  const params = request.nextUrl.searchParams
  const courseId = params.get("courseId")
  if (courseId && !(await listStarterCourses(context)).some((course) => course.id === courseId)) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 })
  }

  const report = await getCompetencyReport(context, { courseId, from: params.get("from"), to: params.get("to") })
  const header = [
    "student_name",
    "student_email",
    "attempts",
    "average_score_percent",
    "assignment_completion_percent",
    ...COMPETENCIES.map((competency) => `${competency.id}_percent`),
    "competencies_below_threshold",
  ]
  const csv = [
    header.map(csvCell).join(","),
    ...report.students.map((student) => [
      student.name,
      student.email,
      student.attempts,
      student.averageScore,
      student.assignmentCompletion,
      ...COMPETENCIES.map((competency) => student.competencyScores[competency.id]),
      student.belowThreshold.join(" "),
    ].map(csvCell).join(",")),
  ].join("\n")

  const filename = `medlab-competency-${courseId ? `class-${courseId}` : "institution"}${report.from ? `-${report.from}` : ""}${report.to ? `-to-${report.to}` : ""}.csv`
  return new NextResponse(`${csv}\n`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
    },
  })
}
