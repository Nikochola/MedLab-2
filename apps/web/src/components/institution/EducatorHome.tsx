// The educator's home: the week in their classes, not the institution. What is due and who has done
// it, who needs a look, which units the students find hardest, and the next week of the plan to set.

import Link from "next/link"
import { ArrowRight, CalendarBlank, CheckCircle, Clock, Plus, WarningCircle } from "@phosphor-icons/react/dist/ssr"

import type { EducatorWeek } from "@/server/institution/educatorHome"

function dueLabel(iso: string) {
  const due = new Date(iso)
  const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000)
  const date = due.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
  if (days < 0) return { text: `Was due ${date}`, late: true }
  if (days === 0) return { text: "Due today", late: false }
  if (days === 1) return { text: "Due tomorrow", late: false }
  return { text: `Due ${date}, in ${days} days`, late: false }
}

function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  return `${days} days ago`
}

function scoreTone(score: number | null) {
  if (score === null) return "text-[#8a8881]"
  if (score < 65) return "text-[#B42318]"
  if (score < 75) return "text-[#B45309]"
  return "text-[#15803D]"
}

function Initial({ name }: { name: string }) {
  return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F4F9] text-[13px] font-semibold text-[#4A4A48]">{name.slice(0, 1).toUpperCase()}</span>
}

function studentHref(courseId: string, userId: string) {
  return `/institution/courses/${courseId}/students/${userId}`
}

function Summary({ week }: { week: EducatorWeek }) {
  const first = week.thisWeek[0]
  if (!first) return <>Nothing is due this week{week.upNext[0] ? `. ${week.upNext[0].courseName} is ready for week ${week.upNext[0].week}.` : "."}</>
  const due = dueLabel(first.dueAt).text.replace(/^Due /, "due ").replace(/^Was due /, "was due ")
  const waiting = first.notStarted.length
  return (
    <>
      {first.title.replace(/^Week (\d+):.*/, "Week $1")} is {due}. {first.done} of {first.total} students have finished
      {waiting ? `, and ${waiting} ${waiting === 1 ? "hasn't" : "haven't"} started yet.` : "."}
    </>
  )
}

