"use client"

// Educators create an assignment from the class's curriculum: pick units, set a deadline, publish.
// If the class follows a semester plan, they can instead schedule the whole plan in one step.

import { useCallback, useEffect, useMemo, useState } from "react"
import { useFormState, useFormStatus } from "react-dom"
import { CalendarBlank, Check, MagnifyingGlass, Plus } from "@phosphor-icons/react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DatePicker } from "@/components/ui/form-controls"
import { ToastNotice } from "@/components/ui/toast-notice"
import { createClassAssignmentAction, schedulePlanAction, type FormResult } from "@/server/actions/classWork"

export type AssignableUnit = { id: string; title: string; detail: string }
export type ClassPlan = { id: string; title: string; weeks: Array<{ week: number; title: string; live: boolean }> }

function Submit({ label, busy, ready }: { label: string; busy: string; ready: boolean }) {
  const { pending } = useFormStatus()
  return <button className="institution-button-primary" disabled={!ready || pending}>{pending ? busy : label}</button>
}

function nextMonday() {
  const d = new Date()
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function NewAssignmentDialog({ courseId, courseName, units, fromCurriculum, plan, initialUnitIds = [] }: {
  courseId: string
  courseName: string
  units: AssignableUnit[]
  fromCurriculum: boolean
  plan: ClassPlan | null
  /** Units chosen in the case library; opens the dialog with them ticked. */
  initialUnitIds?: string[]
}) {
  const [open, setOpen] = useState(false)
  const [preset, setPreset] = useState<string[]>([])
  useEffect(() => {
    if (initialUnitIds.length) { setPreset(initialUnitIds); setOpen(true) }
    // Only on arrival from the library.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [mode, setMode] = useState<"units" | "plan">("units")
  const [key, setKey] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const done = useCallback((message?: string) => { setOpen(false); if (message) setToast(message) }, [])
  return (
    <>
      {toast ? <ToastNotice key={toast + key} message={toast} param="_" /> : null}
      <div className="flex gap-2">
        {plan ? <button type="button" onClick={() => { setMode("plan"); setKey((k) => k + 1); setOpen(true) }} className="institution-button-secondary"><CalendarBlank size={16} /> Schedule the plan</button> : null}
        <button type="button" onClick={() => { setMode("units"); setPreset([]); setKey((k) => k + 1); setOpen(true) }} className="institution-button-primary"><Plus size={16} weight="bold" /> New assignment</button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl overflow-visible rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-6">
          {mode === "units"
            ? <UnitsForm key={key} courseId={courseId} courseName={courseName} units={units} fromCurriculum={fromCurriculum} onDone={done} initial={preset} />
            : plan ? <PlanForm key={key} courseId={courseId} plan={plan} onDone={done} /> : null}
        </DialogContent>
      </Dialog>
    </>
  )
}

function UnitsForm({ courseId, courseName, units, fromCurriculum, onDone, initial }: { courseId: string; courseName: string; units: AssignableUnit[]; fromCurriculum: boolean; onDone: (message?: string) => void; initial: string[] }) {
  const [state, action] = useFormState<FormResult, FormData>(createClassAssignmentAction, null)
  const [selected, setSelected] = useState<string[]>(initial)
  const [query, setQuery] = useState("")
  const [title, setTitle] = useState("")
  const [titleEdited, setTitleEdited] = useState(false)
  useEffect(() => { if (state?.ok) onDone(state.message) }, [state, onDone])

  const byId = useMemo(() => new Map(units.map((unit) => [unit.id, unit])), [units])
  useEffect(() => {
    if (titleEdited) return
    const names = selected.map((id) => byId.get(id)?.title).filter(Boolean) as string[]
    setTitle(names.length === 1 ? names[0] : names.length ? `${names[0]} and ${names.length - 1} more` : "")
  }, [selected, byId, titleEdited])

  const visible = units.filter((unit) => !query.trim() || unit.title.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <form action={action} className="space-y-4">
      <div>
        <DialogTitle className="text-lg font-semibold text-[#0E0F12]">New assignment for {courseName}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-[#6B6A65]">{fromCurriculum ? "Choose from this class's curriculum." : "No curriculum is set for this class yet, so every unit is available."}</DialogDescription>
      </div>
      <input type="hidden" name="course_id" value={courseId} />
      {selected.map((id) => <input key={id} type="hidden" name="case_ids" value={id} />)}

      <div className="rounded-[12px] border-[1.5px] border-[#E8E6DF]">
        <div className="relative border-b border-[#EFEDE7]">
          <MagnifyingGlass size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9A94]" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search units" aria-label="Search units" className="h-10 w-full rounded-t-[12px] bg-transparent pl-10 pr-3 text-sm outline-none" />
        </div>
        <ul className="max-h-56 overflow-y-auto py-1">
          {visible.map((unit) => {
            const on = selected.includes(unit.id)
            return (
              <li key={unit.id}>
                <button type="button" role="checkbox" aria-checked={on} onClick={() => setSelected((current) => (on ? current.filter((id) => id !== unit.id) : [...current, unit.id]))} className={`flex w-full items-center gap-3 px-3.5 py-2 text-left ${on ? "bg-[#F5F8FF]" : "hover:bg-[#FAFAF9]"}`}>
                  <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] ${on ? "border-[#0066FF] bg-[#0066FF] text-white" : "border-[#C9CED8]"}`}>{on ? <Check size={12} weight="bold" /> : null}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-[#0E0F12]">{unit.title}</span>
                  <span className="shrink-0 text-xs text-[#8a8881]">{unit.detail}</span>
                </button>
              </li>
            )
          })}
          {!visible.length ? <li className="px-4 py-3 text-sm text-[#8a8881]">No unit matches.</li> : null}
        </ul>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[#65635d]">Title</span>
          <input name="title" required value={title} onChange={(event) => { setTitle(event.target.value); setTitleEdited(true) }} className="institution-input" placeholder="Chosen from the units" />
        </label>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-[#65635d]">Deadline</span>
          <DatePicker name="due_at" withTime placeholder="No deadline" ariaLabel="Deadline" />
        </div>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-[#65635d]">Note for students (optional)</span>
        <textarea name="instructions" rows={2} className="w-full rounded-[9px] border-[1.5px] border-[#E8E6DF] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066FF]" placeholder="For example: aim for 80% before Friday's tutorial." />
      </label>

      {state && !state.ok ? <p className="text-sm text-[#B42318]">{state.message}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#8a8881]">{selected.length ? `${selected.length} ${selected.length === 1 ? "unit" : "units"} selected` : "Choose at least one unit"}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => onDone()} className="institution-button-secondary">Cancel</button>
          <Submit label="Publish" busy="Publishing…" ready={selected.length > 0 && Boolean(title.trim())} />
        </div>
      </div>
    </form>
  )
}

function PlanForm({ courseId, plan, onDone }: { courseId: string; plan: ClassPlan; onDone: (message?: string) => void }) {
  const [state, action] = useFormState<FormResult, FormData>(schedulePlanAction, null)
  const [start, setStart] = useState(nextMonday())
  useEffect(() => { if (state?.ok) onDone(state.message) }, [state, onDone])
  const due = (week: number) => {
    const d = new Date(`${start}T00:00:00`)
    d.setDate(d.getDate() + week * 7 - 1)
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })
  }
  return (
    <form action={action} className="space-y-4">
      <div>
        <DialogTitle className="text-lg font-semibold text-[#0E0F12]">Schedule {plan.title.replace(/:.*$/, "")}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-[#6B6A65]">Creates one assignment per week, each due at the end of its week.</DialogDescription>
      </div>
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="plan_id" value={plan.id} />
      <div className="max-w-[240px]">
        <span className="mb-1.5 block text-xs font-medium text-[#65635d]">First week starts</span>
        <DatePicker name="start_date" defaultValue={start} clearable={false} ariaLabel="First week starts" onValueChange={(value) => { if (value) setStart(value) }} />
      </div>
      <ol className="max-h-60 space-y-1 overflow-y-auto rounded-[12px] bg-[#F4F6FA] p-3">
        {plan.weeks.map((week) => (
          <li key={week.week} className={`flex items-center gap-3 rounded-[8px] px-2 py-1.5 text-[13px] ${week.live ? "text-[#252521]" : "text-[#A8A6A0]"}`}>
            <span className="w-14 shrink-0 font-medium">Week {week.week}</span>
            <span className="flex-1 truncate">{week.title}</span>
            <span className="shrink-0 tabular-nums">{week.live ? `due ${due(week.week)}` : "skipped, not ready"}</span>
          </li>
        ))}
      </ol>
      {state && !state.ok ? <p className="text-sm text-[#B42318]">{state.message}</p> : null}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => onDone()} className="institution-button-secondary">Cancel</button>
        <Submit label="Schedule plan" busy="Creating assignments…" ready />
      </div>
    </form>
  )
}
