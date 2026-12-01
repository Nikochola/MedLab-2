import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { LibraryBrowser, type LibraryPlan, type LibraryUnit } from "@/components/institution/library/LibraryBrowser"
import { RhythmStrip } from "@/components/institution/library/RhythmStrip"
import {
  ALL_TRACKS,
  CATALOG_BY_ID,
  COMPETENCIES,
  COMPETENCY_MAP,
  CURRICULUM_CATALOG,
  SEMESTER_TEMPLATES,
  XRAY_FILMS_PER_UNIT,
  type CatalogUnit,
} from "@/lib/tracks/trackData"
import { ECG_CASE_PRESETS, ECG_SIMULATION_PRESETS } from "@/lib/tracks/trackCaseData"
import { applySemesterTemplate, listStarterCourses, requireStarterPortalContext } from "@/server/institution"
import { getInstitutionCurricula } from "@/server/institution/classWork"

// The same wording as the public Curriculum page: units are pools of cases, not single exercises.
function practiceFor(unit: CatalogUnit) {
  if (unit.modality === "ECG") return unit.type === "case" ? "New tracing every case" : "Unlimited tracings"
  const films = XRAY_FILMS_PER_UNIT[unit.id]
  return films ? `${films} reviewed films` : "Films in review"
}

function previewFor(unit: CatalogUnit) {
  if (unit.modality !== "ECG") return null
  const params = ECG_SIMULATION_PRESETS[unit.id] || ECG_CASE_PRESETS[unit.id]?.ecgParams
  return params ? (
    <div className="h-20 border-[1.5px] border-[#F4C9D1]">
      <RhythmStrip params={params} label={`Lead II rhythm strip for ${unit.title}`} />
    </div>
  ) : null
}

export default async function InstitutionLibraryPage({ searchParams = {} }: { searchParams?: { courseId?: string; error?: string } }) {
  const { context } = await requireStarterPortalContext("/institution/library")
  const isAdmin = context.membership.role === "INSTITUTION_ADMIN"
  const [courses, curricula] = await Promise.all([listStarterCourses(context), isAdmin ? getInstitutionCurricula(context) : Promise.resolve(undefined)])

  async function applyPlanAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/library")
    const courseId = String(formData.get("course_id") || "")
    let target = `/institution/assignments?status=plan${courseId ? `&courseId=${courseId}` : ""}`
    try {
      await applySemesterTemplate({
        context: actionContext,
        courseId,
        templateId: String(formData.get("template_id") || ""),
        startDate: String(formData.get("start_date") || ""),
      })
    } catch (error) {
      target = `/institution/library?error=${encodeURIComponent(error instanceof Error ? error.message : "The semester plan could not be applied")}${courseId ? `&courseId=${courseId}` : ""}`
    }
    revalidatePath("/institution/assignments")
    redirect(target)
  }

  const units: LibraryUnit[] = CURRICULUM_CATALOG.map((unit) => ({
    id: unit.id,
    number: unit.number,
    title: unit.title,
    description: unit.description,
    type: unit.type,
    difficulty: unit.difficulty,
    recommendedYear: unit.recommendedYear,
    trackId: unit.trackId,
    modality: unit.modality,
    objectives: unit.objectives,
    competencies: unit.competencies.map((id) => ({ id, label: COMPETENCY_MAP[id].label })),
    live: unit.status === "live",
    practice: practiceFor(unit),
  }))

  const plans: LibraryPlan[] = SEMESTER_TEMPLATES.map((template) => ({
    id: template.id,
    title: template.title,
    summary: template.summary,
    audience: template.audience,
    trackId: CATALOG_BY_ID.get(template.weeks[0]?.unitIds[0] || "")?.trackId || "",
    weeks: template.weeks.map((week) => ({
      week: week.week,
      title: week.title,
      unitIds: week.unitIds,
      live: week.unitIds.some((unitId) => CATALOG_BY_ID.get(unitId)?.status === "live"),
    })),
  }))

  const previews = Object.fromEntries(CURRICULUM_CATALOG.map((unit) => [unit.id, previewFor(unit)]).filter(([, node]) => node))
  const initialCourseId = courses.some((course) => course.id === searchParams.courseId) ? String(searchParams.courseId) : courses.length === 1 ? courses[0].id : ""

  return (
    <main>
      <header className="institution-page-header">
        <h1 className="institution-title" style={{ marginTop: 0 }}>Case library</h1>
      </header>
      <LibraryBrowser
        tracks={ALL_TRACKS.map((track) => ({ id: track.id, title: track.title, modality: track.modality }))}
        units={units}
        plans={plans}
        competencies={COMPETENCIES.map((item) => ({ id: item.id, label: item.label }))}
        courses={courses.map((course) => ({ id: course.id, name: course.name, studentCount: course.studentCount }))}
        previews={previews}
        applyPlanAction={applyPlanAction}
        isAdmin={isAdmin}
        curricula={curricula}
        initialCourseId={initialCourseId}
        error={searchParams.error}
      />
    </main>
  )
}
