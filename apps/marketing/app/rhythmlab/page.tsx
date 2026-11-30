import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { MonitorStrip } from "@/components/ecg/MonitorStrip"
import { RhythmLabLogo } from "@/components/brand/RhythmLabLogo"
import { RhythmLabMonitor } from "@/components/ecg/RhythmLabMonitor"
import { IntervalLab } from "@/components/ecg/IntervalLab"
import { DEMO_BOOKING_URL, buildStudentAppUrl } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "RhythmLab",
  description:
    "RhythmLab is MedLab's ECG and case engine. It generates a realistic 12-lead ECG every time a student asks, builds the patient case around it, and pairs every read with an AI attending.",
  alternates: { canonical: "/rhythmlab" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"
const heading = "m-0 text-balance text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]"
const lede = "m-0 text-[17px] leading-[1.6] text-[#4A4A48]"

const VITALS = [["Heart rate", "38"], ["Blood pressure", "96/58"], ["SpO₂", "97%"], ["Resp. rate", "16"]]

const EXCHANGE: { from: "student" | "attending"; text: string }[] = [
  { from: "student", text: "Regular bradycardia at 38. P waves at about 78 with no fixed relationship to the QRS. Complete heart block. I would stop his bisoprolol." },
  { from: "attending", text: "Good, you saw the P waves marching through. Before the medication list: his pressure is 96/58 and he has fallen twice. What do you need at the bedside right now?" },
  { from: "student", text: "Pads on, atropine 500 micrograms, and call for pacing if he does not respond." },
]

export default function RhythmLabPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="RhythmLab" />
      <main>
        {/* Hero: the animated wordmark, then the live monitor */}
        <section className="px-5 pb-24 pt-16 md:px-10 md:pb-32 md:pt-24">
          <h1 className="sr-only">RhythmLab by MedLab: a new ECG every time a student asks for one</h1>
          <RhythmLabLogo className="mx-auto max-w-[920px]" />
          <div className="mt-10 md:mt-14"><RhythmLabMonitor /></div>
        </section>

        {/* Physiology: drag the intervals */}
        <section className={`${wrap} py-20 md:py-28`}>
          <div className="mx-auto max-w-[980px]">
            <h2 className={`${heading} max-w-[20ch]`}>Built from the physiology up.</h2>
            <p className={`${lede} mt-5 max-w-[56ch]`}>
              RhythmLab does not pick from a folder of scanned tracings. It builds every beat in time, so a long PR is a long PR on the paper. Drag the intervals and measure them yourself.
            </p>
            <div className="mt-12"><IntervalLab /></div>
          </div>
        </section>

        {/* The case and the attending */}
        <section className={`${wrap} py-20 md:py-28`}>
          <h2 className={`${heading} max-w-[22ch]`}>Every tracing comes with a patient.</h2>
          <p className={`${lede} mt-5 max-w-[56ch]`}>
            An ECG on its own is pattern matching. RhythmLab pairs each tracing with a presentation that fits it, then an AI attending questions the read, so students practise deciding what to do, not just naming the rhythm.
          </p>

          <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-16">
            <article aria-label="Example RhythmLab case">
              <h3 className="m-0 text-[22px] font-bold leading-tight tracking-[-0.025em]">Dizziness and two falls in a week</h3>
              <p className="m-0 mt-3 text-[15px] leading-[1.6] text-[#4A4A48]">
                A 74-year-old man is brought in after two falls at home. He felt lightheaded before each one. He takes bisoprolol and amlodipine.
              </p>
              <dl className="m-0 mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                {VITALS.map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-[13px] text-[#6B6A65]">{term}</dt>
                    <dd className="m-0 mt-0.5 text-[22px] font-bold tabular-nums tracking-[-0.02em]">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-7 overflow-hidden rounded-[16px]"><MonitorStrip height={150} fixed="Complete heart block" /></div>
              <p className="m-0 mt-5 text-[15px] font-semibold">What is the rhythm, and what do you do next?</p>
            </article>

            <div>
              <ol className="m-0 flex list-none flex-col gap-4 p-0" aria-label="The student's read and the AI attending's reply">
                {EXCHANGE.map((turn, index) => (
                  <li key={index} className={turn.from === "student" ? "flex flex-col items-end" : "flex flex-col items-start"}>
                    <span className="mb-1.5 text-[13px] font-semibold text-[#6B6A65]">{turn.from === "student" ? "Student" : "AI attending"}</span>
                    <p className={`m-0 max-w-[44ch] rounded-[18px] px-4 py-3 text-[15px] leading-[1.55] ${turn.from === "student" ? "rounded-br-[6px] bg-[#0066FF] text-white" : "rounded-bl-[6px] bg-[#F4F6FA] text-[#0E0F12]"}`}>{turn.text}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-8 border-t-[1.5px] border-[#0E0F12] pt-5">
                <p className="m-0 text-[15px] font-semibold">Feedback</p>
                <p className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">
                  Rhythm and AV dissociation identified correctly. Treat the instability before the cause: an unstable bradycardia needs pads, atropine and pacing first, then the beta-blocker review.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Close */}
        <section className={`${wrap} pb-28 pt-12 text-center md:pb-36 md:pt-16`}>
          <h2 className="mx-auto m-0 max-w-[20ch] text-balance text-[clamp(28px,3.4vw,44px)] font-bold leading-[1.08] tracking-[-0.04em]">Bring RhythmLab to your medical school.</h2>
          <p className="mx-auto m-0 mt-4 max-w-[48ch] text-[17px] leading-[1.6] text-[#4A4A48]">RhythmLab comes with every MedLab workspace, alongside the curriculum and faculty portal.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
            <Button variant="outline" asChild><Link href={buildStudentAppUrl("/student/signup")}>I&apos;m a student</Link></Button>
          </div>
        </section>
      </main>
      <SharedFooter />
    </div>
  )
}
