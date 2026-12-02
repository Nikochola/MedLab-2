"use client"

// Product shots of the MedLab faculty portal (real screens, framed mockups).

import { useState } from "react"

export type Shot = "overview" | "analytics" | "library" | "report"

const SHOTS: Record<Shot, { label: string; src: string; alt: string }> = {
  overview: { label: "Overview", src: "/images/product/overview.webp", alt: "MedLab faculty portal overview with recent student activity, rollout status and classes" },
  analytics: { label: "Cohort analytics", src: "/images/product/analytics.webp", alt: "MedLab analytics: activity per day, hardest units and student progress" },
  library: { label: "Curriculum & semester plans", src: "/images/product/case-library.webp", alt: "MedLab case library with ECG rhythm strips per unit and semester plans" },
  report: { label: "Competency report", src: "/images/product/competency-report.webp", alt: "MedLab clinical reasoning competency report by competency and student" },
}

const ORDER: Shot[] = ["overview", "analytics", "library", "report"]

export function ProductShot({ shot, priority = false }: { shot: Shot; priority?: boolean }) {
  const item = SHOTS[shot]
  return (
    <img
      src={item.src}
      alt={item.alt}
      width={2000}
      height={shot === "overview" ? 1250 : 1703}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className="mx-auto block h-auto w-full max-w-[1040px]"
    />
  )
}

/** Kept for existing imports; renders the product shot for the old screen names. */
export function PortalFrame({ screen }: { screen: "analytics" | "library" | "report"; compact?: boolean }) {
  return <ProductShot shot={screen} />
}

export function PortalShowcase() {
  const [shot, setShot] = useState<Shot>("overview")
  return (
    <div>
      <div role="tablist" aria-label="Faculty portal screens" className="mb-6 flex flex-wrap justify-center gap-2">
        {ORDER.map((key) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={shot === key}
            onClick={() => setShot(key)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] focus-visible:ring-offset-2 ${shot === key ? "border-[#0047CC] bg-[#0066FF] text-white shadow-[0_3px_0_#0047CC]" : "border-[#D9DCE1] bg-white text-[#4A4A48] hover:border-[#B9C0CA]"}`}
          >
            {SHOTS[key].label}
          </button>
        ))}
      </div>
      <ProductShot shot={shot} priority />
      <p className="mt-2 text-center text-xs text-[#9B9A94]">Shown with demo data.</p>
      {/* Preload the other shots so switching tabs is instant. */}
      <div aria-hidden="true" className="hidden">
        {ORDER.filter((key) => key !== shot).map((key) => <img key={key} src={SHOTS[key].src} alt="" decoding="async" />)}
      </div>
    </div>
  )
}
