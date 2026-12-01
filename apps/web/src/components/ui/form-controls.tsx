"use client"

// Custom form controls that replace the browser defaults (select, date, date-time, checkbox,
// number, colour and file). Each one works inside a plain <form>: it writes its value to a hidden
// input with the given `name`, so server actions and GET forms receive exactly what they did before.

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { CalendarBlank, CaretLeft, CaretRight, Check, Paperclip, X } from "@phosphor-icons/react"

import { Select, type SelectOption } from "@/components/ui/picker"

const FIELD =
  "flex h-11 w-full items-center gap-2.5 rounded-[9px] border-[1.5px] border-[#E8E6DF] bg-white px-3.5 text-left text-sm text-[#0E0F12] outline-none transition-colors focus-visible:border-[#0066FF] data-[open=true]:border-[#0066FF]"
const PANEL = "absolute left-0 top-[calc(100%+6px)] z-50 rounded-[14px] border-[1.5px] border-[#E8E6DF] bg-white p-3 shadow-[0_12px_32px_-12px_rgba(14,15,18,0.18)]"

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) close() }
    // Escape closes only this panel. Listening on window in the capture phase runs before a surrounding
    // dialog's own Escape handler, and preventDefault tells that dialog to stay open.
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); close() } }
    document.addEventListener("pointerdown", onPointer)
    window.addEventListener("keydown", onKey, true)
    return () => { document.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey, true) }
  }, [open, close])
  return ref
}

// ─── Select for forms ───────────────────────────────────────────────────────

export function FormSelect({
  name,
  options,
  defaultValue = "",
  placeholder,
  ariaLabel,
  required,
  submitOnChange = false,
  onValueChange,
  className = "",
}: {
  name: string
  options: SelectOption<string>[]
  defaultValue?: string
  placeholder?: string
  ariaLabel?: string
  required?: boolean
  /** Submit the surrounding form when the value changes (for filter bars). */
  submitOnChange?: boolean
  onValueChange?: (value: string) => void
  className?: string
}) {
  const [value, setValue] = useState(defaultValue)
  const hidden = useRef<HTMLInputElement | null>(null)
  return (
    <div className={className}>
      <Select
        value={value}
        ariaLabel={ariaLabel}
        placeholder={placeholder}
        options={options}
        triggerClassName="bg-white"
        onChange={(next) => {
          setValue(next)
          onValueChange?.(next)
          if (submitOnChange) requestAnimationFrame(() => hidden.current?.form?.requestSubmit())
        }}
      />
      <input ref={hidden} type="hidden" name={name} value={value} required={required} />
    </div>
  )
}

// ─── Dates ──────────────────────────────────────────────────────────────────

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
const pad = (n: number) => String(n).padStart(2, "0")
const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
function parseISODate(value?: string | null) {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}
const sameDay = (a: Date | null, b: Date | null) => Boolean(a && b && a.toDateString() === b.toDateString())
const formatDay = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

