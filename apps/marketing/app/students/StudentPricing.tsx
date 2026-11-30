"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { buildStudentAppUrl } from "../lib/runtimeUrls"

function signupHref(interval?: "monthly" | "yearly") {
  const next = interval ? `/pricing?${new URLSearchParams({ intent: "checkout", interval, source: "marketing" })}` : "/learn"
  return buildStudentAppUrl(`/student/signup?next=${encodeURIComponent(next)}`)
}

function Check({ color }: { color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mt-0.5 shrink-0" aria-hidden="true">
      <path d="M3 8.5l3.2 3L13 4.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function StudentPricing() {
  const [yearly, setYearly] = useState(true)

  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      note: "No card needed",
      features: ["5 ECG and radiology cases a month", "Clinical reasoning feedback", "Progress tracking"],
      cta: "Start free",
      href: signupHref(),
      featured: false,
    },
    {
      name: "Pro",
      price: yearly ? "$99" : "$12",
      period: yearly ? "per year" : "per month",
      note: yearly ? "Works out at $8.25 a month" : "Billed monthly",
      features: ["Unlimited cases and RhythmLab ECGs", "Full AI patient simulations", "Every specialty unlocked", "Detailed performance analytics", "Downloadable progress reports"],
      cta: "Start 7-day free trial",
      href: signupHref(yearly ? "yearly" : "monthly"),
      featured: true,
    },
  ]

  return (
    <div>
      <div className="mx-auto flex w-fit gap-1 rounded-[12px] bg-white p-1 ring-1 ring-[#E3E8F0]" role="group" aria-label="Billing period">
        {[{ label: "Monthly", value: false }, { label: "Yearly, save 31%", value: true }].map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => setYearly(option.value)}
            aria-pressed={yearly === option.value}
            className={`rounded-[9px] px-4 py-2 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] ${yearly === option.value ? "bg-[#EEF3FF] text-[#0066FF]" : "text-[#6B6A65] hover:text-[#0E0F12]"}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="mx-auto mt-10 grid max-w-[760px] gap-5 md:grid-cols-2">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col rounded-[24px] bg-white p-7 md:p-8 ${plan.featured ? "shadow-[0_1px_0_#C7D9FF,0_32px_64px_-32px_rgba(0,80,220,0.45)] ring-2 ring-[#0066FF]" : "shadow-[0_1px_0_#E3E8F0,0_24px_48px_-32px_rgba(30,60,120,0.3)] ring-1 ring-[#E3E8F0]"}`}
          >
            <p className="m-0 text-[16px] font-bold">{plan.name}</p>
            <p className="m-0 mt-4 flex items-baseline gap-2">
              <span className={`text-[48px] font-bold leading-none tracking-[-0.04em] ${plan.featured ? "text-[#0066FF]" : "text-[#0E0F12]"}`}>{plan.price}</span>
              <span className="text-[15px] text-[#6B6A65]">{plan.period}</span>
            </p>
            <p className="m-0 mt-2 text-[13px] text-[#9B9A94]">{plan.note}</p>
            <ul className="m-0 mt-7 flex-1 list-none space-y-3 p-0">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-3 text-[15px] leading-snug"><Check color={plan.featured ? "#0066FF" : "#9B9A94"} />{feature}</li>
              ))}
            </ul>
            <Button asChild variant={plan.featured ? "default" : "outline"} className="mt-8 w-full"><Link href={plan.href}>{plan.cta}</Link></Button>
          </div>
        ))}
      </div>
    </div>
  )
}
