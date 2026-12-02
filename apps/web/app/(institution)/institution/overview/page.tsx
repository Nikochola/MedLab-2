import Link from "next/link"
import { ArrowRight, BarChart3, ClipboardList, Clock3, GraduationCap, UserRoundCheck, UsersRound } from "lucide-react"

import { getStarterOverview, requireStarterPortalContext } from "@/server/institution"
import { listDueSoon } from "@/server/institution/classWork"
import { getEducatorWeek } from "@/server/institution/educatorHome"
import { EducatorHome } from "@/components/institution/EducatorHome"

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value))
}

export default async function InstitutionOverviewPage() {
  const { context, sessionWithRole } = await requireStarterPortalContext("/institution/overview")
  const fullName = sessionWithRole.session.user.name?.trim() || ""
  // "Dr. Elena Vasquez" → "Elena"; fall back to the role when no name is set.
  const firstName = fullName.replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, "").split(/\s+/)[0] || (context.membership.role === "INSTITUTION_ADMIN" ? "Administrator" : "Educator")

  // Educators get a home built around their week of teaching, not the institution.
  if (context.membership.role === "EDUCATOR") {
    return <EducatorHome firstName={firstName} week={await getEducatorWeek(context)} />
  }

  const [overview, dueSoon] = await Promise.all([getStarterOverview(context), listDueSoon(context)])

  const stats = [
    { label: "Active students", value: overview.studentCount, detail: "Across your visible classes", icon: UsersRound },
    { label: "Educators", value: overview.educatorCount, detail: "Active teaching staff", icon: UserRoundCheck },
    { label: "Attempts · 30 days", value: overview.totalAttempts, detail: "Completed case activity", icon: BarChart3 },
    { label: "Average score", value: overview.averageScore === null ? "—" : `${overview.averageScore}%`, detail: "Scored attempts", icon: GraduationCap }
  ]

  const isAdmin = context.membership.role === "INSTITUTION_ADMIN"

  return (
    <main>
      <header className="institution-page-header">
        <div>
          <h1 className="institution-title" style={{ marginTop: 0 }}>Welcome back, {firstName}</h1>
          
        </div>

      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <article key={stat.label} className="institution-stat-card">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold text-[#77746d]">{stat.label}</p>
                <Icon className="h-4 w-4 text-[#0066ff]" />
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[#0e0f12]">{stat.value}</p>
              
            </article>
          )
        })}
      </section>

      {dueSoon.length ? (
        <section className="mt-6 overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]" aria-labelledby="due-heading">
          <div className="flex items-baseline justify-between gap-3 border-b border-[#EFEDE7] px-5 py-4">
            <h2 id="due-heading" className="text-base font-semibold text-[#0e0f12]">Due this week</h2>
            <p className="text-xs text-[#8a8881]">Across all your classes</p>
          </div>
          <ul className="divide-y divide-[#EFEDE7]">
            {dueSoon.map((item) => {
              const pct = item.assignedCount ? Math.round((item.completedCount / item.assignedCount) * 100) : 0
              const due = new Date(item.dueAt as string)
              const overdue = due.getTime() < Date.now()
              return (
                <li key={item.id}>
                  <Link href={`/institution/courses/${item.courseId}/assignments/${item.id}`} className="grid gap-2 px-5 py-3.5 transition-colors hover:bg-[#FAFAF9] md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1.2fr)] md:items-center md:gap-6">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#252521]">{item.title}</p>
                      <p className="truncate text-xs text-[#8a8881]">{item.courseName}</p>
                    </div>
                    <p className={`text-sm ${overdue ? "text-[#B45309]" : "text-[#4A4A48]"}`}>{overdue ? "Was due " : "Due "}{due.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</p>
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F2F5]"><div className="h-full rounded-full bg-[#0066FF]" style={{ width: `${pct}%` }} /></div>
                      <span className="w-24 shrink-0 text-right text-xs tabular-nums text-[#65635d]">{item.completedCount} of {item.assignedCount} done</span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)]">
        <div className="institution-panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#e8e6df] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#0e0f12]">Recent student activity</h2>
            </div>
            <Link href="/institution/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066ff]">
              Full analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {overview.recentAttempts.length ? (
            <div className="divide-y divide-[#efede7]">
              {overview.recentAttempts.map((attempt) => (
                <div key={attempt.id} className="grid items-center gap-3 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_140px_100px]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#252521]">{attempt.studentName || "Student"}</p>
                    <p className="mt-0.5 truncate text-xs text-[#8a8881]">{attempt.caseTitle}</p>
                  </div>
                  <p className="text-xs text-[#696761]">{formatDate(attempt.createdAt)}</p>
                  <p className="text-right text-sm font-semibold text-[#0e0f12]">{attempt.score === null ? "Completed" : `${attempt.score}%`}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <Clock3 className="mx-auto h-6 w-6 text-[#aaa79f]" />
              <p className="mt-3 text-sm font-semibold text-[#4f4d47]">No recorded attempts yet</p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#8a8881]">Each case a student finishes appears here, with their score.</p>
              <Link href="/institution/courses" className="institution-button-secondary mt-4 h-9 px-3 text-xs">Open a class</Link>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="institution-panel p-5">
            <h2 className="text-base font-semibold text-[#0e0f12]">Classes</h2>
            <div className="mt-4 space-y-2">
              {overview.courses.slice(0, 4).map((course) => (
                <Link key={course.id} href={`/institution/courses/${course.id}`} className="flex items-center justify-between rounded-[10px] border border-[#E3E8F0] bg-white px-3.5 py-3 transition hover:border-[#b9cfff]">
                  <div>
                    <p className="text-sm font-semibold text-[#252521]">{course.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#8a8881]">{course.studentCount} {course.studentCount === 1 ? "student" : "students"}, {course.educatorCount} {course.educatorCount === 1 ? "educator" : "educators"}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#77746d]" />
                </Link>
              ))}
              {!overview.courses.length ? <div className="py-5 text-center"><p className="text-xs text-[#8a8881]">No classes yet.</p>{isAdmin ? <Link href="/institution/courses" className="institution-button-secondary mt-3 h-9 px-3 text-xs">Create a class</Link> : null}</div> : null}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
