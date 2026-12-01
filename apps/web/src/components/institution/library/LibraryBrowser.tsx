"use client"

// The faculty case library. Faculty pick a class once; every action then targets it.
// Two ways in: apply a whole semester plan, or pick units (one or several) and assign them.
// Filtering happens in the browser, so it's instant.

import { useEffect, useMemo, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useFormState, useFormStatus } from "react-dom"
import { ArrowRight, CalendarBlank, Check, MagnifyingGlass, Play, Stethoscope } from "@phosphor-icons/react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DatePicker } from "@/components/ui/form-controls"
import { Select } from "@/components/ui/picker"
import { ToastNotice } from "@/components/ui/toast-notice"
import { editCurriculumAction, type FormResult } from "@/server/actions/classWork"

export type LibraryUnit = {
  id: string
  number: number
  title: string
  description: string
  type: "simulation" | "case"
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  recommendedYear: string
  trackId: string
  modality: "ECG" | "X-Ray"
  objectives: string[]
  competencies: Array<{ id: string; label: string }>
  live: boolean
  practice: string
}

export type LibraryTrack = { id: string; title: string; modality: "ECG" | "X-Ray" }
export type LibraryPlan = {
  id: string
  title: string
  summary: string
  audience: string
  trackId: string
  weeks: Array<{ week: number; title: string; unitIds: string[]; live: boolean }>
}

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const

