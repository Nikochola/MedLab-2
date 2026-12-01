import { DatePicker, FormSelect } from "@/components/ui/form-controls"
import Link from "next/link"
import { Download, Target, TrendingUp, UsersRound } from "lucide-react"

import { COMPETENCIES } from "@/lib/tracks/trackData"
import { getCompetencyReport, requireStarterPortalContext } from "@/server/institution"
import { PrintButton } from "./PrintButton"

type ReportSearchParams = { courseId?: string; from?: string; to?: string }

function formatScore(score: number | null) {
  return score === null ? "–" : `${Math.round(score)}%`
}

function formatDate(iso: string | null) {
  if (!iso) return null
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}

function scoreTone(score: number | null, threshold: number) {
  if (score === null) return "text-[#aaa79f]"
  if (score < threshold) return "bg-[#fdf0f0] text-[#a23030] font-semibold"
  return "text-[#24713a]"
}

export default async function CompetencyReportPage({ searchParams = {} }: { searchParams?: ReportSearchParams }) {
  const { context } = await requireStarterPortalContext("/institution/reports/competency")
  const report = await getCompetencyReport(context, searchParams)
  const { summary } = report
  const query = new URLSearchParams()
  if (searchParams.courseId) query.set("courseId", searchParams.courseId)
  if (report.from) query.set("from", report.from)
  if (report.to) query.set("to", report.to)
  const period = report.from || report.to
    ? `${formatDate(report.from) || "Start"} – ${formatDate(report.to) || "Today"}`
    : "All time"
  const improvement = summary.earlyAverage !== null && summary.lateAverage !== null
    ? Number((summary.lateAverage - summary.earlyAverage).toFixed(1))
    : null

  return (
    <main className="competency-report">
      <header className="institution-page-header">
        <div>
          
          <h1 className="institution-title" style={{ marginTop: 0 }}>Clinical reasoning competency report</h1>
          <p className="hidden print:block mt-2 text-sm text-[#6B6A65]">{report.institutionName} · {report.courseName || "All classes"} · {period} · Generated {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
          
        </div>
        <div className="flex gap-2 print:hidden">
          <a href={`/api/institution/reports/competency?${query.toString()}`} className="institution-button-secondary"><Download className="h-4 w-4" /> CSV</a>
          <PrintButton />
        </div>
      </header>

      <form method="get" className="institution-panel mb-6 grid gap-3 p-4 sm:grid-cols-4 print:hidden">
        <label className="block"><span className="mb-1.5 block text-[11px] font-semibold text-[#65635d]">Class</span>
          <FormSelect name="courseId" ariaLabel="Class" defaultValue={searchParams.courseId || ""} className="min-w-[200px]" options={[{ value: "", label: "All classes" }, ...report.courses.map((course) => ({ value: course.id, label: course.name }))]} />
        </label>
        <label className="block"><span className="mb-1.5 block text-[11px] font-semibold text-[#65635d]">From</span><DatePicker name="from" defaultValue={report.from || ""} placeholder="From" ariaLabel="From" /></label>
        <label className="block"><span className="mb-1.5 block text-[11px] font-semibold text-[#65635d]">To</span><DatePicker name="to" defaultValue={report.to || ""} placeholder="To" ariaLabel="To" /></label>
        <div className="flex items-end"><button className="institution-button-primary h-10 w-full">Update report</button></div>
      </form>

      {/* Summary */}
      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="institution-panel p-5">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B6A65]"><UsersRound className="h-3.5 w-3.5" /> Participation</p>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#0e0f12]">{summary.activeStudents}<span className="text-lg text-[#aaa79f]"> / {summary.enrolledStudents}</span></p>
          <p className="mt-1 text-xs text-[#77746d]">students active in this period</p>
        </article>
        <article className="institution-panel p-5">
          <p className="text-[13px] font-medium text-[#6B6A65]">Assignment completion</p>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#0e0f12]">{formatScore(summary.assignmentCompletion)}</p>
          <p className="mt-1 text-xs text-[#77746d]">{summary.attempts} attempts recorded</p>
        </article>
        <article className="institution-panel p-5">
          <p className="text-[13px] font-medium text-[#6B6A65]">Average score</p>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#0e0f12]">{formatScore(summary.averageScore)}</p>
          <p className="mt-1 text-xs text-[#77746d]">{summary.studentsFlagged} students below {report.threshold}% in a competency</p>
        </article>
        <article className="institution-panel p-5">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B6A65]"><TrendingUp className="h-3.5 w-3.5" /> Score change</p>
          <p className={`mt-3 text-3xl font-semibold tracking-[-0.03em] ${improvement === null ? "text-[#aaa79f]" : improvement >= 0 ? "text-[#24713a]" : "text-[#a23030]"}`}>
            {improvement === null ? "–" : `${improvement >= 0 ? "+" : ""}${improvement} pts`}
          </p>
          <p className="mt-1 text-xs text-[#77746d]">{improvement === null ? "Needs at least 6 scored attempts" : `First third ${formatScore(summary.earlyAverage)} → last third ${formatScore(summary.lateAverage)}`}</p>
        </article>
      </section>

      {/* Competencies */}
      <section className="institution-panel mb-6 overflow-hidden">
        <div className="border-b border-[#e8e6df] px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#0e0f12]"><Target className="h-4 w-4 text-[#0066ff]" /> Cohort performance by competency</h2>
          <p className="mt-1 text-xs text-[#77746d]">Each unit maps to one or more reasoning competencies. Scores are averaged across all scored attempts that assess the competency.</p>
        </div>
        <div className="divide-y divide-[#eeece6]">
          {report.competencies.map((competency) => (
            <div key={competency.id} className="grid items-center gap-3 px-5 py-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_140px]">
              <div>
                <p className="text-sm font-semibold text-[#0e0f12]">{competency.label}</p>
                <p className="mt-0.5 text-xs leading-5 text-[#77746d]">{competency.description}</p>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#E3E8F0]">
                <div className={`h-full rounded-full ${competency.averageScore !== null && competency.averageScore < report.threshold ? "bg-[#d64545]" : "bg-[#0066ff]"}`} style={{ width: `${competency.averageScore ?? 0}%` }} />
              </div>
              <p className="text-sm font-semibold text-[#0e0f12] md:text-right">{formatScore(competency.averageScore)}</p>
              <p className="text-xs text-[#77746d] md:text-right">{competency.studentsBelowThreshold} of {competency.studentsAssessed} below {report.threshold}%</p>
            </div>
          ))}
        </div>
      </section>

      {/* Students */}
      <section className="institution-panel overflow-hidden">
        <div className="border-b border-[#e8e6df] px-5 py-4">
          <h2 className="text-base font-semibold text-[#0e0f12]">Students</h2>
          <p className="mt-1 text-xs text-[#77746d]">Students with competencies below {report.threshold}% are listed first. A dash means the competency has not been assessed yet.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-[#F4F6FA] text-[12px] font-semibold text-[#6B6A65]">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-3 py-3 text-right">Attempts</th>
                <th className="px-3 py-3 text-right">Average</th>
                <th className="px-3 py-3 text-right">Completion</th>
                {COMPETENCIES.map((competency) => <th key={competency.id} className="px-3 py-3 text-right">{competency.label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eeece6]">
              {report.students.map((student) => (
                <tr key={student.studentId}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-[#0e0f12]">{student.name}</p>
                    <p className="text-xs text-[#8a8881]">{student.email}</p>
                  </td>
                  <td className="px-3 py-3 text-right text-[#353431]">{student.attempts}</td>
                  <td className="px-3 py-3 text-right font-semibold text-[#0e0f12]">{formatScore(student.averageScore)}</td>
                  <td className="px-3 py-3 text-right text-[#353431]">{formatScore(student.assignmentCompletion)}</td>
                  {COMPETENCIES.map((competency) => (
                    <td key={competency.id} className="px-3 py-3 text-right">
                      <span className={`rounded-[6px] px-1.5 py-0.5 ${scoreTone(student.competencyScores[competency.id], report.threshold)}`}>{formatScore(student.competencyScores[competency.id])}</span>
                    </td>
                  ))}
                </tr>
              ))}
              {!report.students.length ? (
                <tr><td colSpan={4 + COMPETENCIES.length} className="px-5 py-12 text-center text-sm text-[#8a8881]">No students in this scope yet. Invite students to a class to start collecting evidence.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-6 text-xs leading-5 text-[#8a8881]">
        Scores come from MedLab case and simulation attempts. Threshold: {report.threshold}%. Use this report alongside OSCE and workplace-based assessment results, not as a replacement for them.
      </p>
    </main>
  )
}
