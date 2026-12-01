"use client"

// Custom dropdowns for forms: a plain Select, a searchable CountrySelect with Flagpack flags,
// and a PhoneInput that formats as you type for the chosen country.
// Keyboard: arrows move, Enter picks, Escape closes, typing filters (country) or jumps (select).

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react"
import { Check, ChevronDown, Search } from "lucide-react"
import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js"

const FIELD =
  "flex h-11 w-full items-center gap-2.5 rounded-[9px] border-[1.5px] border-[#E8E6DF] bg-[#F4F6FA] px-3.5 text-left text-sm text-[#0E0F12] outline-none transition-colors focus-visible:border-[#0066FF] data-[open=true]:border-[#0066FF]"
const PANEL =
  "absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[12px] border-[1.5px] border-[#E8E6DF] bg-white shadow-[0_12px_32px_-12px_rgba(14,15,18,0.18)]"
const OPTION = "flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-[#0E0F12]"

// Clicks inside an open panel must not reach a surrounding <label>, which would re-click the trigger.
function stopLabel(event: React.MouseEvent) {
  event.preventDefault()
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close()
    }
    // See form-controls: Escape closes this list without closing a surrounding dialog.
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); close() } }
    document.addEventListener("pointerdown", onPointer)
    window.addEventListener("keydown", onKey, true)
    return () => { document.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey, true) }
  }, [open, close])
  return ref
}

function scrollIntoView(list: HTMLElement | null, index: number) {
  const item = list?.querySelector<HTMLElement>(`[data-index="${index}"]`)
  item?.scrollIntoView({ block: "nearest" })
}

// ─── Flags ──────────────────────────────────────────────────────────────────

const FLAG_FILE: Record<string, string> = { GB: "GB-UKM" }

