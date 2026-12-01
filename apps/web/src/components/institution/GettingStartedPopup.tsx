"use client"

// "Set up your workspace": a small card in the bottom-right corner of every portal page, for admins.
// It refetches its progress whenever the page changes, so finished steps tick off as you go.
// Minimise it to a pill, or close it for good; both are remembered in this browser.

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Check, Minus, X } from "lucide-react"

import type { GettingStartedStep } from "@/server/institution/gettingStarted"

type View = "open" | "pill" | "hidden"

export function GettingStartedPopup() {
  const pathname = usePathname()
  const [steps, setSteps] = useState<GettingStartedStep[] | null>(null)
  const [institutionId, setInstitutionId] = useState<string | null>(null)
  // Expanded on Overview, a small pill everywhere else so it never covers the page. Either can be toggled.
  const [view, setView] = useState<View>(pathname === "/institution/overview" ? "open" : "pill")
  useEffect(() => { setView((current) => (current === "hidden" ? current : pathname === "/institution/overview" ? "open" : "pill")) }, [pathname])

  const storageKey = institutionId ? `medlab:getting-started:${institutionId}` : null

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/institution/getting-started", { cache: "no-store" })
      if (!response.ok) return
      const data = (await response.json()) as { steps: GettingStartedStep[] | null; institutionId?: string }
      setSteps(data.steps)
      if (data.institutionId) setInstitutionId(data.institutionId)
    } catch {
      // Offline or signed out: leave the card as it was.
    }
  }, [])

  useEffect(() => { void load() }, [load, pathname])
  useEffect(() => {
    const onFocus = () => void load()
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [load])

  useEffect(() => {
    if (!storageKey) return
    try {
      if (window.localStorage.getItem(storageKey) === "hidden") setView("hidden")
    } catch { /* private mode */ }
  }, [storageKey])

  function change(next: View) {
    setView(next)
    // Only closing for good is remembered; expanding and minimising are per page.
    if (!storageKey || next !== "hidden") return
    try { window.localStorage.setItem(storageKey, "hidden") } catch { /* private mode */ }
  }

  if (!steps || view === "hidden") return null
  const doneCount = steps.filter((step) => step.done).length
  const next = steps.findIndex((step) => !step.done)
  if (next === -1) return null
  const current = steps[next]

  if (view === "pill") {
    return (
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-1 rounded-full border-[1.5px] border-[#E8E6DF] bg-white py-1.5 pl-1.5 pr-2 text-[#0E0F12]">
        <button type="button" onClick={() => change("open")} className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-sm font-medium">
          <ProgressRing done={doneCount} total={steps.length} />
          Set up your workspace
        </button>
        <button type="button" onClick={() => change("hidden")} aria-label="Close set-up guide" className="rounded-full p-1.5 text-[#9B9A94] hover:bg-[#F4F6FA] hover:text-[#0E0F12]">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    )
  }

  return (
    <section aria-label="Set up your workspace" className="fixed bottom-5 right-5 z-40 w-[min(340px,calc(100vw-2.5rem))] rounded-[16px] border-[1.5px] border-[#E8E6DF] bg-white p-5 text-[#0E0F12] shadow-[0_12px_32px_-16px_rgba(14,15,18,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <ProgressRing done={doneCount} total={steps.length} size={36} />
          <div>
            <h2 className="text-[15px] font-semibold leading-tight">Set up your workspace</h2>
            <p className="mt-0.5 text-xs text-[#8a8881]">{doneCount} of {steps.length} steps done</p>
          </div>
        </div>
        <button type="button" onClick={() => change("pill")} aria-label="Minimise set-up guide" className="-mr-1.5 -mt-1 rounded-full p-1.5 text-[#9B9A94] hover:bg-[#F4F6FA] hover:text-[#0E0F12]">
          <Minus className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 rounded-[12px] bg-[#F4F6FA] p-4">
        <p className="text-xs text-[#8a8881]">Next step</p>
        <p className="mt-1 text-[15px] font-semibold">{current.title}</p>
        <p className="mt-1 text-[13px] leading-5 text-[#6B6A65]">{current.detail}</p>
        <Link href={current.href} className="institution-button-primary mt-3.5 h-9 px-3.5 text-[13px]">
          {current.action} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ol className="mt-4 space-y-2.5">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-center gap-3 text-[13px]">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${step.done ? "bg-[#16A34A] text-white" : index === next ? "border-[1.5px] border-[#0066FF] text-[#0066FF]" : "border-[1.5px] border-[#D3D8E2] text-[#9B9A94]"}`}>
              {step.done ? <Check className="h-3 w-3" strokeWidth={3} /> : <span className="text-[10px] font-semibold">{index + 1}</span>}
            </span>
            <span className={step.done ? "text-[#9B9A94] line-through decoration-[#D3D8E2]" : index === next ? "font-medium text-[#0E0F12]" : "text-[#6B6A65]"}>{step.title}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function ProgressRing({ done, total, size = 22 }: { done: number; total: number; size?: number }) {
  const stroke = size > 30 ? 3.5 : 3
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E8EBF1" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#0066FF" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - done / total)} className="transition-[stroke-dashoffset] duration-500" />
    </svg>
  )
}