export function LibraryBrowser({
  tracks,
  units,
  plans,
  competencies,
  courses,
  previews,
  applyPlanAction,
  isAdmin = false,
  curricula,
  initialCourseId,
  error,
}: {
  tracks: LibraryTrack[]
  units: LibraryUnit[]
  plans: LibraryPlan[]
  competencies: Array<{ id: string; label: string }>
  courses: Array<{ id: string; name: string; studentCount: number }>
  previews: Record<string, ReactNode>
  applyPlanAction: (formData: FormData) => Promise<void>
  /** Administrators build a class's curriculum here; educators assign. */
  isAdmin?: boolean
  /** Each class's curriculum, for administrators. `available` is false before the database update. */
  curricula?: { available: boolean; byCourse: Record<string, { planId: string | null; unitIds: string[]; allUnitIds: string[]; freePractice: boolean }> }
  initialCourseId: string
  error?: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [courseId, setCourseId] = useState(initialCourseId)
  const [trackId, setTrackId] = useState(tracks[0]?.id || "")
  const [level, setLevel] = useState<string>("all")
  const [competency, setCompetency] = useState<string>("all")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<string[]>([])
  const [openUnit, setOpenUnit] = useState<LibraryUnit | null>(null)
  const [openPlan, setOpenPlan] = useState<LibraryPlan | null>(null)
  // A failed apply comes back as ?error=; close the modal so the message is visible.
  useEffect(() => { if (error) setOpenPlan(null) }, [error])

  // Keep the chosen class in the URL, so it survives a reload and can be linked to.
  useEffect(() => {
    const params = new URLSearchParams(searchParams?.toString())
    if (courseId) params.set("courseId", courseId)
    else params.delete("courseId")
    params.delete("error")
    router.replace(`/institution/library${params.toString() ? `?${params}` : ""}`, { scroll: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return units.filter((unit) => {
      if (unit.trackId !== trackId) return false
      if (level !== "all" && unit.difficulty !== level) return false
      if (competency !== "all" && !unit.competencies.some((c) => c.id === competency)) return false
      if (q && ![unit.title, unit.description, ...unit.objectives].join(" ").toLowerCase().includes(q)) return false
      return true
    })
  }, [units, trackId, level, competency, query])

  const course = courses.find((item) => item.id === courseId) || null
  const building = isAdmin && Boolean(course) && Boolean(curricula?.available)
  const current = building ? curricula?.byCourse[courseId] || { planId: null, unitIds: [], allUnitIds: [], freePractice: true } : null
  const inCurriculum = new Set(current?.allUnitIds || [])
  const assignHref = (ids: string[]) => `/institution/assignments?caseIds=${encodeURIComponent(ids.join(","))}${courseId ? `&courseId=${courseId}` : ""}#new-assignment`
  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))
  const filtered = level !== "all" || competency !== "all" || query.trim()

  return (
    <div className="pb-24">
      {/* Class context */}
      <div className="flex flex-col gap-3 rounded-[16px] bg-[#F4F6FA] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#0E0F12]">{course ? (isAdmin ? `Building the curriculum for ${course.name}` : `Assigning to ${course.name}`) : "Choose the class you're planning for"}</p>
          <p className="mt-0.5 text-[13px] text-[#6B6A65]">{course ? (isAdmin ? (curricula?.available ? (current?.allUnitIds.length ? `${current.allUnitIds.length} ${current.allUnitIds.length === 1 ? "unit" : "units"}${current.planId ? `, following ${plans.find((p) => p.id === current.planId)?.title.replace(/:.*$/, "") || "a plan"}` : ""}. Educators assign from these.` : "Nothing chosen yet. Add a plan or units; educators assign from them.") : "Choosing a class's curriculum needs the latest database update.") : "Plans and units you assign go to this class.") : "You can also choose a class when you assign."}</p>
        </div>
        <Select
          value={courseId}
          onChange={setCourseId}
          ariaLabel="Class"
          placeholder={courses.length ? "Choose a class" : "No classes yet"}
          options={courses.map((item) => ({ value: item.id, label: item.name }))}
          className="sm:w-[260px]"
          triggerClassName="bg-white"
        />
      </div>

      {error ? <ToastNotice message={error} tone="error" param="error" /> : null}

      {/* Semester plans */}
      <section className="mt-10" aria-labelledby="plans-heading">
        <h2 id="plans-heading" className="text-lg font-semibold tracking-[-0.01em] text-[#0E0F12]">Semester plans</h2>
        <p className="mt-1 text-sm text-[#6B6A65]">{isAdmin ? "A ready-made weekly sequence. Set one as a class's curriculum; its educators schedule the weeks." : "A ready-made block of weekly assignments. Apply one and each week gets its own deadline."}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => {
            const liveWeeks = plan.weeks.filter((week) => week.live).length
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setOpenPlan(plan)}
                className="group flex flex-col rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-5 text-left transition-colors hover:border-[#C7D9FF]"
              >
                <p className="flex items-center justify-between gap-2 text-[13px] text-[#6B6A65]">
                  <span>{plan.audience}, {plan.weeks.length} weeks</span>
                  {current?.planId === plan.id ? <span className="rounded-full bg-[#EEF3FF] px-2 py-0.5 text-[11px] font-semibold text-[#0047CC]">This class&apos;s plan</span> : null}
                </p>
                <h3 className="mt-1.5 text-[16px] font-semibold leading-snug text-[#0E0F12]">{plan.title.replace(/:.*$/, "")}</h3>
                <p className="mt-2 flex-1 text-[13px] leading-5 text-[#6B6A65]">{plan.summary}</p>
                <WeekBar weeks={plan.weeks} />
                <p className="mt-3 flex items-center justify-between text-[13px]">
                  <span className="text-[#6B6A65]">{liveWeeks === plan.weeks.length ? "All weeks ready" : `${liveWeeks} of ${plan.weeks.length} weeks ready`}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0066FF]">{building ? (current?.planId === plan.id ? "View plan" : "Set as curriculum") : "Use plan"} <ArrowRight size={14} weight="bold" /></span>
                </p>
              </button>
            )
          })}
        </div>
      </section>

      {/* Units */}
      <section className="mt-12" aria-labelledby="units-heading">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="units-heading" className="text-lg font-semibold tracking-[-0.01em] text-[#0E0F12]">Units</h2>
            <p className="mt-1 text-sm text-[#6B6A65]">{isAdmin ? "Select one or several to add to the class's curriculum." : "Select one or several to assign."} Each unit gives students fresh cases every attempt.</p>
          </div>
          <div className="flex gap-1 rounded-[11px] bg-[#F4F6FA] p-1" role="tablist" aria-label="Track">
            {tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                role="tab"
                aria-selected={track.id === trackId}
                onClick={() => { setTrackId(track.id); setSelected([]) }}
                className={`rounded-[8px] px-4 py-2 text-sm font-semibold transition-colors ${track.id === trackId ? "bg-white text-[#0E0F12]" : "text-[#6B6A65] hover:text-[#0E0F12]"}`}
              >
                {track.modality === "ECG" ? "ECG" : "Chest X-ray"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <MagnifyingGlass size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9A94]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles and learning objectives"
              aria-label="Search units"
              className="institution-input pl-10"
            />
          </div>
          <Select
            value={level}
            onChange={setLevel}
            ariaLabel="Level"
            options={[{ value: "all", label: "All levels" }, ...LEVELS.map((item) => ({ value: item, label: item }))]}
            className="md:w-[170px]"
            triggerClassName="bg-white"
          />
          <Select
            value={competency}
            onChange={setCompetency}
            ariaLabel="Competency"
            options={[{ value: "all", label: "All competencies" }, ...competencies.map((item) => ({ value: item.id, label: item.label }))]}
            className="md:w-[230px]"
            triggerClassName="bg-white"
          />
        </div>

        <ul className="mt-4 divide-y divide-[#EFEDE7] overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
          {visible.map((unit) => {
            const isSelected = selected.includes(unit.id)
            return (
              <li key={unit.id} className={`flex items-center gap-4 px-4 py-3.5 transition-colors ${isSelected ? "bg-[#F5F8FF]" : "bg-white hover:bg-[#FAFAF9]"}`}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  aria-label={`Select ${unit.title}`}
                  disabled={!unit.live}
                  onClick={() => toggle(unit.id)}
                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${isSelected ? "border-[#0066FF] bg-[#0066FF] text-white" : "border-[#C9CED8] bg-white"}`}
                >
                  {isSelected ? <Check size={12} weight="bold" /> : null}
                </button>
                <button type="button" onClick={() => setOpenUnit(unit)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                  <span className="w-6 shrink-0 text-sm tabular-nums text-[#9B9A94]">{unit.number}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-medium text-[#0E0F12]">{unit.title}</span>
                      {!unit.live ? <span className="shrink-0 rounded-full bg-[#F4F6FA] px-2 py-0.5 text-[11px] font-medium text-[#8a8881]">Coming soon</span> : null}
                      {inCurriculum.has(unit.id) ? <span className="shrink-0 rounded-full bg-[#EEF3FF] px-2 py-0.5 text-[11px] font-semibold text-[#0047CC]">In curriculum</span> : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-[#8a8881]">
                      {unit.type === "case" ? "Patient cases" : "Guided simulation"}, {unit.practice.toLowerCase()}
                    </span>
                  </span>
                  <span className="hidden w-28 shrink-0 text-[13px] text-[#6B6A65] md:block">{unit.difficulty}</span>
                  <span className="hidden w-24 shrink-0 text-[13px] text-[#6B6A65] lg:block">{unit.recommendedYear}</span>
                </button>
              </li>
            )
          })}
          {!visible.length ? (
            <li className="bg-white px-6 py-12 text-center">
              <p className="text-[15px] font-semibold text-[#0E0F12]">No units match</p>
              <button type="button" onClick={() => { setLevel("all"); setCompetency("all"); setQuery("") }} className="mt-3 text-sm font-semibold text-[#0066FF]">Clear filters</button>
            </li>
          ) : null}
        </ul>
        {filtered && visible.length ? (
          <p className="mt-3 text-[13px] text-[#6B6A65]">
            Showing {visible.length} of {units.filter((unit) => unit.trackId === trackId).length} units.{" "}
            <button type="button" onClick={() => { setLevel("all"); setCompetency("all"); setQuery("") }} className="font-semibold text-[#0066FF]">Clear filters</button>
          </p>
        ) : null}
      </section>

      {/* Selection bar */}
      {selected.length ? (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#0E0F12] py-2 pl-5 pr-2 text-sm text-white lg:left-[calc(50%+120px)]">
          <span>{selected.length} {selected.length === 1 ? "unit" : "units"} selected</span>
          <button type="button" onClick={() => setSelected([])} className="rounded-full px-3 py-1.5 text-white/60 hover:text-white">Clear</button>
          {isAdmin ? (
            <CurriculumButton courseId={courseId} unitIds={selected} remove={selected.every((id) => inCurriculum.has(id))} ready={building} onDone={() => setSelected([])} variant="pill" />
          ) : (
            <Link href={assignHref(selected)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 font-semibold text-[#0E0F12]">
              Assign {course ? `to ${course.name}` : ""} <ArrowRight size={14} weight="bold" />
            </Link>
          )}
        </div>
      ) : null}

      {/* Unit details */}
      <Dialog open={Boolean(openUnit)} onOpenChange={(open) => { if (!open) setOpenUnit(null) }}>
        <DialogContent className="left-auto right-0 top-0 h-full max-h-none w-full max-w-[520px] translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 border-l-[1.5px] border-[#E8E6DF] bg-white p-0 sm:rounded-none">
          {openUnit ? (
            <div className="flex min-h-full flex-col">
              <div className="border-b border-[#EFEDE7] p-6">
                <p className="text-[13px] text-[#6B6A65]">Unit {openUnit.number}, {openUnit.difficulty.toLowerCase()}, {openUnit.recommendedYear.toLowerCase()}</p>
                <DialogTitle className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-[#0E0F12]">{openUnit.title}</DialogTitle>
                <DialogDescription className="mt-2 text-sm leading-6 text-[#4A4A48]">{openUnit.description}</DialogDescription>
                {previews[openUnit.id] ? <div className="mt-5 overflow-hidden rounded-[12px]">{previews[openUnit.id]}</div> : null}
              </div>
              <div className="flex-1 space-y-6 p-6">
                <div>
                  <h3 className="text-sm font-semibold text-[#0E0F12]">By the end, students can</h3>
                  <ul className="mt-2.5 space-y-2">
                    {openUnit.objectives.map((objective) => (
                      <li key={objective} className="flex gap-2.5 text-sm leading-6 text-[#353431]">
                        <Check size={16} weight="bold" className="mt-1 shrink-0 text-[#0066FF]" />
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0E0F12]">Competencies assessed</h3>
                  <p className="mt-1.5 text-sm text-[#4A4A48]">{openUnit.competencies.map((c) => c.label).join(", ")}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0E0F12]">Practice</h3>
                  <p className="mt-1.5 flex items-center gap-2 text-sm text-[#4A4A48]">
                    {openUnit.type === "case" ? <Stethoscope size={16} className="text-[#9B9A94]" /> : <Play size={16} className="text-[#9B9A94]" />}
                    {openUnit.type === "case" ? "Patient cases" : "Guided simulation"}: {openUnit.practice.toLowerCase()}
                  </p>
                </div>
              </div>
              <div className="sticky bottom-0 flex gap-2 border-t border-[#EFEDE7] bg-white p-5">
                {openUnit.live ? (
                  isAdmin ? (
                    <div className="flex-1"><CurriculumButton courseId={courseId} unitIds={[openUnit.id]} remove={inCurriculum.has(openUnit.id)} ready={building} onDone={() => setOpenUnit(null)} variant="block" /></div>
                  ) : (
                    <Link href={assignHref([openUnit.id])} className="institution-button-primary flex-1">
                      Assign {course ? `to ${course.name}` : "to a class"}
                    </Link>
                  )
                ) : (
                  <p className="flex-1 self-center text-sm text-[#6B6A65]">This unit is coming soon and can&apos;t be assigned yet.</p>
                )}
                <Link href={`/learn/${openUnit.trackId}/${openUnit.id}`} className="institution-button-secondary">Try it yourself</Link>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Apply a plan */}
      <Dialog open={Boolean(openPlan)} onOpenChange={(open) => { if (!open) setOpenPlan(null) }}>
        <DialogContent className="max-w-lg overflow-visible rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-6">
          {openPlan ? (isAdmin ? <PlanCurriculumForm plan={openPlan} courseName={course?.name || ""} courseId={courseId} isCurrent={current?.planId === openPlan.id} ready={building} onDone={() => setOpenPlan(null)} /> : <PlanForm plan={openPlan} courses={courses} courseId={courseId} action={applyPlanAction} />) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function WeekBar({ weeks }: { weeks: LibraryPlan["weeks"] }) {
  return (
    <div className="mt-4 flex gap-1" aria-hidden="true">
      {weeks.map((week) => <span key={week.week} className={`h-1.5 flex-1 rounded-full ${week.live ? "bg-[#0066FF]" : "bg-[#E3E6EC]"}`} />)}
    </div>
  )
}

function SubmitPlan({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return <button className="institution-button-primary" disabled={disabled || pending}>{pending ? "Creating assignments…" : "Apply plan"}</button>
}

function nextMonday() {
  const d = new Date()
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function PlanForm({ plan, courses, courseId, action }: { plan: LibraryPlan; courses: Array<{ id: string; name: string; studentCount: number }>; courseId: string; action: (formData: FormData) => Promise<void> }) {
  const [classId, setClassId] = useState(courseId)
  const [start, setStart] = useState(nextMonday())
  const liveWeeks = plan.weeks.filter((week) => week.live)
  const chosen = courses.find((item) => item.id === classId)
  const emptyClass = Boolean(chosen && chosen.studentCount === 0)
  const format = (offsetWeeks: number) => {
    const d = new Date(`${start}T00:00:00`)
    d.setDate(d.getDate() + offsetWeeks * 7 + 6)
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
  }
  return (
    <form action={action} className="space-y-5">
      <div>
        <DialogTitle className="text-lg font-semibold text-[#0E0F12]">{plan.title.replace(/:.*$/, "")}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-[#6B6A65]">
          Creates {liveWeeks.length} weekly {liveWeeks.length === 1 ? "assignment" : "assignments"}.
          {liveWeeks.length < plan.weeks.length ? " Weeks whose units aren't ready yet are skipped." : ""}
        </DialogDescription>
      </div>
      <input type="hidden" name="template_id" value={plan.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-xs font-medium text-[#65635d]">Class</span>
          <Select value={classId} onChange={setClassId} ariaLabel="Class" placeholder="Choose a class" options={courses.map((item) => ({ value: item.id, label: item.name }))} triggerClassName="bg-white" />
          <input type="hidden" name="course_id" value={classId} />
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-[#65635d]">First week starts</span>
          <DatePicker name="start_date" defaultValue={start} clearable={false} ariaLabel="First week starts" onValueChange={(value) => { if (value) setStart(value) }} />
        </div>
      </div>
      <ol className="max-h-64 space-y-1 overflow-y-auto rounded-[12px] bg-[#F4F6FA] p-3">
        {plan.weeks.map((week) => (
          <li key={week.week} className={`flex items-center gap-3 rounded-[8px] px-2 py-1.5 text-[13px] ${week.live ? "text-[#252521]" : "text-[#A8A6A0]"}`}>
            <CalendarBlank size={15} className={week.live ? "text-[#0066FF]" : "text-[#C3C1BA]"} />
            <span className="w-14 shrink-0 font-medium">Week {week.week}</span>
            <span className="flex-1 truncate">{week.title}</span>
            <span className="shrink-0 tabular-nums">{week.live ? `due ${format(week.week - 1)}` : "skipped"}</span>
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#8a8881]">Each week appears on the Assignments page.</p>
        <div className="flex gap-2">
          <SubmitPlan disabled={!classId || !liveWeeks.length || emptyClass} />
        </div>
      </div>
      {!courses.length ? <p className="text-sm text-[#B45309]">Create a class first, then apply a plan to it.</p> : null}
      {emptyClass && chosen ? (
        <p className="text-sm text-[#B45309]">
          {chosen.name} has no students yet. <Link href={`/institution/courses/${chosen.id}/students`} className="font-semibold underline">Add students</Link> first, then apply the plan.
        </p>
      ) : null}
    </form>
  )
}

function CurriculumButton({ courseId, unitIds, remove, ready, onDone, variant }: { courseId: string; unitIds: string[]; remove: boolean; ready: boolean; onDone: () => void; variant: "pill" | "block" }) {
  const [state, action] = useFormState<FormResult, FormData>(editCurriculumAction, null)
  useEffect(() => { if (state?.ok) onDone() }, [state, onDone])
  return (
    <form action={action}>
      {state?.message ? <ToastNotice key={state.message + unitIds.join()} message={state.message} tone={state.ok ? "success" : "error"} param="_" /> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="op" value={remove ? "remove" : "add"} />
      {unitIds.map((id) => <input key={id} type="hidden" name="unit_ids" value={id} />)}
      <CurriculumSubmit label={!courseId ? "Choose a class first" : !ready ? "Needs the database update" : remove ? "Remove from curriculum" : "Add to curriculum"} disabled={!ready} variant={variant} danger={remove} />
    </form>
  )
}

function CurriculumSubmit({ label, disabled, variant, danger = false }: { label: string; disabled: boolean; variant: "pill" | "block"; danger?: boolean }) {
  const { pending } = useFormStatus()
  const text = pending ? "Saving…" : label
  if (variant === "pill") return <button disabled={disabled || pending} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 font-semibold text-[#0E0F12] disabled:opacity-60">{text}</button>
  return danger
    ? <button disabled={disabled || pending} className="institution-button-secondary w-full text-[#B42318]">{text}</button>
    : <button disabled={disabled || pending} className="institution-button-primary w-full">{text}</button>
}

function PlanCurriculumForm({ plan, courseName, courseId, isCurrent, ready, onDone }: { plan: LibraryPlan; courseName: string; courseId: string; isCurrent: boolean; ready: boolean; onDone: () => void }) {
  const [state, action] = useFormState<FormResult, FormData>(editCurriculumAction, null)
  useEffect(() => { if (state?.ok) onDone() }, [state, onDone])
  return (
    <form action={action} className="space-y-5">
      {state?.message && state.ok ? <ToastNotice message={state.message} param="_" /> : null}
      <div>
        <DialogTitle className="text-lg font-semibold text-[#0E0F12]">{plan.title.replace(/:.*$/, "")}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-[#6B6A65]">
          {isCurrent ? `${courseName} follows this plan. Its educators schedule the weeks with their own deadlines.` : courseName ? `Set this plan as ${courseName}'s curriculum. Its educators then schedule the weeks with their own deadlines.` : "Choose a class at the top of the library first."}
        </DialogDescription>
      </div>
      <input type="hidden" name="op" value="plan" />
      <input type="hidden" name="plan_id" value={isCurrent ? "" : plan.id} />
      <input type="hidden" name="course_id" value={courseId} />
      <ol className="max-h-56 space-y-1 overflow-y-auto rounded-[12px] bg-[#F4F6FA] p-3">
        {plan.weeks.map((week) => (
          <li key={week.week} className={`flex gap-3 rounded-[8px] px-2 py-1.5 text-[13px] ${week.live ? "text-[#252521]" : "text-[#A8A6A0]"}`}>
            <span className="w-14 shrink-0 font-medium">Week {week.week}</span>
            <span className="flex-1 truncate">{week.title}{week.live ? "" : " (coming soon)"}</span>
          </li>
        ))}
      </ol>
      {state && !state.ok ? <p className="text-sm text-[#B42318]">{state.message}</p> : null}
      <div className="flex justify-end">
        <CurriculumSubmit label={!courseId ? "Choose a class first" : !ready ? "Needs the database update" : isCurrent ? "Remove from curriculum" : `Set as ${courseName}'s curriculum`} disabled={!ready || !courseId} variant="block" danger={isCurrent} />
      </div>
    </form>
  )
}