export function Flag({ code, className = "" }: { code: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/m/${FLAG_FILE[code] || code}.svg`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      className={`h-[15px] w-[20px] shrink-0 rounded-[3px] object-cover ring-1 ring-black/5 ${className}`}
      onError={(event) => { event.currentTarget.style.visibility = "hidden" }}
    />
  )
}

// ─── Select ─────────────────────────────────────────────────────────────────

export type SelectOption<T extends string> = { value: T; label: string; hint?: string }

export function Select<T extends string>({
  value,
  onChange,
  options,
  placeholder = "Choose one",
  ariaLabel,
  className = "",
  triggerClassName = "",
}: {
  value: T | ""
  onChange: (value: T) => void
  options: SelectOption<T>[]
  placeholder?: string
  ariaLabel?: string
  className?: string
  triggerClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement | null>(null)
  const listId = useId()
  const ref = useDismiss(open, () => setOpen(false))
  const selected = options.find((option) => option.value === value)

  function openList() {
    setActive(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }

  function pick(index: number) {
    const option = options[index]
    if (!option) return
    onChange(option.value)
    setOpen(false)
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault()
      openList()
      return
    }
    if (!open) return
    if (event.key === "Escape") { event.preventDefault(); setOpen(false) }
    else if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => { const n = Math.min(options.length - 1, i + 1); scrollIntoView(listRef.current, n); return n }) }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => { const n = Math.max(0, i - 1); scrollIntoView(listRef.current, n); return n }) }
    else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pick(active) }
    else if (event.key === "Tab") setOpen(false)
    else if (event.key.length === 1) {
      const index = options.findIndex((option) => option.label.toLowerCase().startsWith(event.key.toLowerCase()))
      if (index >= 0) { setActive(index); scrollIntoView(listRef.current, index) }
    }
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        data-open={open}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`${FIELD} ${triggerClassName}`}
      >
        <span className={`flex-1 truncate ${selected ? "" : "text-[#9B9A94]"}`}>{selected?.label || placeholder}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#9B9A94] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className={PANEL} onClick={stopLabel}>
          <div ref={listRef} id={listId} role="listbox" className="max-h-64 overflow-y-auto py-1.5">
            {options.map((option, index) => (
              <div
                key={option.value}
                role="option"
                data-index={index}
                aria-selected={option.value === value}
                onPointerEnter={() => setActive(index)}
                onClick={() => pick(index)}
                className={`${OPTION} ${index === active ? "bg-[#F4F6FA]" : ""}`}
              >
                <span className="flex-1">
                  {option.label}
                  {option.hint ? <span className="ml-2 text-xs text-[#9B9A94]">{option.hint}</span> : null}
                </span>
                {option.value === value ? <Check className="h-4 w-4 text-[#0066FF]" /> : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

// ─── Countries ──────────────────────────────────────────────────────────────

export type Country = { code: CountryCode; name: string; dial: string }

let countryCache: Country[] | null = null
export function allCountries(): Country[] {
  if (countryCache) return countryCache
  const names = new Intl.DisplayNames(["en"], { type: "region" })
  countryCache = getCountries()
    .map((code) => ({ code, name: names.of(code) || code, dial: getCountryCallingCode(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return countryCache
}

export function countryByName(name: string) {
  const needle = name.trim().toLowerCase()
  return needle ? allCountries().find((country) => country.name.toLowerCase() === needle) || null : null
}

/** A best guess at the user's country from their browser language, e.g. "en-GB" → GB. */
export function guessCountry(): CountryCode | null {
  if (typeof navigator === "undefined") return null
  const region = navigator.language?.split("-")[1]?.toUpperCase()
  return region && allCountries().some((country) => country.code === region) ? (region as CountryCode) : null
}

function CountryList({
  selected,
  onPick,
  showDial = false,
  autoFocus = true,
}: {
  selected: CountryCode | null
  onPick: (country: Country) => void
  showDial?: boolean
  autoFocus?: boolean
}) {
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement | null>(null)
  const countries = allCountries()
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "")
    if (!q) return countries
    return countries.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q || c.dial.startsWith(q))
  }, [countries, query])

  useEffect(() => {
    const index = selected ? Math.max(0, filtered.findIndex((c) => c.code === selected)) : 0
    setActive(query ? 0 : index)
    if (!query) requestAnimationFrame(() => scrollIntoView(listRef.current, index))
    // Only re-centre when the query changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => { const n = Math.min(filtered.length - 1, i + 1); scrollIntoView(listRef.current, n); return n }) }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => { const n = Math.max(0, i - 1); scrollIntoView(listRef.current, n); return n }) }
    else if (event.key === "Enter") { event.preventDefault(); if (filtered[active]) onPick(filtered[active]) }
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b border-[#EFEDE7] px-3.5">
        <Search className="h-4 w-4 shrink-0 text-[#9B9A94]" />
        <input
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={showDial ? "Search country or code" : "Search countries"}
          aria-label="Search countries"
          className="h-11 w-full bg-transparent text-sm text-[#0E0F12] outline-none placeholder:text-[#9B9A94]"
        />
      </div>
      <div ref={listRef} role="listbox" className="max-h-64 overflow-y-auto py-1.5">
        {filtered.map((country, index) => (
          <div
            key={country.code}
            role="option"
            data-index={index}
            aria-selected={country.code === selected}
            onPointerEnter={() => setActive(index)}
            onClick={() => onPick(country)}
            className={`${OPTION} ${index === active ? "bg-[#F4F6FA]" : ""}`}
          >
            <Flag code={country.code} />
            <span className="flex-1 truncate">{country.name}</span>
            {showDial ? <span className="text-xs tabular-nums text-[#9B9A94]">+{country.dial}</span> : null}
            {country.code === selected ? <Check className="h-4 w-4 text-[#0066FF]" /> : null}
          </div>
        ))}
        {!filtered.length ? <p className="px-3.5 py-3 text-sm text-[#9B9A94]">No country matches “{query}”.</p> : null}
      </div>
    </>
  )
}

export function CountrySelect({
  value,
  onChange,
  placeholder = "Choose a country",
}: {
  value: CountryCode | null
  onChange: (country: Country) => void
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const selected = value ? allCountries().find((country) => country.code === value) : null

  return (
    <div ref={ref} className="relative" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false) }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        data-open={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true) } }}
        className={FIELD}
      >
        {selected ? <Flag code={selected.code} /> : null}
        <span className={`flex-1 truncate ${selected ? "" : "text-[#9B9A94]"}`}>{selected?.name || placeholder}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#9B9A94] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className={PANEL} onClick={stopLabel}>
          <CountryList selected={value} onPick={(country) => { onChange(country); setOpen(false) }} />
        </div>
      ) : null}
    </div>
  )
}

// ─── Phone ──────────────────────────────────────────────────────────────────

/**
 * A phone field with a country-code picker. Shows the number formatted for that country as it's typed,
 * and reports it in international format (+995 555 12 34 56) for saving.
 */
export function PhoneInput({
  value,
  onChange,
  defaultCountry,
  leading,
}: {
  value: string
  onChange: (international: string) => void
  defaultCountry: CountryCode | null
  leading?: ReactNode
}) {
  const [country, setCountry] = useState<CountryCode>(defaultCountry || "US")
  const [countryTouched, setCountryTouched] = useState(false)
  const [national, setNational] = useState(() => {
    const parsed = value ? parsePhoneNumberFromString(value) : undefined
    return parsed ? parsed.formatNational() : ""
  })
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))

  // Follow the institution's country until the person picks a code themselves.
  useEffect(() => {
    if (defaultCountry && !countryTouched && defaultCountry !== country) {
      setCountry(defaultCountry)
      emit(national, defaultCountry)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultCountry])

  function emit(text: string, code: CountryCode) {
    const digits = text.replace(/\D/g, "")
    if (!digits) { onChange(""); return }
    const parsed = parsePhoneNumberFromString(text, code)
    onChange(parsed ? parsed.formatInternational() : `+${getCountryCallingCode(code)} ${digits}`)
  }

  function onType(text: string) {
    // A number typed or pasted with "+" picks its own country as soon as the code is recognised.
    if (text.trim().startsWith("+")) {
      const typer = new AsYouType()
      const formatted = typer.input(text.replace(/[^\d+]/g, ""))
      const detected = typer.getCountry()
      if (detected) {
        setCountry(detected)
        setCountryTouched(true)
        const parsed = parsePhoneNumberFromString(formatted)
        const nationalPart = parsed ? parsed.formatNational() : formatted.replace(/^\+\d+\s*/, "")
        setNational(nationalPart)
        onChange(parsed ? parsed.formatInternational() : formatted)
        return
      }
      setNational(formatted || "+")
      return
    }
    let digits = text.replace(/\D/g, "")
    // Backspace over a space or bracket: remove the digit before it, so deleting never gets stuck.
    if (text.length < national.length && digits === national.replace(/\D/g, "")) digits = digits.slice(0, -1)
    const next = digits ? new AsYouType(country).input(digits) : ""
    setNational(next)
    emit(next, country)
  }

  const valid = national ? parsePhoneNumberFromString(national, country)?.isValid() : true

  return (
    <div ref={ref} className="relative">
      <div className={`${FIELD} gap-0 px-0`} data-open={open}>
        {leading}
        <button
          type="button"
          aria-label={`Country code, +${getCountryCallingCode(country)}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex h-full shrink-0 items-center gap-1.5 border-r-[1.5px] border-[#E8E6DF] pl-3.5 pr-2.5 text-sm tabular-nums text-[#0E0F12]"
        >
          <Flag code={country} />
          +{getCountryCallingCode(country)}
          <ChevronDown className="h-3.5 w-3.5 text-[#9B9A94]" />
        </button>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={national}
          onChange={(event) => onType(event.target.value)}
          placeholder={new AsYouType(country).input(examplePhone(country))}
          className="h-full w-full bg-transparent px-3 text-sm tabular-nums text-[#0E0F12] outline-none placeholder:text-[#9B9A94]"
        />
      </div>
      {!valid && national.replace(/\D/g, "").length >= 6 ? (
        <p className="mt-1 text-xs text-[#B45309]">This doesn&apos;t look like a complete number for {allCountries().find((c) => c.code === country)?.name}.</p>
      ) : null}
      {open ? (
        <div className={PANEL} onClick={stopLabel}>
          <CountryList
            selected={country}
            showDial
            onPick={(picked) => {
              setCountry(picked.code)
              setCountryTouched(true)
              setOpen(false)
              const reformatted = new AsYouType(picked.code).input(national.replace(/\D/g, ""))
              setNational(reformatted)
              emit(reformatted, picked.code)
            }}
          />
        </div>
      ) : null}
    </div>
  )
}

// Short sample numbers used only as placeholders.
const EXAMPLES: Partial<Record<CountryCode, string>> = {
  US: "2025550144", GB: "7400123456", GE: "555123456", DE: "15123456789", FR: "612345678", IN: "9123456789",
  CA: "6135550144", AU: "412345678", NL: "612345678", IT: "3123456789", ES: "612345678", TR: "5012345678",
}
function examplePhone(code: CountryCode) {
  return EXAMPLES[code] || "123456789"
}
