"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DEMO_BOOKING_URL, buildInstitutionUrl, tryDemoUrl } from "@/app/lib/runtimeUrls"

const navLinks = [
  { label: "RhythmLab", href: "/rhythmlab" },
  { label: "Curriculum", href: "/curriculum" },
  { label: "Security", href: "/security" },
  { label: "Blog", href: "/blog" },
]

export function SharedNavbar({ active }: { active?: string }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="sticky top-0 z-50 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <nav className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-6 px-5 md:px-10" aria-label="Main">
        <div className="flex items-center gap-10">
          <Link href="/" className="shrink-0" aria-label="MedLab home">
            <img src="/logo.svg" alt="MedLab" style={{ height: 20 }} />
          </Link>
          <div className="hidden items-center gap-7 md:flex">
            {navLinks.map(({ label, href }) => (
              <Link
                key={label}
                href={href}
                aria-current={active === label ? "page" : undefined}
                className={`text-[15px] transition-colors hover:text-[#0E0F12] ${active === label ? "font-semibold text-[#0E0F12]" : "font-medium text-[#6B6A65]"}`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/students"
            aria-current={active === "Students" ? "page" : undefined}
            className={`hidden rounded-[9px] px-3 py-2 text-[14px] transition-colors hover:bg-[#F4F6FA] hover:text-[#0E0F12] lg:block ${active === "Students" ? "font-semibold text-[#0E0F12]" : "font-medium text-[#6B6A65]"}`}
          >
            Student? Start free
          </Link>
          <Link href={tryDemoUrl()} className="hidden rounded-[9px] px-3 py-2 text-[14px] font-medium text-[#6B6A65] transition-colors hover:bg-[#F4F6FA] hover:text-[#0E0F12] md:block">
            Try it now
          </Link>
          <Link href={buildInstitutionUrl("/institution/login")} className="hidden rounded-[9px] px-3 py-2 text-[14px] font-semibold text-[#0E0F12] transition-colors hover:bg-[#F4F6FA] md:block">
            Log in
          </Link>
          <Button size="sm" className="hidden md:inline-flex" asChild>
            <Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link>
          </Button>

          <button
            type="button"
            className="-mr-1 flex flex-col justify-center gap-[5px] p-2 md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            <span className="block h-[2px] w-[22px] rounded bg-[#0E0F12] transition-transform duration-200" style={{ transform: mobileOpen ? "translateY(7px) rotate(45deg)" : "none" }} />
            <span className="block h-[2px] w-[22px] rounded bg-[#0E0F12] transition-opacity duration-200" style={{ opacity: mobileOpen ? 0 : 1 }} />
            <span className="block h-[2px] w-[22px] rounded bg-[#0E0F12] transition-transform duration-200" style={{ transform: mobileOpen ? "translateY(-7px) rotate(-45deg)" : "none" }} />
          </button>
        </div>
      </nav>

      <div
        className="overflow-hidden md:hidden"
        style={{ maxHeight: mobileOpen ? 480 : 0, opacity: mobileOpen ? 1 : 0, transition: "max-height 0.28s ease, opacity 0.2s ease", borderTop: mobileOpen ? "1px solid #E6E8EC" : "none" }}
      >
        <div className="flex flex-col gap-1 px-5 pb-6 pt-2">
          {[...navLinks, { label: "Students", href: "/students" }].map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`block border-b border-[#F4F6FA] py-3.5 text-[16px] ${active === label ? "font-semibold text-[#0E0F12]" : "font-medium text-[#6B6A65]"}`}
            >
              {label}
            </Link>
          ))}
          <div className="mt-5 flex flex-col gap-2.5">
            <Button className="w-full" asChild>
              <Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer" onClick={() => setMobileOpen(false)}>Book a demo</Link>
            </Button>
            <Button variant="outline" className="w-full" asChild>
              <Link href={tryDemoUrl()} onClick={() => setMobileOpen(false)}>Try it now, no account</Link>
            </Button>
            <Button variant="outline" className="w-full" asChild>
              <Link href={buildInstitutionUrl("/institution/login")} onClick={() => setMobileOpen(false)}>Log in</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
