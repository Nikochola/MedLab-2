import Link from "next/link"
import { CaretRight } from "@phosphor-icons/react/dist/ssr"

import { RhythmStrip } from "@/components/demo/RhythmStrip"
import { Button } from "@/components/ui/button"
import { XRAY_CREDIT } from "@/lib/xray/library"
import { buildMarketingUrl } from "@/lib/runtimeUrls"

// Opens the demo request form on the marketing site.
const BOOKING_URL = buildMarketingUrl("/?bookDemo=1")

type Session = { href: string; title: string; text: string; time: string }

const ECG: Session[] = [
  { href: "/demo/ecg/case", title: "Case", text: "Students take the history, read the 12-lead, then write a full report that the tutor marks.", time: "About 6 minutes" },
  { href: "/demo/ecg/simulation", title: "Simulation", text: "The tutor takes students through rate, rhythm, axis, intervals and diagnosis, one step at a time.", time: "About 4 minutes" },
]

const XRAY: Session[] = [
  { href: "/demo/xray/case", title: "Case", text: "Students read the history and the film, then write a structured radiology report for review.", time: "About 5 minutes" },
  { href: "/demo/xray/simulation", title: "Simulation", text: "The tutor asks about projection, pattern, location and impression, and checks each answer.", time: "About 4 minutes" },
]

function Sessions({ items }: { items: Session[] }) {
  return (
    <ul className="divide-y divide-[#EFEDE7] border-t border-[#EFEDE7]">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#F7F9FF] focus-visible:bg-[#F7F9FF] focus-visible:outline-none">
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-2">
                <span className="text-[15px] font-semibold text-[#0E0F12] group-hover:text-[#0066FF]">{item.title}</span>
                <span className="text-xs text-[#9B9A94]">{item.time}</span>
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-[#6B6A65]">{item.text}</p>
            </div>
            <CaretRight size={16} weight="bold" className="shrink-0 text-[#C5C3BB] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0066FF]" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function DemoPage() {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-[1080px] flex-col px-4 sm:px-8">
      <header className="flex h-16 items-center justify-between">
        <a href="https://medlabinteractive.com" aria-label="MedLab home">
          <img src="/images/logo_black.svg" alt="MedLab" style={{ height: 19 }} />
        </a>
        <Button asChild size="sm">
          <a href={BOOKING_URL}>Book a demo</a>
        </Button>
      </header>

      <section className="pb-10 pt-10 sm:pb-14 sm:pt-16">
        <h1 className="max-w-[640px] text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[52px]">
          See what your students do in MedLab.
        </h1>
        <p className="mt-4 max-w-[520px] text-[16px] leading-relaxed text-[#6B6A65]">
          Four short sessions, exactly as students use them: read an ECG or a chest film while the tutor checks each step. Nothing you enter is saved.
        </p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <article className="overflow-hidden rounded-[18px] border-[1.5px] border-[#E8E6DF] bg-white">
          <div className="h-[168px] border-b border-[#F3C6CD]">
            <RhythmStrip />
          </div>
          <div className="px-5 pb-4 pt-5">
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">12-lead ECG</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#6B6A65]">A new tracing each time, from normal sinus rhythm to heart block, STEMI and arrhythmias.</p>
          </div>
          <Sessions items={ECG} />
        </article>

        <article className="overflow-hidden rounded-[18px] border-[1.5px] border-[#E8E6DF] bg-white">
          <div className="relative flex h-[168px] items-center justify-center overflow-hidden bg-[#0A0A0B]">
            <img src="/xray/library/nih_00023058_004.webp" alt="" className="h-[150%] w-auto translate-y-[14%] object-cover opacity-95" />
            <span className="absolute bottom-2 right-3 text-[10px] text-white/45">{XRAY_CREDIT}</span>
          </div>
          <div className="px-5 pb-4 pt-5">
            <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Chest X-ray</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#6B6A65]">Real adult radiographs, each checked by our reviewers: effusions, cardiomegaly, consolidation and more.</p>
          </div>
          <Sessions items={XRAY} />
        </article>
      </div>

      <footer className="mt-auto flex flex-col gap-2 pb-8 pt-14 text-xs text-[#9B9A94] sm:flex-row sm:items-center sm:justify-between">
        <p>For teaching only. Not for clinical decisions.</p>
        <p>
          <a href="https://medlabinteractive.com/institutions" className="font-medium text-[#0066FF] hover:underline">How MedLab works for institutions</a>
        </p>
      </footer>
    </main>
  )
}
