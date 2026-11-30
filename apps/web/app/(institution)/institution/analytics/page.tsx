import Link from "next/link"
import { TrendingDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getStarterAnalytics, listStarterCourses, requireStarterPortalContext } from "@/server/institution"

const ATTENTION_THRESHOLD = 70

function relativeDay(iso: string | null) {
  if (!iso) return "No activity yet"
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 7) return `${days} days ago`
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(iso))
}

function scoreTone(score: number | null) {
  if (score === null) return { text: "text-[#9B9A94]", bar: "bg-[#E3E8F0]" }
  if (score < ATTENTION_THRESHOLD) return { text: "text-[#B45309]", bar: "bg-[#F59E0B]" }
  return { text: "text-[#15803D]", bar: "bg-[#0066FF]" }
}

export default async function InstitutionAnalyticsPage({ searchParams }: { searchParams?: { courseId?: string } }) {
  const { context } = await requireStarterPortalContext("/institution/analytics")
  const [analytics, courses] = await Promise.all([getStarterAnalytics(context, searchParams?.courseId), listStarterCourses(context)])
  const selectedCourseId = courses.some((course) => course.id === searchParams?.courseId) ? searchParams?.courseId : undefined

  const scored = analytics.attempts.filter((attempt) => attempt.score !== null)
  const averageScore = scored.length ? Math.round(scored.reduce((sum, attempt) => sum + Number(attempt.score), 0) / scored.length) : null
  const timed = analytics.attempts.filter((attempt) => attempt.durationSec !== null)
  const averageMinutes = timed.length ? Math.max(1, Math.round(timed.reduce((sum, attempt) => sum + Number(attempt.durationSec), 0) / timed.length / 60)) : null
  const assigned = analytics.students.reduce((sum, student) => sum + student.assignmentsAssigned, 0)
  const completed = analytics.students.reduce((sum, student) => sum + student.assignmentsCompleted, 0)
  const completion = assigned ? Math.round((completed / assigned) * 100) : null
  const activeStudents = analytics.students.filter((student) => student.attempts > 0).length

  const daily = analytics.daily.slice(-14)
  const maxAttempts = Math.max(1, ...daily.map((day) => day.attempts))
  const needsAttention = analytics.weakestCases.filter((item) => item.averageScore !== null).slice(0, 5)
  // Students first who most need a look: inactive, then lowest scores.
  const students = [...analytics.students].sort((a, b) => {
    if (!a.attempts !== !b.attempts) return a.attempts ? 1 : -1
    return (a.averageScore ?? 0) - (b.averageScore ?? 0)
  })

  const stats = [
    { label: "Active students", value: `${activeStudents}`, suffix: ` of ${analytics.students.length}` },
    { label: "Attempts", value: analytics.attempts.length.toLocaleString(), suffix: "" },
    { label: "Assignments completed", value: completion === null ? "–" : `${completion}%`, suffix: "" },
    { label: "Average score", value: averageScore === null ? "–" : `${averageScore}%`, suffix: "" },
    { label: "Time per attempt", value: averageMinutes === null ? "–" : `${averageMinutes} min`, suffix: "" },
  ]

  return (
    <main>
      <header className="institution-page-header">
        <h1 className="institution-title" style={{ marginTop: 0 }}>Analytics</h1>
        {courses.length > 1 ? (
          <nav className="flex flex-wrap gap-1 rounded-[12px] bg-[#F4F6FA] p-1" aria-label="Class">
            {[{ id: undefined as string | undefined, name: "All classes" }, ...courses].map((course) => {
              const active = course.id === selectedCourseId
              return (
                <Link
                  key={course.id || "all"}
                  href={course.id ? `/institution/analytics?courseId=${course.id}` : "/institution/analytics"}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-[9px] px-3.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] ${active ? "bg-white text-[#0E0F12] shadow-[0_0_0_1.5px_#E3E8F0]" : "text-[#6B6A65] hover:text-[#0E0F12]"}`}
                >
                  {course.name}
                </Link>
              )
            })}
          </nav>
        ) : null}
      </header>

      {/* Headline numbers */}
      <section className="grid grid-cols-2 overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white md:grid-cols-5" aria-label="Summary">
        {stats.map((stat, index) => (
          <div key={stat.label} className={`p-5 ${index > 0 ? "md:border-l-[1.5px] md:border-[#F0F2F5]" : ""} ${index % 2 === 1 ? "border-l-[1.5px] border-[#F0F2F5] md:border-l-[1.5px]" : ""} ${index >= 2 ? "border-t-[1.5px] border-[#F0F2F5] md:border-t-0" : ""}`}>
            <p className="text-[13px] font-medium text-[#6B6A65]">{stat.label}</p>
            <p className="mt-2 text-[28px] font-semibold tabular-nums tracking-[-0.03em] text-[#0E0F12]">
              {stat.value}
              {stat.suffix ? <span className="text-[16px] font-medium text-[#9B9A94]">{stat.suffix}</span> : null}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
        {/* Activity */}
        <div className="institution-panel p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold text-[#0E0F12]">Activity</h2>
            <p className="text-[13px] text-[#6B6A65]">Attempts per day, last {daily.length} active days</p>
          </div>
          {daily.length ? (
            <div className="mt-6">
              <div className="relative flex h-56 items-end gap-1.5 sm:gap-2.5">
                {[0.5, 1].map((fraction) => (
                  <div key={fraction} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#E3E8F0]" style={{ bottom: `${fraction * 100}%` }}>
                    <span className="absolute -top-2.5 right-0 bg-white pl-1.5 text-[11px] tabular-nums text-[#9B9A94]">{Math.round(maxAttempts * fraction)}</span>
                  </div>
                ))}
                {daily.map((day) => (
                  <div key={day.date} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                    <div
                      className="w-full rounded-t-[6px] bg-[#C7D9FF] transition-colors group-hover:bg-[#0066FF]"
                      style={{ height: `${Math.max(4, Math.round((day.attempts / maxAttempts) * 100))}%` }}
                      title={`${day.attempts} attempts${day.averageScore === null ? "" : `, average ${Math.round(day.averageScore)}%`}`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5 border-t-[1.5px] border-[#E8E6DF] pt-2 sm:gap-2.5">
                {daily.map((day, index) => (
                  <span key={day.date} className={`min-w-0 flex-1 whitespace-nowrap text-center text-[11px] tabular-nums text-[#9B9A94] ${index % 2 === 1 ? "invisible sm:visible" : ""}`}>
                    {index === 0 || daily[index - 1].date.slice(5, 7) !== day.date.slice(5, 7)
                      ? new Date(`${day.date}T00:00:00`).toLocaleDateString("en", { month: "short", day: "numeric" })
                      : Number(day.date.slice(8, 10))}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-[#6B6A65]">Activity appears here once students start practising.</p>
          )}
        </div>

        {/* Needs attention */}
        <div className="institution-panel p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
            <h2 className="text-[17px] font-semibold text-[#0E0F12]">Hardest units</h2>
          </div>
          {needsAttention.length ? (
            <ol className="mt-4 divide-y-[1.5px] divide-[#F0F2F5]">
              {needsAttention.map((item) => {
                const tone = scoreTone(item.averageScore)
                return (
                  <li key={item.caseId} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[14px] font-semibold text-[#0E0F12]">{item.caseTitle}</p>
                      <span className={`shrink-0 text-[14px] font-semibold tabular-nums ${tone.text}`}>{Math.round(item.averageScore as number)}%</span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F0F2F5]">
                        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${item.averageScore}%` }} />
                      </div>
                      <span className="shrink-0 text-[12px] tabular-nums text-[#9B9A94]">{item.attempts} attempts</span>
                    </div>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="py-10 text-center text-sm text-[#6B6A65]">Shows up once scored attempts come in.</p>
          )}
          <Button asChild size="sm" variant="outline" className="mt-5 w-full"><Link href="/institution/reports/competency">Open competency report</Link></Button>
        </div>
      </section>

      {/* Students */}
      <section className="institution-panel mt-6 overflow-hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
          <h2 className="text-[17px] font-semibold text-[#0E0F12]">Students</h2>
          <p className="text-[13px] text-[#6B6A65]">Inactive and lowest-scoring first</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <thead>
              <tr className="border-y-[1.5px] border-[#F0F2F5] bg-[#F4F6FA] text-[12px] font-semibold text-[#6B6A65]">
                <th scope="col" className="px-5 py-2.5 sm:px-6">Student</th>
                <th scope="col" className="px-4 py-2.5">Assignments</th>
                <th scope="col" className="px-4 py-2.5 text-right">Attempts</th>
                <th scope="col" className="px-4 py-2.5">Average score</th>
                <th scope="col" className="px-5 py-2.5 text-right sm:px-6">Last active</th>
              </tr>
            </thead>
            <tbody className="divide-y-[1.5px] divide-[#F0F2F5]">
              {students.map((student) => {
                const tone = scoreTone(student.averageScore)
                const progress = student.assignmentsAssigned ? Math.round((student.assignmentsCompleted / student.assignmentsAssigned) * 100) : 0
                return (
                  <tr key={student.studentId} className="hover:bg-[#FAFBFD]">
                    <td className="px-5 py-3.5 sm:px-6">
                      <p className="font-semibold text-[#0E0F12]">{student.name}</p>
                      <p className="text-[12px] text-[#9B9A94]">{student.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#F0F2F5]"><div className="h-full rounded-full bg-[#0066FF]" style={{ width: `${progress}%` }} /></div>
                        <span className="tabular-nums text-[#4A4A48]">{student.assignmentsCompleted}/{student.assignmentsAssigned}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-[#4A4A48]">{student.attempts}</td>
                    <td className="px-4 py-3.5">
                      <span className={`font-semibold tabular-nums ${tone.text}`}>{student.averageScore === null ? "Not scored" : `${Math.round(student.averageScore)}%`}</span>
                    </td>
                    <td className={`px-5 py-3.5 text-right sm:px-6 ${student.lastActive ? "text-[#6B6A65]" : "font-medium text-[#B45309]"}`}>{relativeDay(student.lastActive)}</td>
                  </tr>
                )
              })}
              {!students.length ? <tr><td colSpan={5} className="px-6 py-12 text-center text-sm text-[#6B6A65]">No students in this class yet. Invite students from the Students page.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