function Calendar({ selected, onPick, min }: { selected: Date | null; onPick: (date: Date) => void; min?: Date | null }) {
  const today = useMemo(() => new Date(), [])
  const [month, setMonth] = useState(() => {
    const base = selected || today
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })
  const [focus, setFocus] = useState<Date>(selected || today)
  const grid = useRef<HTMLDivElement | null>(null)

  const days = useMemo(() => {
    const start = new Date(month)
    const offset = (start.getDay() + 6) % 7 // Monday first
    start.setDate(1 - offset)
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }, [month])

  useEffect(() => {
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${toISODate(focus)}"]`)?.focus()
  }, [focus, month])

  function move(byDays: number) {
    const next = new Date(focus.getFullYear(), focus.getMonth(), focus.getDate() + byDays)
    setFocus(next)
    if (next.getMonth() !== month.getMonth() || next.getFullYear() !== month.getFullYear()) setMonth(new Date(next.getFullYear(), next.getMonth(), 1))
  }

  function shiftMonth(by: number) {
    const next = new Date(month.getFullYear(), month.getMonth() + by, 1)
    setMonth(next)
    setFocus(new Date(next.getFullYear(), next.getMonth(), Math.min(focus.getDate(), 28)))
  }

  const disabled = (d: Date) => Boolean(min && d < new Date(min.getFullYear(), min.getMonth(), min.getDate()))

  return (
    <div className="w-[264px]">
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="text-sm font-semibold text-[#0E0F12]">{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className="rounded-[7px] p-1.5 text-[#6B6A65] hover:bg-[#F4F6FA] hover:text-[#0E0F12]"><CaretLeft size={14} weight="bold" /></button>
          <button type="button" onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setFocus(today) }} className="rounded-[7px] px-2 py-1 text-xs font-medium text-[#6B6A65] hover:bg-[#F4F6FA] hover:text-[#0E0F12]">Today</button>
          <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className="rounded-[7px] p-1.5 text-[#6B6A65] hover:bg-[#F4F6FA] hover:text-[#0E0F12]"><CaretRight size={14} weight="bold" /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-[#9B9A94]">
        {WEEKDAYS.map((day) => <span key={day} className="py-1">{day}</span>)}
      </div>
      <div
        ref={grid}
        role="grid"
        className="grid grid-cols-7 gap-0.5"
        onKeyDown={(event) => {
          const keys: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
          if (event.key in keys) { event.preventDefault(); move(keys[event.key]) }
          else if (event.key === "PageUp") { event.preventDefault(); shiftMonth(-1) }
          else if (event.key === "PageDown") { event.preventDefault(); shiftMonth(1) }
        }}
      >
        {days.map((day) => {
          const inMonth = day.getMonth() === month.getMonth()
          const isSelected = sameDay(day, selected)
          const isToday = sameDay(day, today)
          const off = disabled(day)
          return (
            <button
              key={day.toISOString()}
              type="button"
              data-day={toISODate(day)}
              tabIndex={sameDay(day, focus) ? 0 : -1}
              disabled={off}
              aria-pressed={isSelected}
              aria-label={formatDay(day)}
              onClick={() => onPick(day)}
              className={`h-9 rounded-[8px] text-[13px] tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#0066FF]/40 disabled:cursor-not-allowed disabled:opacity-30 ${
                isSelected ? "bg-[#0066FF] font-semibold text-white" : isToday ? "font-semibold text-[#0066FF] hover:bg-[#EEF3FF]" : inMonth ? "text-[#0E0F12] hover:bg-[#F4F6FA]" : "text-[#C3C1BA] hover:bg-[#F4F6FA]"
              }`}
            >
              {day.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const TIMES: SelectOption<string>[] = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4)
  const m = (i % 4) * 15
  const value = `${pad(h)}:${pad(m)}`
  return { value, label: value }
})

/**
 * A date (or date and time) picker. Submits `YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` with `withTime`,
 * the same formats as the browser's date and datetime-local inputs.
 */
export function DatePicker({
  name,
  defaultValue,
  withTime = false,
  placeholder = "Pick a date",
  min,
  required,
  clearable = true,
  submitOnChange = false,
  ariaLabel,
  onValueChange,
}: {
  name: string
  defaultValue?: string | null
  onValueChange?: (value: string) => void
  withTime?: boolean
  placeholder?: string
  min?: string
  required?: boolean
  clearable?: boolean
  submitOnChange?: boolean
  ariaLabel?: string
}) {
  const [date, setDate] = useState<Date | null>(() => parseISODate(defaultValue))
  const [time, setTime] = useState(() => defaultValue?.match(/T(\d{2}:\d{2})/)?.[1] || "17:00")
  const [open, setOpen] = useState(false)
  const [above, setAbove] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const hidden = useRef<HTMLInputElement | null>(null)
  const id = useId()
  const panelHeight = withTime ? 410 : 350
  function toggle() {
    const rect = ref.current?.getBoundingClientRect()
    if (rect) setAbove(window.innerHeight - rect.bottom < panelHeight && rect.top > panelHeight)
    setOpen((current) => !current)
  }
  const value = date ? (withTime ? `${toISODate(date)}T${time}` : toISODate(date)) : ""

  function commit(nextDate: Date | null, nextTime = time) {
    setDate(nextDate)
    setTime(nextTime)
    onValueChange?.(nextDate ? (withTime ? `${toISODate(nextDate)}T${nextTime}` : toISODate(nextDate)) : "")
    if (submitOnChange) requestAnimationFrame(() => hidden.current?.form?.requestSubmit())
  }

  return (
    <div ref={ref} className="relative">
      <div className={FIELD} data-open={open}>
        <button
          type="button"
          id={id}
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none"
        >
          <CalendarBlank size={17} className="shrink-0 text-[#9B9A94]" />
          <span className={`truncate ${date ? "" : "text-[#9B9A94]"}`}>
            {date ? `${formatDay(date)}${withTime ? `, ${time}` : ""}` : placeholder}
          </span>
        </button>
        {clearable && date ? (
          <button type="button" aria-label="Clear date" onClick={() => commit(null)} className="-mr-1 rounded-full p-1 text-[#9B9A94] hover:bg-[#F4F6FA] hover:text-[#0E0F12]">
            <X size={13} weight="bold" />
          </button>
        ) : null}
      </div>
      <input ref={hidden} type="hidden" name={name} value={value} required={required} />
      {open ? (
        <div className={above ? PANEL.replace("top-[calc(100%+6px)]", "bottom-[calc(100%+6px)]") : PANEL} role="dialog" aria-label="Choose a date" onClick={(event) => event.preventDefault()}>
          <Calendar
            selected={date}
            min={parseISODate(min)}
            onPick={(picked) => { commit(picked); if (!withTime) setOpen(false) }}
          />
          {withTime ? (
            <div className="mt-3 flex items-center gap-2 border-t border-[#EFEDE7] pt-3">
              <span className="text-xs font-medium text-[#6B6A65]">Time</span>
              <Select value={time} options={TIMES} ariaLabel="Time" onChange={(next) => commit(date || new Date(), next)} className="flex-1" triggerClassName="h-9 bg-white" />
              <button type="button" onClick={() => setOpen(false)} className="institution-button-primary h-9 px-3 text-xs">Done</button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

// ─── Checkbox ───────────────────────────────────────────────────────────────

export function Checkbox({
  name,
  value = "on",
  defaultChecked = false,
  label,
  description,
  onCheckedChange,
}: {
  name: string
  value?: string
  defaultChecked?: boolean
  label: React.ReactNode
  description?: React.ReactNode
  onCheckedChange?: (checked: boolean) => void
}) {
  const [checked, setChecked] = useState(defaultChecked)
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#252521]">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => { setChecked(!checked); onCheckedChange?.(!checked) }}
        className={`mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#0066FF]/40 ${checked ? "border-[#0066FF] bg-[#0066FF] text-white" : "border-[#C9CED8] bg-white"}`}
      >
        {checked ? <Check size={12} weight="bold" /> : null}
      </button>
      <span>
        {label}
        {description ? <span className="mt-0.5 block text-xs text-[#8a8881]">{description}</span> : null}
      </span>
      {checked ? <input type="hidden" name={name} value={value} /> : null}
    </label>
  )
}

// ─── Number ─────────────────────────────────────────────────────────────────

/** A plain text field that only accepts digits, without the browser's spinner arrows. */
export function NumberField({ name, defaultValue, placeholder, required, min, max, className = "institution-input" }: {
  name: string
  defaultValue?: string | number | null
  placeholder?: string
  required?: boolean
  min?: number
  max?: number
  className?: string
}) {
  const [value, setValue] = useState(defaultValue == null ? "" : String(defaultValue))
  return (
    <input
      name={name}
      inputMode="numeric"
      autoComplete="off"
      value={value}
      required={required}
      placeholder={placeholder}
      onChange={(event) => setValue(event.target.value.replace(/[^\d]/g, ""))}
      onBlur={() => {
        if (!value) return
        let n = Number(value)
        if (min != null) n = Math.max(min, n)
        if (max != null) n = Math.min(max, n)
        setValue(String(n))
      }}
      className={className}
    />
  )
}

// ─── Colour ─────────────────────────────────────────────────────────────────

const SWATCHES = ["#0066FF", "#0E0F12", "#16A34A", "#DC2626", "#7C3AED", "#EA580C", "#0891B2", "#DB2777"]

export function ColorField({ name, defaultValue = "#0066FF" }: { name: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const valid = /^#[0-9a-f]{6}$/i.test(value)
  return (
    <div ref={ref} className="relative">
      <div className={FIELD} data-open={open}>
        <button type="button" aria-label="Choose colour" onClick={() => setOpen((c) => !c)} className="h-6 w-6 shrink-0 rounded-[6px] ring-1 ring-black/10" style={{ backgroundColor: valid ? value : "#ffffff" }} />
        <input value={value} onChange={(event) => setValue(event.target.value.trim())} aria-label="Hex colour" className="w-full bg-transparent font-mono text-sm uppercase outline-none" maxLength={7} />
      </div>
      <input type="hidden" name={name} value={valid ? value : defaultValue} />
      {open ? (
        <div className={`${PANEL} grid grid-cols-4 gap-2`} onClick={(event) => event.preventDefault()}>
          {SWATCHES.map((swatch) => (
            <button key={swatch} type="button" aria-label={swatch} onClick={() => { setValue(swatch); setOpen(false) }} className="flex h-9 w-9 items-center justify-center rounded-[8px] ring-1 ring-black/10" style={{ backgroundColor: swatch }}>
              {swatch.toLowerCase() === value.toLowerCase() ? <Check size={14} weight="bold" className="text-white" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

// ─── File ───────────────────────────────────────────────────────────────────

/** A styled file chooser. The system file dialog still opens; only the button and file name are ours. */
export function FileField({ name, accept, label = "Choose a file", hint, onFile }: {
  name: string
  accept?: string
  label?: string
  hint?: string
  onFile?: (file: File | null) => void
}) {
  const input = useRef<HTMLInputElement | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => input.current?.click()} className="institution-button-secondary">
        <Paperclip size={16} /> {fileName ? "Change file" : label}
      </button>
      <span className="min-w-0 truncate text-sm text-[#6B6A65]">{fileName || hint || "No file chosen"}</span>
      <input
        ref={input}
        type="file"
        name={name}
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0] || null
          setFileName(file?.name || null)
          onFile?.(file)
        }}
      />
    </div>
  )
}
