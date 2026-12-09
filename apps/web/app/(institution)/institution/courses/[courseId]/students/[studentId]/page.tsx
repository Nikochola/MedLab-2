import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr"

import { requireStarterPortalContext } from "@/server/institution"
import { getStudentProfile } from "@/server/institution/educatorHome"
import { supabaseAdmin } from "@/server/supabaseAdmin"
import { UserAvatar } from "@/components/ui/user-avatar"

// One student in one class: how they are doing, by competency, assignment and attempt.

function scoreTone(score: number | null) {
  if (score === null) return "text-[#8a8881]"
  if (score < 65) return "text-[#B42318]"
  if (score < 75) return "text-[#B45309]"
  return "text-[#15803D]"
}

function barTone(score: number | null) {
  if (score === null) return "#DADCE1"
  if (score < 65) return "#E5484D"
  if (score < 75) return "#F59E0B"
  return "#0066FF"
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

function relative(iso: string | null) {
  if (!iso) return "Not yet"
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  return `${days} days ago`
}

const STATUS: Record<string, { label: string; className: string }> = {
  done: { label: "Finished", className: "bg-[#ECFDF3] text-[#15803D]" },
  started: { label: "Started", className: "bg-[#EEF3FF] text-[#0047CC]" },
  "not-started": { label: "Not started", className: "bg-[#F4F4F2] text-[#6B6A65]" },
  late: { label: "Late", className: "bg-[#FFF4E5] text-[#B45309]" },
}

export default async function StudentPage({ params }: { params: { courseId: string; studentId: string } }) {
  const { context } = await requireStarterPortalContext(`/institution/courses/${params.courseId}/students/${params.studentId}`)
  const student = await getStudentProfile(context, params.courseId, params.studentId)
  if (!student) notFound()
  const { data: photo } = await supabaseAdmin.from("profiles").select("avatar_url").eq("id", student.userId).maybeSingle()

  const change = student.firstScore !== null && student.recentScore !== null ? student.recentScore - student.firstScore : null
  const weakest = student.competencies.filter((item) => item.score !== null).sort((a, b) => (a.score as number) - (b.score as number))[0]

  const stats = [
    { label: "Average score", value: student.averageScore === null ? "None yet" : `${Math.round(student.averageScore)}%`, tone: scoreTone(student.averageScore) },
    { label: "Since their first cases", value: change === null ? "Too early" : `${change > 0 ? "+" : ""}${change} pts`, tone: change === null ? "text-[#8a8881]" : change >= 0 ? "text-[#15803D]" : "text-[#B42318]" },
    { label: "Cases finished", value: String(student.attempts), tone: "text-[#0e0f12]" },
    { label: "Time practising", value: student.minutes >= 60 ? `${Math.floor(student.minutes / 60)} h ${student.minutes % 60} min` : `${student.minutes} min`, tone: "text-[#0e0f12]" },
  ]

  return (
    <div>
      <Link href={`/institution/courses/${params.courseId}/students`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#77746d] hover:text-[#0E0F12]"><ArrowLeft size={15} /> All students</Link>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <UserAvatar url={photo?.avatar_url ? String(photo.avatar_url) : null} name={student.name} size={48} />
        <div className="min-w-0">
          <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0e0f12]">{student.name}</h2>
          <p className="text-sm text-[#8a8881]">{student.email}, last active {relative(student.lastActive).toLowerCase()}</p>
        </div>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="institution-stat-card">
            <p className="text-[13px] text-[#77746d]">{stat.label}</p>
            <p className={`mt-3 text-[28px] font-semibold tracking-[-0.03em] tabular-nums ${stat.tone}`}>{stat.value}</p>
          </article>
        ))}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="institution-panel overflow-hidden" aria-labelledby="competency-heading">
          <div className="border-b border-[#EFEDE7] px-5 py-4">
            <h3 id="competency-heading" className="text-base font-semibold text-[#0e0f12]">Clinical reasoning</h3>
            <p className="mt-0.5 text-[13px] text-[#8a8881]">{weakest ? `Weakest at ${weakest.label.toLowerCase()}.` : "Scores appear once they finish a case."}</p>
          </div>
          <ul className="divide-y divide-[#EFEDE7]">
            {student.competencies.map((item) => (
              <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_120px_48px] items-center gap-4 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#252521]">{item.label}</p>
                  <p className="text-xs text-[#8a8881]">{item.attempts ? `${item.attempts} scored ${item.attempts === 1 ? "case" : "cases"}` : "No cases yet"}</p>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F1F2F5]"><div className="h-full rounded-full" style={{ width: `${item.score ?? 0}%`, backgroundColor: barTone(item.score) }} /></div>
                <p className={`text-right text-sm font-semibold tabular-nums ${scoreTone(item.score)}`}>{item.score === null ? "None" : `${item.score}%`}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="institution-panel overflow-hidden" aria-labelledby="assignments-heading">
          <div className="border-b border-[#EFEDE7] px-5 py-4">
            <h3 id="assignments-heading" className="text-base font-semibold text-[#0e0f12]">Assignments</h3>
            <p className="mt-0.5 text-[13px] text-[#8a8881]">{student.assignments.filter((item) => item.status === "done").length} of {student.assignments.length} finished</p>
          </div>
          <ul className="divide-y divide-[#EFEDE7]">
            {student.assignments.map((item) => (
              <li key={item.id}>
                <Link href={`/institution/courses/${params.courseId}/assignments/${item.id}`} className="grid grid-cols-[minmax(0,1fr)_auto_48px] items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#FAFAF9]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#252521]">{item.title}</p>
                    <p className="text-xs text-[#8a8881]">{item.dueAt ? `Due ${shortDate(item.dueAt)}` : "No due date"}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[item.status].className}`}>{STATUS[item.status].label}</span>
                  <p className={`text-right text-sm font-semibold tabular-nums ${scoreTone(item.score)}`}>{item.score === null ? "" : `${item.score}%`}</p>
                </Link>
              </li>
            ))}
            {!student.assignments.length ? <li className="px-5 py-8 text-center text-sm text-[#8a8881]">No assignments in this class yet.</li> : null}
          </ul>
        </section>
      </div>

      <section className="institution-panel mt-6 overflow-hidden" aria-labelledby="history-heading">
        <div className="border-b border-[#EFEDE7] px-5 py-4">
          <h3 id="history-heading" className="text-base font-semibold text-[#0e0f12]">Every case</h3>
        </div>
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_90px_80px_64px] gap-4 border-b border-[#EFEDE7] bg-[#FAFAF9] px-5 py-2.5 text-xs font-medium text-[#77746d] md:grid">
          <span>Unit</span><span>Assignment</span><span>Date</span><span className="text-right">Time</span><span className="text-right">Score</span>
        </div>
        <ul className="divide-y divide-[#EFEDE7]">
          {student.history.map((item) => (
            <li key={item.id} className="grid gap-1 px-5 py-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_90px_80px_64px] md:items-center md:gap-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#252521]">{item.unitTitle}</p>
                <p className="text-xs text-[#8a8881]">{item.modality}</p>
              </div>
              <p className="truncate text-sm text-[#6B6A65]">{item.assignmentTitle || "Own practice"}</p>
              <p className="text-sm text-[#6B6A65]">{shortDate(item.createdAt)}</p>
              <p className="text-sm tabular-nums text-[#6B6A65] md:text-right">{item.durationSec ? `${Math.round(item.durationSec / 60)} min` : ""}</p>
              <p className={`text-sm font-semibold tabular-nums md:text-right ${scoreTone(item.score)}`}>{item.score === null ? "Done" : `${item.score}%`}</p>
            </li>
          ))}
          {!student.history.length ? <li className="px-5 py-8 text-center text-sm text-[#8a8881]">No cases finished yet.</li> : null}
        </ul>
      </section>
    </div>
  )
}
