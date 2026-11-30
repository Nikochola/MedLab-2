import Link from "next/link"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { CalendarRange, ChevronDown, Clock, Play, ScanSearch, Search, Stethoscope, Target, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { RhythmStrip } from "@/components/institution/library/RhythmStrip"
import {
  ALL_TRACKS,
  COMPETENCIES,
  COMPETENCY_MAP,
  CURRICULUM_CATALOG,
  SEMESTER_TEMPLATES,
  CATALOG_BY_ID,
  type CatalogUnit,
  type CompetencyId,
} from "@/lib/tracks/trackData"
import { ECG_CASE_PRESETS, ECG_SIMULATION_PRESETS } from "@/lib/tracks/trackCaseData"
import { applySemesterTemplate, listStarterCourses, requireStarterPortalContext } from "@/server/institution"

type LibrarySearchParams = { track?: string; level?: string; competency?: string; q?: string; error?: string }

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const

function ecgParamsFor(unitId: string) {
  return ECG_SIMULATION_PRESETS[unitId] || ECG_CASE_PRESETS[unitId]?.ecgParams || null
}

function hrefWith(current: LibrarySearchParams, patch: Partial<LibrarySearchParams>) {
  const next = { ...current, ...patch, error: undefined }
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(next)) if (value) query.set(key, value)
  const text = query.toString()
  return `/institution/library${text ? `?${text}` : ""}`
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

// ─── Pieces ───────────────────────────────────────────────────────────────────

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border-[1.5px] px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] focus-visible:ring-offset-2 ${
        active ? "border-[#C7D9FF] bg-[#EEF3FF] text-[#0066FF]" : "border-[#E8E6DF] bg-white text-[#6B6A65] hover:border-[#D3D8E2] hover:text-[#0E0F12]"
      }`}
    >
      {children}
    </Link>
  )
}

function UnitThumb({ unit }: { unit: CatalogUnit }) {
  const params = unit.modality === "ECG" ? ecgParamsFor(unit.id) : null
  if (params) {
    return (
      <div className="h-16 w-full overflow-hidden rounded-[10px] border-[1.5px] border-[#F4C9D1] sm:w-[220px]">
        <RhythmStrip params={params} label={`Lead II rhythm strip for ${unit.title}`} />
      </div>
    )
  }
  return (
    <div className="flex h-16 w-full items-center justify-center gap-2 rounded-[10px] bg-[#16181D] text-[12px] font-medium text-white/60 sm:w-[220px]">
      {unit.modality === "ECG" ? <Stethoscope className="h-4 w-4" /> : <ScanSearch className="h-4 w-4" />}
      {unit.modality === "ECG" ? "Generated on start" : "Chest radiograph"}
    </div>
  )
}

function UnitRow({ unit }: { unit: CatalogUnit }) {
  const assignable = unit.status === "live"
  return (
    <li className="rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white transition-colors hover:border-[#D3D8E2]">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-col gap-4 rounded-[16px] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] sm:flex-row sm:items-center sm:gap-5 sm:p-5 [&::-webkit-details-marker]:hidden">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F4F6FA] text-[15px] font-semibold tabular-nums text-[#0E0F12]" aria-label={`Unit ${unit.number}`}>
            {unit.number}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-[#0E0F12]">{unit.title}</h3>
              {unit.status === "coming-soon" ? <span className="shrink-0 rounded-full bg-[#FFF4E5] px-2 py-0.5 text-[11px] font-semibold text-[#A15C00]">Coming soon</span> : null}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#6B6A65]">
              <span className="inline-flex items-center gap-1.5">
                {unit.type === "case" ? <Stethoscope className="h-3.5 w-3.5 text-[#9B9A94]" /> : <Play className="h-3.5 w-3.5 text-[#9B9A94]" />}
                {unit.type === "case" ? "Patient case" : "Guided simulation"}
              </span>
              <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#9B9A94]" />{unit.durationMin} min</span>
              <span>{unit.recommendedYear}</span>
            </div>
          </div>

          <UnitThumb unit={unit} />

          <ChevronDown className="hidden h-5 w-5 shrink-0 text-[#9B9A94] transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none sm:block" aria-hidden="true" />
        </summary>

        <div className="grid gap-5 border-t-[1.5px] border-[#F0F2F5] px-4 pb-5 pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5 sm:pl-[76px]">
          <div className="min-w-0">
            <p className="max-w-[68ch] text-[14px] leading-6 text-[#4A4A48]">{unit.description}</p>
            <h4 className="mt-4 text-[13px] font-semibold text-[#0E0F12]">By the end, students can</h4>
            <ul className="mt-2 space-y-1.5">
              {unit.objectives.map((objective) => (
                <li key={objective} className="flex gap-2.5 text-[14px] leading-6 text-[#353431]">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066FF]" aria-hidden="true" />
                  {objective}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {unit.competencies.map((competency) => (
                <span key={competency} className="inline-flex items-center gap-1 rounded-[7px] bg-[#F4F6FA] px-2 py-1 text-[12px] font-medium text-[#4A4A48]">
                  <Target className="h-3 w-3 text-[#0066FF]" />{COMPETENCY_MAP[competency].label}
                </span>
              ))}
            </div>
          </div>
          <div className="flex gap-2 sm:flex-col sm:items-stretch">
            {assignable ? (
              <Button asChild size="sm"><Link href={`/institution/assignments?caseIds=${encodeURIComponent(unit.id)}#new-assignment`}>Assign to a class</Link></Button>
            ) : null}
            <Button asChild size="sm" variant="outline"><Link href={`/learn/${unit.trackId}/${unit.id}`}>Try it yourself</Link></Button>
          </div>
        </div>
      </details>
    </li>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function InstitutionLibraryPage({ searchParams = {} }: { searchParams?: LibrarySearchParams }) {
  const { context } = await requireStarterPortalContext("/institution/library")
  const courses = await listStarterCourses(context)

  const track = ALL_TRACKS.find((item) => item.id === searchParams.track) || ALL_TRACKS[0]
  const level = LEVELS.find((item) => item === searchParams.level) || null
  const competency = COMPETENCIES.find((item) => item.id === searchParams.competency)?.id as CompetencyId | undefined
  const query = (searchParams.q || "").trim().toLowerCase()

  const units = CURRICULUM_CATALOG.filter((unit) => {
    if (unit.trackId !== track.id) return false
    if (level && unit.difficulty !== level) return false
    if (competency && !unit.competencies.includes(competency)) return false
    if (query && ![unit.title, unit.description, ...unit.objectives].join(" ").toLowerCase().includes(query)) return false
    return true
  })
  const filtered = Boolean(level || competency || query)
  const params: LibrarySearchParams = { track: track.id === ALL_TRACKS[0].id ? undefined : track.id, level: level || undefined, competency, q: searchParams.q }

  async function applyPlanAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/library")
    let target = "/institution/assignments?status=plan"
    try {
      await applySemesterTemplate({
        context: actionContext,
        courseId: String(formData.get("course_id") || ""),
        templateId: String(formData.get("template_id") || ""),
        startDate: String(formData.get("start_date") || ""),
      })
    } catch (error) {
      target = `/institution/library?error=${encodeURIComponent(error instanceof Error ? error.message : "The semester plan could not be applied")}`
    }
    revalidatePath("/institution/assignments")
    redirect(target)
  }

  return (
    <main>
      <header className="institution-page-header">
        <h1 className="institution-title" style={{ marginTop: 0 }}>Case library</h1>
        <form method="get" className="relative w-full sm:w-[320px]" role="search">
          {params.track ? <input type="hidden" name="track" value={params.track} /> : null}
          {level ? <input type="hidden" name="level" value={level} /> : null}
          {competency ? <input type="hidden" name="competency" value={competency} /> : null}
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B9A94]" aria-hidden="true" />
          <label htmlFor="library-search" className="sr-only">Search units and objectives</label>
          <input id="library-search" name="q" defaultValue={searchParams.q || ""} placeholder="Search units and objectives" className="institution-input h-11 pl-10" />
        </form>
      </header>

      {searchParams.error ? <div className="mb-6 rounded-[12px] border-[1.5px] border-[#F1C4C4] bg-[#FDF0F0] px-4 py-3 text-sm font-medium text-[#A23030]">{searchParams.error}</div> : null}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Units">
          {/* Track switch */}
          <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-[#F4F6FA] p-1" role="tablist" aria-label="Track">
            {ALL_TRACKS.map((item) => {
              const active = item.id === track.id
              return (
                <Link
                  key={item.id}
                  href={hrefWith(params, { track: item.id === ALL_TRACKS[0].id ? undefined : item.id, level: undefined, competency: undefined })}
                  scroll={false}
                  role="tab"
                  aria-selected={active}
                  className={`flex items-center justify-center gap-2 rounded-[9px] px-4 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] ${active ? "bg-white text-[#0E0F12] shadow-[0_0_0_1.5px_#E3E8F0]" : "text-[#6B6A65] hover:text-[#0E0F12]"}`}
                >
                  {item.modality === "ECG" ? <Stethoscope className="h-4 w-4" /> : <ScanSearch className="h-4 w-4" />}
                  <span className="truncate"><span className="sm:hidden">{item.modality === "ECG" ? "ECG" : "Chest X-ray"}</span><span className="hidden sm:inline">{item.title}</span></span>
                  <span className={`tabular-nums ${active ? "text-[#0066FF]" : "text-[#9B9A94]"}`}>{item.units.length}</span>
                </Link>
              )
            })}
          </div>

          {/* Filters */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Chip href={hrefWith(params, { level: undefined })} active={!level}>All levels</Chip>
            {LEVELS.map((item) => <Chip key={item} href={hrefWith(params, { level: item })} active={level === item}>{item}</Chip>)}
            <span className="mx-1 hidden h-6 w-px bg-[#E8E6DF] sm:block" aria-hidden="true" />
            {COMPETENCIES.map((item) => (
              <Chip key={item.id} href={hrefWith(params, { competency: competency === item.id ? undefined : item.id })} active={competency === item.id}>
                {item.label}
                {competency === item.id ? <X className="h-3.5 w-3.5" aria-label="Remove filter" /> : null}
              </Chip>
            ))}
          </div>

          {/* Units, grouped by level */}
          <div className="mt-8 space-y-9">
            {LEVELS.filter((item) => !level || item === level).map((group) => {
              const groupUnits = units.filter((unit) => unit.difficulty === group)
              if (!groupUnits.length) return null
              return (
                <div key={group}>
                  <h2 className="mb-3 flex items-baseline gap-2 text-[15px] font-semibold text-[#0E0F12]">
                    {group}
                    <span className="text-[13px] font-medium text-[#9B9A94]">{groupUnits.length} {groupUnits.length === 1 ? "unit" : "units"}</span>
                  </h2>
                  <ol className="space-y-2.5">
                    {groupUnits.map((unit) => <UnitRow key={unit.id} unit={unit} />)}
                  </ol>
                </div>
              )
            })}
            {!units.length ? (
              <div className="rounded-[16px] border-[1.5px] border-dashed border-[#D3D8E2] px-6 py-14 text-center">
                <p className="text-[15px] font-semibold text-[#0E0F12]">No units match these filters</p>
                <p className="mt-1 text-sm text-[#6B6A65]">Try another level or competency, or clear the search.</p>
                <Button asChild size="sm" variant="outline" className="mt-5"><Link href={hrefWith({ track: params.track }, {})}>Clear filters</Link></Button>
              </div>
            ) : null}
            {filtered && units.length ? (
              <p className="text-sm text-[#6B6A65]">Showing {units.length} of {track.units.length} units. <Link href={hrefWith({ track: params.track }, {})} className="font-semibold text-[#0066FF] hover:underline">Clear filters</Link></p>
            ) : null}
          </div>
        </section>

        {/* Semester plans */}
        <aside className="h-fit xl:sticky xl:top-0" aria-labelledby="plans-heading">
          <div className="flex items-center gap-2.5">
            <CalendarRange className="h-5 w-5 text-[#0066FF]" aria-hidden="true" />
            <h2 id="plans-heading" className="text-[17px] font-semibold text-[#0E0F12]">Semester plans</h2>
          </div>
          <p className="mt-1.5 text-[14px] leading-6 text-[#6B6A65]">Applying a plan creates one assignment per week, each with its own deadline.</p>

          <div className="mt-4 space-y-3">
            {SEMESTER_TEMPLATES.map((template) => (
              <details key={template.id} className="group rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white open:border-[#C7D9FF]">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-[16px] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold leading-snug text-[#0E0F12]">{template.title}</h3>
                    <p className="mt-1 text-[13px] text-[#6B6A65]">{template.audience} students, {template.weeks.length} weeks</p>
                  </div>
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[#9B9A94] transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <div className="border-t-[1.5px] border-[#F0F2F5] px-4 pb-4 pt-3">
                  <ol className="space-y-1.5">
                    {template.weeks.map((week) => {
                      const live = week.unitIds.some((unitId) => CATALOG_BY_ID.get(unitId)?.status === "live")
                      return (
                        <li key={week.week} className="flex gap-3 text-[13px] leading-5">
                          <span className={`w-[52px] shrink-0 font-semibold tabular-nums ${live ? "text-[#0066FF]" : "text-[#9B9A94]"}`}>Week {week.week}</span>
                          <span className={live ? "text-[#353431]" : "text-[#9B9A94]"}>{week.title}{live ? "" : " (coming soon, skipped)"}</span>
                        </li>
                      )
                    })}
                  </ol>
                  <form action={applyPlanAction} className="mt-4 space-y-2.5">
                    <input type="hidden" name="template_id" value={template.id} />
                    <label className="block">
                      <span className="mb-1 block text-[12px] font-semibold text-[#4A4A48]">Class</span>
                      <select name="course_id" required defaultValue="" className="institution-input h-10 text-[14px]">
                        <option value="" disabled>Choose a class</option>
                        {courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[12px] font-semibold text-[#4A4A48]">First week starts</span>
                      <input name="start_date" type="date" required defaultValue={todayIso()} className="institution-input h-10 text-[14px]" />
                    </label>
                    <Button type="submit" size="sm" className="w-full" disabled={!courses.length}>Apply plan</Button>
                    {!courses.length ? <p className="text-[12px] text-[#6B6A65]">Create a class first, then apply a plan to it.</p> : null}
                  </form>
                </div>
              </details>
            ))}
          </div>
        </aside>
      </div>
    </main>
  )
}