export function EducatorHome({ firstName, week }: { firstName: string; week: EducatorWeek }) {
  return (
    <main>
      <header>
        <h1 className="institution-title" style={{ marginTop: 0 }}>Welcome back, {firstName}</h1>
        <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-[#6B6A65]"><Summary week={week} /></p>
      </header>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Due this week */}
          <section className="institution-panel overflow-hidden" aria-labelledby="due-heading">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#EFEDE7] px-5 py-4">
              <h2 id="due-heading" className="text-base font-semibold text-[#0e0f12]">Due this week</h2>
              <Link href="/institution/courses" className="text-xs font-semibold text-[#0066FF] hover:underline">All classes</Link>
            </div>
            {week.thisWeek.length ? (
              <ul className="divide-y divide-[#EFEDE7]">
                {week.thisWeek.map((item) => {
                  const due = dueLabel(item.dueAt)
                  const donePct = item.total ? (item.done / item.total) * 100 : 0
                  const startedPct = item.total ? (item.started / item.total) * 100 : 0
                  return (
                    <li key={item.id} className="px-5 py-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link href={`/institution/courses/${item.courseId}/assignments/${item.id}`} className="text-[17px] font-semibold tracking-[-0.01em] text-[#0e0f12] hover:text-[#0066FF]">{item.title}</Link>
                          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#77746d]">
                            <CalendarBlank size={14} />
                            <span className="truncate">{item.courseName},</span>
                            <span className={due.late ? "text-[#B45309]" : undefined}>{due.text.charAt(0).toLowerCase() + due.text.slice(1)}</span>
                          </p>
                        </div>
                        {item.averageScore !== null ? (
                          <p className="text-right text-[13px] text-[#77746d]"><span className={`text-[17px] font-semibold tabular-nums ${scoreTone(item.averageScore)}`}>{item.averageScore}%</span><br />average so far</p>
                        ) : null}
                      </div>

                      <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-[#F1F2F5]" role="img" aria-label={`${item.done} finished, ${item.started} started, ${item.notStarted.length} not started`}>
                        <div className="h-full bg-[#0066FF]" style={{ width: `${donePct}%` }} />
                        <div className="h-full bg-[#9DBEFF]" style={{ width: `${startedPct}%` }} />
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[#4A4A48]">
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#0066FF]" />{item.done} finished</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#9DBEFF]" />{item.started} started</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#DADCE1]" />{item.notStarted.length} not started</span>
                      </div>

                      {item.notStarted.length ? (
                        <div className="mt-4 rounded-[12px] bg-[#F7F8FA] px-4 py-3">
                          <p className="text-[13px] font-medium text-[#4A4A48]">Not started yet</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {item.notStarted.map((student) => (
                              <Link key={student.userId} href={studentHref(item.courseId, student.userId)} className="inline-flex items-center gap-2 rounded-full border border-[#E3E6EB] bg-white py-1 pl-1 pr-3 text-[13px] font-medium text-[#252521] hover:border-[#B9CFFF]">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F4F9] text-[11px] font-semibold text-[#4A4A48]">{student.name.slice(0, 1)}</span>
                                {student.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="px-5 py-10 text-center">
                <CheckCircle size={24} className="mx-auto text-[#AAA79F]" />
                <p className="mt-2 text-sm font-semibold text-[#4f4d47]">Nothing due this week</p>
                <p className="mt-1 text-xs text-[#8a8881]">Set the next week of your plan when you are ready.</p>
              </div>
            )}
          </section>

          {/* Where students struggle */}
          {week.hardUnits.length ? (
            <section className="institution-panel overflow-hidden" aria-labelledby="struggle-heading">
              <div className="border-b border-[#EFEDE7] px-5 py-4">
                <h2 id="struggle-heading" className="text-base font-semibold text-[#0e0f12]">Where your students struggle</h2>
                <p className="mt-0.5 text-[13px] text-[#8a8881]">The lowest-scoring units across your classes. Worth a few minutes in your next tutorial.</p>
              </div>
              <ul className="divide-y divide-[#EFEDE7]">
                {week.hardUnits.map((unit) => (
                  <li key={unit.unitId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#252521]">{unit.title}</p>
                      <p className="mt-0.5 truncate text-xs text-[#8a8881]">{unit.competencies.join(", ")}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[15px] font-semibold tabular-nums text-[#0e0f12]">{unit.averageScore}%</p>
                      <p className="text-xs text-[#8a8881]">{unit.students} students, {unit.attempts} attempts</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="min-w-0 space-y-6">
          {/* Needs a look */}
          <section className="institution-panel overflow-hidden" aria-labelledby="look-heading">
            <div className="border-b border-[#EFEDE7] px-5 py-4">
              <h2 id="look-heading" className="text-base font-semibold text-[#0e0f12]">Needs a look</h2>
            </div>
            {week.needsLook.length ? (
              <ul className="divide-y divide-[#EFEDE7]">
                {week.needsLook.map((student) => (
                  <li key={student.userId}>
                    <Link href={studentHref(student.courseId, student.userId)} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-[#FAFAF9]">
                      <Initial name={student.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#252521]">{student.name}</p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#B45309]"><WarningCircle size={13} weight="fill" />{student.reason}</p>
                      </div>
                      <ArrowRight size={15} className="shrink-0 text-[#AAA79F]" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-[#8a8881]">Everyone is on track.</p>
            )}
          </section>

          {/* Up next */}
          {week.upNext.map((next) => (
            <section key={next.courseId} className="institution-panel p-5" aria-label={`Up next for ${next.courseName}`}>
              <p className="text-[13px] text-[#8a8881]">Up next in {next.courseName}</p>
              <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-[#0e0f12]">Week {next.week}: {next.title}</h2>
              <p className="mt-0.5 text-xs text-[#8a8881]">{next.planTitle}, week {next.week} of {next.weeks}</p>
              <ul className="mt-4 space-y-2">
                {next.unitTitles.map((title) => (
                  <li key={title} className="flex items-center gap-2.5 text-sm text-[#353431]"><span className="h-1.5 w-1.5 rounded-full bg-[#0066FF]" />{title}</li>
                ))}
              </ul>
              <Link href={`/institution/courses/${next.courseId}/assignments?new=${encodeURIComponent(next.unitIds.join(","))}`} className="institution-button-primary mt-5 w-full justify-center gap-2">
                <Plus size={16} weight="bold" /> Assign week {next.week}
              </Link>
            </section>
          ))}

          {/* Latest finished cases */}
          {week.recent.length ? (
            <section className="institution-panel overflow-hidden" aria-labelledby="recent-heading">
              <div className="border-b border-[#EFEDE7] px-5 py-4">
                <h2 id="recent-heading" className="text-base font-semibold text-[#0e0f12]">Just finished</h2>
              </div>
              <ul className="divide-y divide-[#EFEDE7]">
                {week.recent.map((attempt) => (
                  <li key={attempt.id}>
                    <Link href={studentHref(attempt.courseId, attempt.studentId)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-[#FAFAF9]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#252521]">{attempt.studentName}</p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#8a8881]"><Clock size={12} />{attempt.unitTitle}, {ago(attempt.createdAt).toLowerCase()}</p>
                      </div>
                      <span className={`text-sm font-semibold tabular-nums ${scoreTone(attempt.score)}`}>{attempt.score === null ? "Done" : `${attempt.score}%`}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  )
}
