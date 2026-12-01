import Link from "next/link"

import { FreePracticeSwitch } from "@/components/institution/classwork/FreePracticeSwitch"
import { CATALOG_BY_ID, getSemesterTemplate } from "@/lib/tracks/trackData"
import { requireStarterPortalContext } from "@/server/institution"
import { getClassCurriculum } from "@/server/institution/classWork"

// What this class covers. Administrators choose it in the case library; educators assign from it.
export default async function ClassCurriculumPage({ params }: { params: { courseId: string } }) {
  const { context } = await requireStarterPortalContext(`/institution/courses/${params.courseId}/curriculum`)
  const isAdmin = context.membership.role === "INSTITUTION_ADMIN"
  const { available, curriculum, unitIds } = await getClassCurriculum(params.courseId)

  if (!available) {
    return <p className="rounded-[14px] bg-[#F4F6FA] px-5 py-4 text-sm text-[#6B6A65]">Class curricula need the latest database update.</p>
  }

  const plan = curriculum?.planId ? getSemesterTemplate(curriculum.planId) : null
  const planUnits = new Set(plan?.weeks.flatMap((week) => week.unitIds) || [])
  const extra = unitIds.filter((id) => !planUnits.has(id))
  const title = (id: string) => CATALOG_BY_ID.get(id)?.title || "Custom case"
  const status = (id: string) => (CATALOG_BY_ID.get(id)?.status === "live" ? null : "Coming soon")

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-[#0E0F12]">{unitIds.length ? `${unitIds.length} ${unitIds.length === 1 ? "unit" : "units"}` : "No curriculum yet"}</h2>
          <p className="mt-0.5 text-sm text-[#77746d]">
            {unitIds.length ? "Educators assign from these units." : isAdmin ? "Choose a semester plan or units in the case library." : "Until your administrator sets one, you can assign any unit."}
          </p>
        </div>
        {isAdmin ? <Link href={`/institution/library?courseId=${params.courseId}`} className="institution-button-primary">{unitIds.length ? "Edit in the case library" : "Choose in the case library"}</Link> : null}
      </div>

      {plan ? (
        <section>
          <h3 className="text-sm font-semibold text-[#4A4A48]">{plan.title}</h3>
          <ol className="mt-2 divide-y divide-[#EFEDE7] overflow-hidden rounded-[14px] border-[1.5px] border-[#E8E6DF]">
            {plan.weeks.map((week) => (
              <li key={week.week} className="grid gap-1 px-5 py-3 sm:grid-cols-[80px_minmax(0,1fr)]">
                <span className="text-sm font-medium text-[#0066FF]">Week {week.week}</span>
                <div>
                  <p className="text-sm font-medium text-[#0E0F12]">{week.title}</p>
                  <p className="mt-0.5 text-xs text-[#8a8881]">{week.unitIds.map((id) => `${title(id)}${status(id) ? " (coming soon)" : ""}`).join(", ")}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {extra.length ? (
        <section>
          <h3 className="text-sm font-semibold text-[#4A4A48]">{plan ? "Also covered" : "Units"}</h3>
          <ul className="mt-2 divide-y divide-[#EFEDE7] overflow-hidden rounded-[14px] border-[1.5px] border-[#E8E6DF]">
            {extra.map((id) => (
              <li key={id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <span className="text-[#0E0F12]">{title(id)}</span>
                {status(id) ? <span className="text-xs text-[#8a8881]">{status(id)}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {isAdmin ? <FreePracticeSwitch courseId={params.courseId} enabled={curriculum?.freePractice !== false} /> : (
        <p className="text-sm text-[#6B6A65]">{curriculum?.freePractice === false ? "Students practise only this curriculum and their assignments." : "Students can also practise any other unit in MedLab."}</p>
      )}
    </div>
  )
}
