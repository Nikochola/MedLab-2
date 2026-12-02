"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { DEMO_BOOKING_URL, buildInstitutionUrl, tryDemoUrl } from "@/app/lib/runtimeUrls"

const navLinks = [
  { label: "RhythmLab", href: "/rhythmlab" },
  { label: "Curriculum", href: "/curriculum" },
  { label: "Security", href: "/security" },
  { label: "Blog", href: "/blog" },
]

const portals = [
  { label: "Faculty", href: "/faculty", text: "Curriculum, analytics and competency reports across your institution" },
  { label: "Educators", href: "/educators", text: "What your teaching staff see: their classes, their students, the week ahead" },
  { label: "Students", href: "/students", text: "What your students practise, and how each attempt is scored" },
]

// The "Portals" menu: a button that opens a small panel, closed by Escape, a click outside or leaving it.
function PortalsMenu({ active }: { active?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)
  const current = portals.some((item) => item.label === active)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false) }
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false) }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey) }
  }, [open])

  return (
    <div ref={ref} className="relative" onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        onMouseEnter={() => setOpen(true)}
        className={`inline-flex items-center gap-1 text-[15px] transition-colors hover:text-[#0E0F12] ${current || open ? "font-semibold text-[#0E0F12]" : "font-medium text-[#6B6A65]"}`}
      >
        Portals
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className={`absolute left-[-16px] top-full pt-3 transition-[opacity,transform] duration-150 ${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"}`}>
        <div className="w-[340px] rounded-[16px] border border-[#E6E8EC] bg-white p-2 shadow-[0_24px_48px_-20px_rgba(20,40,90,0.28)]">
          {portals.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active === item.label ? "page" : undefined}
              className="block rounded-[10px] px-3.5 py-3 transition-colors hover:bg-[#F4F6FA] focus-visible:bg-[#F4F6FA] focus-visible:outline-none"
            >
              <span className={`block text-[15px] ${active === item.label ? "text-[#0066FF]" : "text-[#0E0F12]"} font-semibold`}>{item.label}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-[#6B6A65]">{item.text}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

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
            <PortalsMenu active={active} />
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
        style={{ maxHeight: mobileOpen ? 760 : 0, opacity: mobileOpen ? 1 : 0, transition: "max-height 0.28s ease, opacity 0.2s ease", borderTop: mobileOpen ? "1px solid #E6E8EC" : "none" }}
      >
        <div className="flex flex-col gap-1 px-5 pb-6 pt-2">
          <p className="m-0 pt-3 text-[13px] font-medium text-[#9B9A94]">Portals</p>
          {portals.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`block border-b border-[#F4F6FA] py-3.5 text-[16px] ${active === label ? "font-semibold text-[#0E0F12]" : "font-medium text-[#6B6A65]"}`}
            >
              {label}
            </Link>
          ))}
          <div className="h-3" />
          {navLinks.map(({ label, href }) => (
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
