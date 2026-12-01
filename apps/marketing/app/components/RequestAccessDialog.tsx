"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { DEMO_BOOKING_URL } from "../lib/runtimeUrls"

// Local testing only: lets the team walk through the flow with personal addresses. Never true in production.
const allowPersonalEmail = process.env.NODE_ENV === "development"

const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "pm.me",
  "gmx.com",
  "mail.com",
  "zoho.com",
])

function isPersonalEmail(email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] || ""
  return PERSONAL_DOMAINS.has(domain)
}

type Intent = "pilot" | "access"

const COPY: Record<Intent, { eyebrow: string; title: string; body: string; submit: string }> = {
  pilot: {
    eyebrow: "Semester pilot",
    title: "Start a semester pilot",
    body: "Tell us about the course you'd like to run MedLab in. We'll reply within one business day with a pilot agreement and a setup call.",
    submit: "Request pilot",
  },
  access: {
    eyebrow: "Institution access",
    title: "Tell us about your program",
    body: "Institution workspaces are set up by the MedLab team. Share a few details and we'll reply within one business day.",
    submit: "Request access",
  },
}

const labelStyle = "mb-1.5 block text-[12px] font-semibold text-[#4A4A48]"
const inputStyle = "h-11 w-full rounded-[9px] border-[1.5px] border-[#D9DCE1] bg-white px-3.5 text-sm text-[#0E0F12] outline-none transition focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/15"

export function RequestAccessDialog(input: {
  triggerLabel: string
  triggerClassName: string
  intent?: Intent
  /** Open automatically when the URL has ?requestAccess=1 (only one dialog per page should set this). */
  openFromQuery?: boolean
}) {
  const intent = input.intent || "access"
  const copy = COPY[intent]
  const searchParams = useSearchParams()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<"idle" | "submitting" | "submitted">("idle")
  const [error, setError] = useState<string | null>(null)
  const [workEmail, setWorkEmail] = useState("")
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (input.openFromQuery && searchParams.get("requestAccess") === "1") setOpen(true)
  }, [input.openFromQuery, searchParams])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false) }
    document.addEventListener("keydown", onKey)
    dialogRef.current?.querySelector<HTMLInputElement>("input")?.focus()
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  const personalEmailWarning = useMemo(() => {
    if (!workEmail || !workEmail.includes("@")) return null
    return isPersonalEmail(workEmail) && !allowPersonalEmail ? "Please use your institutional email address." : null
  }, [workEmail])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)
    const message = String(formData.get("message") || "").trim()
    const payload = {
      fullName: String(formData.get("fullName") || ""),
      workEmail: String(formData.get("workEmail") || ""),
      institutionName: String(formData.get("institutionName") || ""),
      institutionType: String(formData.get("institutionType") || ""),
      estimatedStudents: Number(formData.get("estimatedStudents") || 0),
      message: intent === "pilot" ? `[Semester pilot request] ${message}`.trim() : message,
      wantsMeeting: true,
    }

    if (isPersonalEmail(payload.workEmail) && !allowPersonalEmail) {
      setError("Please use your institutional email address.")
      return
    }

    setStatus("submitting")
    try {
      const response = await fetch("/api/request-access", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(json.error || "Your request could not be sent. Please try again or email hello@medlabinteractive.com.")
        setStatus("idle")
        return
      }
      setStatus("submitted")
    } catch {
      setError("Your request could not be sent. Please try again or email hello@medlabinteractive.com.")
      setStatus("idle")
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={input.triggerClassName}>
        {input.triggerLabel}
      </button>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#0E0F12]/50 px-4 py-8" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="request-access-title" className="relative w-full max-w-[620px] rounded-[20px] border border-[#E6E8EC] bg-white p-6 text-left shadow-[0_40px_120px_-50px_rgba(14,15,18,0.55)] md:p-8">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[#6B6A65] transition hover:bg-[#F5F6F8]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>

            {status === "submitted" ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF3FF]">
                  <svg width="20" height="20" viewBox="0 0 14 14" fill="none"><path d="M2.5 7l3.5 3.5 5.5-7" stroke="#0066FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
                <h2 id="request-access-title" className="mt-5 text-[26px] font-bold tracking-[-0.03em] text-[#0E0F12]">Request received</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#6B6A65]">
                  We&apos;ll reply within one business day. If you&apos;d like to move faster, pick a time for a 30-minute call now.
                </p>
                <a href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer" className="mt-6 inline-flex h-11 items-center justify-center rounded-[9px] border-[1.5px] border-[#0047CC] bg-[#0066FF] px-6 text-sm font-semibold text-white shadow-[0_3px_0_#0047CC] transition hover:brightness-110">
                  Book a call
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#0066FF]">{copy.eyebrow}</p>
                  <h2 id="request-access-title" className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.035em] text-[#0E0F12]">{copy.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#6B6A65]">{copy.body}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className={labelStyle}>Full name</span>
                    <input name="fullName" required autoComplete="name" className={inputStyle} />
                  </label>
                  <label className="block">
                    <span className={labelStyle}>Institutional email</span>
                    <input name="workEmail" type="email" required autoComplete="email" value={workEmail} onChange={(event) => setWorkEmail(event.target.value)} className={inputStyle} />
                    {personalEmailWarning ? <span className="mt-1.5 block text-xs font-medium text-[#C2410C]">{personalEmailWarning}</span> : null}
                  </label>
                  <label className="block md:col-span-2">
                    <span className={labelStyle}>Institution</span>
                    <input name="institutionName" required autoComplete="organization" className={inputStyle} />
                  </label>
                  <label className="block">
                    <span className={labelStyle}>Institution type</span>
                    <select name="institutionType" defaultValue="Medical School" className={inputStyle}>
                      <option>Medical School</option>
                      <option>University</option>
                      <option>Hospital</option>
                      <option>Residency Program</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className={labelStyle}>{intent === "pilot" ? "Students in the pilot course" : "Estimated students"}</span>
                    <input name="estimatedStudents" type="number" min="1" required className={inputStyle} />
                  </label>
                  <label className="block md:col-span-2">
                    <span className={labelStyle}>{intent === "pilot" ? "Which course or block? (optional)" : "What would you like to use MedLab for? (optional)"}</span>
                    <textarea name="message" rows={3} placeholder={intent === "pilot" ? "e.g. Year 2 cardiology block, starting February" : ""} className={`${inputStyle} h-auto py-3`} />
                  </label>
                </div>

                {error ? <p className="rounded-[10px] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">{error}</p> : null}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#9B9A94]">We reply within one business day.</p>
                  <button type="submit" disabled={status === "submitting"} className="inline-flex h-11 items-center justify-center rounded-[9px] border-[1.5px] border-[#0047CC] bg-[#0066FF] px-6 text-sm font-semibold text-white shadow-[0_3px_0_#0047CC] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
                    {status === "submitting" ? "Sending…" : copy.submit}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
