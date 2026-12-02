import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { SEMESTER_TEMPLATES } from "@medlab/curriculum"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { FAQAccordion } from "@/components/sections/FAQAccordion"
import { MonitorStrip } from "@/components/ecg/MonitorStrip"
import { ProductShot, type Shot } from "@/components/portal/PortalReplica"
import { XrayFilm } from "@/components/radiology/XrayFilm"
import { RadiologyViewer } from "@/components/radiology/RadiologyViewer"
import { RequestAccessDialog } from "./components/RequestAccessDialog"
import { DEMO_BOOKING_URL, tryDemoUrl } from "./lib/runtimeUrls"

export const metadata: Metadata = {
  title: { absolute: "MedLab | The clinical reasoning platform for medical schools" },
  description:
    "MedLab is clinical reasoning software for medical schools. Students practise on clinician-reviewed ECG and chest X-ray cases with an AI tutor; faculty assign work, apply semester plans and report cohort competency for curriculum review and accreditation.",
  alternates: { canonical: "/" },
}

const outlineClass =
  "inline-flex items-center justify-center whitespace-nowrap font-semibold transition-all bg-white text-[#0E0F12] border-[1.5px] border-[#D8D5CC] shadow-[0_3px_0_#D8D5CC] rounded-[9px] hover:bg-[#F4F6FA] active:translate-y-[3px] active:shadow-none px-[30px] py-[13px] text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] focus-visible:ring-offset-2"

const primaryClass =
  "inline-flex w-full items-center justify-center whitespace-nowrap font-semibold transition-all bg-[#0066FF] text-white border-[1.5px] border-[#0047CC] shadow-[0_3px_0_#0047CC] rounded-[9px] hover:brightness-110 active:translate-y-[3px] active:shadow-none px-[30px] py-[13px] text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] focus-visible:ring-offset-2"

function PilotButton({ label = "Start a semester pilot", openFromQuery = false, className = outlineClass }: { label?: string; openFromQuery?: boolean; className?: string }) {
  return (
    <Suspense fallback={<span className={className}>{label}</span>}>
      <RequestAccessDialog intent="pilot" triggerLabel={label} triggerClassName={className} openFromQuery={openFromQuery} />
    </Suspense>
  )
}

function Actions({ openFromQuery = false }: { openFromQuery?: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
      <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
      <PilotButton openFromQuery={openFromQuery} />
    </div>
  )
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section>
      <div className={`${wrap} flex flex-col items-center pb-14 pt-14 text-center md:pb-16 md:pt-20`}>
        <Link
          href="/rhythmlab"
          className="inline-flex items-center gap-3 rounded-full border border-[#E3E6EB] bg-white py-1.5 pl-1.5 pr-2 text-[14px] text-[#0E0F12] transition-colors hover:bg-[#F7F8FA] md:text-[15px]"
        >
          <span className="rounded-full bg-[#EAF1FF] px-2.5 py-1 text-[13px] font-semibold text-[#0066FF]">New</span>
          <span className="font-semibold">RhythmLab</span>
          <span className="hidden text-[#6B6A65] sm:inline">Unlimited 12-lead ECGs</span>
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#F4F6FA]" aria-hidden="true"><ArrowUpRight /></span>
        </Link>
        <h1 className="m-0 mt-8 max-w-[15ch] text-balance text-[clamp(42px,6.4vw,88px)] font-bold leading-[0.98] tracking-[-0.05em] text-[#0E0F12]">
          Clinical reasoning, practised by every student.
        </h1>
        <p className="m-0 mt-6 max-w-[54ch] text-[18px] leading-[1.6] text-[#4A4A48] md:text-[19px]">
          Guideline-based cases, unlimited ECGs, chest radiology and a faculty portal that turns every attempt into evidence of how your students reason.
        </p>
        <div className="mt-9">
          <Actions openFromQuery />
        </div>
        <p className="m-0 mt-5 text-[15px] text-[#6B6A65]">
          Or <Link href={tryDemoUrl()} className="font-semibold text-[#0066FF] hover:underline">try an ECG or chest X-ray now</Link>, no account needed.
        </p>
      </div>
      <HeroCards />
    </section>
  )
}

// ─── Hero cards: the product, one surface per card ────────────────────────────

const card = "relative flex flex-col overflow-hidden rounded-[28px] bg-[#F4F6FA]"

function ArrowUpRight() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
  )
}

function CardFooter({ label, href }: { label: string; href: string }) {
  return (
    <div className="relative z-[1] flex items-center justify-between px-6 pb-5 pt-4 md:px-7 md:pb-6">
      <span className="text-[19px] font-semibold tracking-[-0.02em] text-[#0E0F12]">{label}</span>
      <Link href={href} className="group inline-flex items-center gap-1.5 text-[17px] font-medium text-[#0E0F12] hover:text-[#0066FF]">
        Explore
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Link>
    </div>
  )
}

const EXCHANGE: { from: "student" | "attending"; text: string }[] = [
  { from: "attending", text: "Heart rate 38, BP 96/58, two falls this week. What does the strip show?" },
  { from: "student", text: "P waves march through. No relationship to the QRS." },
  { from: "attending", text: "So what is your diagnosis, and what do you do first?" },
  { from: "student", text: "Complete heart block. Pads on, atropine, prepare to pace." },
  { from: "attending", text: "Good. Why might atropine not work here?" },
]

function CasesCard() {
  return (
    <div className={`${card} h-[420px]`}>
      <div className="relative flex-1 overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 px-5 pb-2 md:px-6">
          {EXCHANGE.map((line, i) => (
            <p
              key={i}
              className={`m-0 max-w-[85%] rounded-[18px] px-4 py-2.5 text-[14.5px] leading-[1.45] ${line.from === "student" ? "self-end bg-[#0066FF] text-white" : "self-start bg-white text-[#0E0F12]"}`}
            >
              {line.text}
            </p>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#F4F6FA] to-transparent" />
      </div>
      <CardFooter label="Cases" href="/curriculum" />
    </div>
  )
}

function RhythmCard() {
  return (
    <div className={`${card} h-[420px]`}>
      <div className="flex items-center justify-between px-6 pt-5 text-[14px] md:px-7">
        <span className="flex items-center gap-2 font-semibold text-[#0E0F12]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#E0245E]" aria-hidden="true" />
          Live tracing
        </span>
        <span className="text-[#6B6A65]">Generated, never repeated</span>
      </div>
      <div className="mx-4 mt-4 flex-1 overflow-hidden rounded-[18px] bg-[#FDE8EB]">
        <MonitorStrip height={276} />
      </div>
      <CardFooter label="RhythmLab" href="/rhythmlab" />
    </div>
  )
}

const REPORT = [
  { label: "Completed", value: "138 of 150 students" },
  { label: "Average score", value: "81%, up from 64%" },
  { label: "Flagged", value: "9 below threshold" },
]

function ReportCard() {
  return (
    <div className={`${card} h-[420px]`}>
      <div className="flex flex-1 flex-col justify-end gap-4 px-5 pb-2 md:px-6">
        <p className="m-0 max-w-[92%] rounded-[18px] bg-white px-4 py-3 text-[15px] leading-[1.45] text-[#0E0F12]">
          Week 4 of the ECG block closed on Friday. Nine students are below threshold on recognising urgency.
        </p>
        <p className="m-0 flex items-center justify-center gap-2 text-[14px] text-[#6B6A65]">
          Report ready <span className="font-semibold text-[#0E0F12]">Cardiology, Year 3</span>
        </p>
        <ul className="m-0 list-none space-y-2.5 rounded-[18px] bg-white p-4 text-[15px]">
          {REPORT.map((row) => (
            <li key={row.label} className="flex items-baseline gap-2.5">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0 translate-y-[1px] text-[#0066FF]"><path d="M2.5 7.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="font-semibold text-[#0E0F12]">{row.label}</span>
              <span className="text-[#4A4A48]">{row.value}</span>
            </li>
          ))}
        </ul>
      </div>
      <CardFooter label="Reports" href="/faculty" />
    </div>
  )
}

function PortalCard() {
  return (
    <div className={`${card} h-[380px] md:h-[460px]`}>
      <div className="relative flex-1 overflow-hidden pl-6 pt-6 md:pl-8 md:pt-8">
        <img
          src="/images/product/overview.webp"
          alt="MedLab faculty portal overview: active students, what is due this week, recent student activity and classes"
          width={2000}
          height={1250}
          className="!m-0 block w-[160%] max-w-none rounded-tl-[14px] ring-1 ring-[#E3E8F0] md:w-[125%]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#F4F6FA] to-transparent" />
      </div>
      <CardFooter label="Faculty portal" href="/faculty" />
    </div>
  )
}

function RadiologyCard() {
  return (
    <div className={`${card} h-[380px] md:h-[460px]`}>
      <div className="relative flex flex-1 items-start justify-center overflow-hidden px-4 pt-4">
        <XrayFilm
          src="/images/xray/nih_00010610_003.webp"
          alt="Chest X-ray showing right mid zone consolidation"
          label="Chest X-ray, PA"
          marker={{ x: 0.32, y: 0.5 }}
          className="aspect-square h-full max-w-full rounded-[18px]"
        />
        <p className="absolute bottom-4 left-8 right-8 m-0 rounded-[14px] bg-white/95 px-4 py-2.5 text-[14.5px] leading-[1.4] text-[#0E0F12]">
          <span className="font-semibold">Your finding:</span> right mid zone consolidation
        </p>
      </div>
      <CardFooter label="Radiology" href="#radiology" />
    </div>
  )
}

function PlanCard() {
  const plan = SEMESTER_TEMPLATES[0]
  return (
    <div className={`${card} h-[380px] md:h-[460px]`}>
      <div className="relative flex-1 overflow-hidden px-5 pt-6 md:px-7 md:pt-8">
        <p className="m-0 text-[14px] text-[#6B6A65]">Semester plan</p>
        <p className="m-0 mt-1 text-[22px] font-bold tracking-[-0.03em] text-[#0E0F12]">{plan.title}</p>
        <ol className="m-0 mt-5 list-none space-y-2 p-0">
          {plan.weeks.map((week) => (
            <li key={week.week} className="flex items-center gap-4 rounded-[14px] bg-white px-4 py-3 text-[15px]">
              <span className="w-14 shrink-0 font-semibold tabular-nums text-[#0066FF]">Week {week.week}</span>
              <span className="truncate text-[#0E0F12]">{week.title}</span>
            </li>
          ))}
        </ol>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#F4F6FA] to-transparent" />
      </div>
      <CardFooter label="Curriculum" href="/curriculum" />
    </div>
  )
}

function HeroCards() {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-3 px-3 md:gap-4 md:px-5">
      <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
        <CasesCard />
        <RhythmCard />
        <ReportCard />
      </div>
      <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="md:col-span-2 lg:col-span-1"><PortalCard /></div>
        <RadiologyCard />
        <PlanCard />
      </div>
    </div>
  )
}

// ─── How faculty use it ───────────────────────────────────────────────────────

const USES: { shot: Shot; title: string; body: string; points: string[] }[] = [
  {
    shot: "library",
    title: "Drop a ready-made block into your syllabus.",
    body: "Every unit is mapped to a body system, a year level and the competencies it assesses. Pick a semester plan, choose a class and a start date, and MedLab sets one assignment per week with deadlines.",
    points: [`${SEMESTER_TEMPLATES.length} semester plans for cardiology and chest radiology`, "Objectives written into each assignment", "Single units for tutorials or revision weeks"],
  },
  {
    shot: "analytics",
    title: "See who is falling behind while there is still time.",
    body: "Faculty see activity, completion and scores by class, the units the cohort finds hardest, and every student who has not started. Educators see only their own students.",
    points: ["Students who need a look are listed first", "Hardest units across the cohort", "CSV exports for every class"],
  },
  {
    shot: "report",
    title: "Bring evidence to curriculum review.",
    body: "The competency report turns a semester of practice into a clear picture of how each student reasons across five competencies, with score change over the period. Print it or export it.",
    points: ["Cohort and per-student competency scores", "Students below threshold flagged", "Doubles as your end-of-pilot report"],
  },
]

const FACULTY = [
  { title: "Only their own students", body: "Educators see the classes and students they teach. Administrators see the whole institution." },
  { title: "No marking load", body: "Every attempt is scored and given first-pass feedback automatically, so faculty review patterns, not piles of submissions." },
  { title: "Fits around teaching", body: "Use MedLab as pre-reading before a tutorial, weekly practice inside a block, or targeted revision before exams." },
]

function Uses() {
  return (
    <section id="faculty" className="mt-16 scroll-mt-20 px-3 md:mt-24 md:px-5">
      <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[linear-gradient(180deg,#F4F6FA_0%,#EEF3FF_100%)] py-20 md:py-28">
      <div className={wrap}>
        <h2 className="m-0 max-w-[18ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.04] tracking-[-0.04em] text-[#0E0F12]">
          Built around how faculty actually teach.
        </h2>
        <div className="mt-14 flex flex-col gap-20 md:mt-20 md:gap-28">
          {USES.map((use, index) => (
            <article key={use.shot} className={`grid items-center gap-8 lg:gap-14 ${index % 2 === 1 ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]" : "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"}`}>
              <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                <h3 className="m-0 max-w-[20ch] text-[clamp(24px,2.4vw,32px)] font-bold leading-[1.12] tracking-[-0.03em] text-[#0E0F12]">{use.title}</h3>
                <p className="m-0 mt-4 max-w-[52ch] text-[16px] leading-[1.65] text-[#4A4A48]">{use.body}</p>
                <ul className="m-0 mt-6 list-none space-y-2.5 p-0">
                  {use.points.map((point) => (
                    <li key={point} className="flex gap-3 text-[15px] leading-snug text-[#0E0F12]">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066FF]" aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`${index % 2 === 1 ? "lg:order-1" : ""}`}>
                <ProductShot shot={use.shot} />
              </div>
            </article>
          ))}
        </div>

        <div className="mt-20 grid gap-5 md:mt-28 md:grid-cols-3">
          {FACULTY.map((item) => (
            <div key={item.title} className="rounded-[20px] bg-white/80 p-6">
              <h3 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#0E0F12]">{item.title}</h3>
              <p className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
      </div>
    </section>
  )
}

// ─── RhythmLab ─────────────────────────────────────────────────────────────────

function RhythmLab() {
  const points = [
    "A new 12-lead for every attempt, so there is no answer key to memorise",
    "PR, QRS and QT intervals, AV blocks and ST changes drawn to scale",
    "An AI attending that questions each interpretation",
  ]
  return (
    <section id="rhythmlab" className="scroll-mt-20 py-20 md:py-28">
      <div className={wrap}>
        <p className="m-0 flex items-center gap-2 text-[16px] font-semibold text-[#0066FF]">
          <svg width="20" height="14" viewBox="0 0 20 14" fill="none" aria-hidden="true"><path d="M1 8h4l2-6 3 11 2.5-8 1.5 3H19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          RhythmLab
        </p>
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-16">
          <h2 className="m-0 max-w-[16ch] text-[clamp(34px,4.4vw,56px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
            A new ECG every time a student asks.
          </h2>
          <div className="lg:pt-2">
            <ul className="m-0 list-none space-y-3 p-0">
              {points.map((point) => (
                <li key={point} className="flex gap-3 text-[16px] leading-snug text-[#0E0F12]">
                  <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066FF]" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            <Link href="/rhythmlab" className="mt-6 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">See how RhythmLab works</Link>
          </div>
        </div>
        <div className="mt-14">
          <img
            src="/images/product/rhythmlab-monitor.webp"
            alt="A RhythmLab 12-lead ECG with a lead II rhythm strip, shown on a clinical monitor"
            width={1971}
            height={1098}
            loading="lazy"
            decoding="async"
            className="mx-auto block h-auto w-full max-w-[1100px]"
          />
          <p className="m-0 mt-6 text-center text-[15px] text-[#6B6A65]">
            Every tracing is generated fresh. <Link href="/rhythmlab#try" className="font-semibold text-[#0066FF] hover:underline">Try it yourself</Link>
          </p>
        </div>
      </div>
    </section>
  )
}

// ─── Radiology ────────────────────────────────────────────────────────────────

function Radiology() {
  const points = [
    "Real adult chest radiographs, each one verified through a multi-stage agentic review workflow",
    "Twelve units, from film quality and the ABCDE approach to lines and tubes",
    "Students mark the finding on the film, then defend their read to the AI attending",
  ]
  return (
    <section id="radiology" className="scroll-mt-20 pb-20 pt-6 md:pb-28 md:pt-10">
      <div className={wrap}>
        <p className="m-0 flex items-center gap-2 text-[16px] font-semibold text-[#0066FF]">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="1.5" y="1.5" width="15" height="15" rx="3.5" stroke="currentColor" strokeWidth="1.8" /><path d="M9 4.5v9M6 7c-1.2.4-1.8 1.6-1.8 3.2M12 7c1.2.4 1.8 1.6 1.8 3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          Radiology
        </p>
        <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start lg:gap-16">
          <h2 className="m-0 max-w-[16ch] text-[clamp(34px,4.4vw,56px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
            Read chest films the way a radiologist does.
          </h2>
          <div className="lg:pt-2">
            <ul className="m-0 list-none space-y-3 p-0">
              {points.map((point) => (
                <li key={point} className="flex gap-3 text-[16px] leading-snug text-[#0E0F12]">
                  <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066FF]" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            <Link href="/curriculum" className="mt-6 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">See the radiology units</Link>
          </div>
        </div>
        <div className="mt-14">
          <RadiologyViewer />
        </div>
      </div>
    </section>
  )
}

// ─── Pilot ────────────────────────────────────────────────────────────────────

function Pilot() {
  const steps = [
    { when: "Week 0", what: "Kick-off call. We set up your workspace and map MedLab to one teaching block." },
    { when: "Day 1", what: "Faculty invite the class and apply a semester plan." },
    { when: "During term", what: "Students practise weekly. Faculty follow progress and step in early." },
    { when: "End of term", what: "We review the competency report with you and agree the next step." },
  ]
  const included = ["One course of up to 150 students, for one semester", "Workspace setup and a faculty onboarding call", "The full case library and RhythmLab", "Analytics, exports and the competency report", "A flat fee, credited toward your first annual contract"]
  return (
    <section id="pilot" className="scroll-mt-20 bg-[#F4F6FA] py-20 md:py-28">
      <div className={`${wrap} grid gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-20`}>
        <div>
          <h2 className="m-0 max-w-[16ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.04] tracking-[-0.04em] text-[#0E0F12]">
            Prove it with one course first.
          </h2>
          <p className="m-0 mt-5 max-w-[52ch] text-[17px] leading-[1.65] text-[#4A4A48]">
            A semester pilot gives you a working program, faculty who know the tool, and real outcomes to take to your curriculum committee.
          </p>
          <ol className="m-0 mt-12 list-none p-0">
            {steps.map((step, index) => (
              <li key={step.when} className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-5 pb-8 last:pb-0">
                {index < steps.length - 1 ? <span className="absolute left-[13px] top-7 h-[calc(100%-20px)] w-[1.5px] bg-[#C7D9FF]" aria-hidden="true" /> : null}
                <span className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-[#0066FF] bg-white text-[13px] font-bold text-[#0066FF]">{index + 1}</span>
                <div>
                  <p className="m-0 text-[16px] font-bold text-[#0E0F12]">{step.when}</p>
                  <p className="m-0 mt-1 text-[15px] leading-[1.6] text-[#4A4A48]">{step.what}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="h-fit rounded-[24px] bg-white p-7 shadow-[0_1px_0_#E3E8F0,0_32px_64px_-32px_rgba(30,60,120,0.35)] ring-1 ring-[#E3E8F0] md:p-9">
          <h3 className="m-0 text-[22px] font-bold tracking-[-0.025em] text-[#0E0F12]">What the pilot includes</h3>
          <ul className="m-0 mt-6 list-none space-y-3.5 p-0">
            {included.map((item) => (
              <li key={item} className="flex gap-3 text-[15px] leading-snug text-[#0E0F12]">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mt-0.5 shrink-0" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="#0066FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3">
            <PilotButton className={primaryClass} />
            <a href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer" className="text-center text-[15px] font-semibold text-[#0066FF] hover:underline">Or book a demo first</a>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Procurement ──────────────────────────────────────────────────────────────

function Procurement() {
  const rows = [
    { term: "Student data", detail: "Never sold, and never used to train third-party AI models." },
    { term: "Access", detail: "Invite-only workspaces with administrator, educator and student roles. Educators see only their own classes." },
    { term: "Exports", detail: "Institution-wide and per-class CSV exports at any time." },
    { term: "Rosters", detail: "One-way Canvas and Moodle roster sync on Growth and Enterprise plans." },
    { term: "Plans", detail: "Starter, Growth and Enterprise, priced per student per year and quoted for your cohort." },
    { term: "Billing", detail: "Annual invoice or purchase order. No card needed." },
    { term: "Single sign-on", detail: "Available on request for annual contracts. Tell us your identity provider (SAML or OIDC) and we set it up with your IT team." },
  ]
  return (
    <section className="py-20 md:py-28">
      <div className={`${wrap} grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20`}>
        <div>
          <h2 className="m-0 max-w-[14ch] text-[clamp(30px,3.6vw,46px)] font-bold leading-[1.05] tracking-[-0.04em] text-[#0E0F12]">Straight answers for IT and procurement.</h2>
          <p className="m-0 mt-5 max-w-[40ch] text-[16px] leading-[1.6] text-[#4A4A48]">
            Have a security questionnaire? <a href="mailto:hello@medlabinteractive.com?subject=MedLab%20security%20questionnaire" className="font-semibold text-[#0066FF] hover:underline">Send it to us</a> and we will return it completed.
          </p>
        </div>
        <dl className="m-0 border-t-[1.5px] border-[#E8E6DF]">
          {rows.map((row) => (
            <div key={row.term} className="grid gap-1 border-b-[1.5px] border-[#E8E6DF] py-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-8">
              <dt className="text-[15px] font-bold text-[#0E0F12]">{row.term}</dt>
              <dd className="m-0 text-[15px] leading-[1.6] text-[#4A4A48]">{row.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

// ─── FAQ + close ──────────────────────────────────────────────────────────────

const faqs = [
  { q: "How does MedLab fit into our existing curriculum?", a: "Units are mapped to body systems, year levels and reasoning competencies. Most schools start by applying a semester plan to an existing block, such as a Year 2 cardiology block, then add single units for tutorials or revision." },
  { q: "What is RhythmLab?", a: "RhythmLab is MedLab's ECG and case engine. It generates realistic 12-lead ECGs on demand, with modelled intervals, rhythms and ST changes, and builds the patient case around them, so students never run out of practice." },
  { q: "Who writes the cases?", a: "Every unit is written against explicit learning objectives and current clinical guidelines, and faculty can see exactly what each one teaches before assigning it. Enterprise customers can also author their own cases in the portal." },
  { q: "Can we use the reports for accreditation?", a: "The competency report is designed as supporting evidence of clinical reasoning practice and performance, alongside OSCE and workplace-based assessment. It prints as a PDF and exports as CSV." },
  { q: "How do students get access?", a: "Faculty invite students to a class by email, and students see their assignments as soon as they sign in. Growth and Enterprise customers can also sync rosters from Canvas or Moodle." },
  { q: "How do we pay?", a: "By annual invoice or purchase order, priced per student per year. The pilot fee is credited toward your first annual contract." },
]

function Close() {
  return (
    <section className="pb-24 md:pb-32">
      <div className={`${wrap} grid gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20`}>
        <div className="lg:sticky lg:top-28 lg:h-fit">
          <h2 className="m-0 max-w-[15ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.04] tracking-[-0.04em] text-[#0E0F12]">See MedLab with your curriculum in mind.</h2>
          <p className="m-0 mt-5 max-w-[44ch] text-[17px] leading-[1.6] text-[#4A4A48]">A 30-minute call: we walk through the faculty portal and map MedLab to one of your teaching blocks.</p>
          <div className="mt-8"><Actions /></div>
        </div>
        <FAQAccordion items={faqs} title="Questions we hear from medical schools" />
      </div>
    </section>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar />
      <main>
        <Hero />
        <Uses />
        <RhythmLab />
        <Radiology />
        <Pilot />
        <Procurement />
        <Close />
      </main>
      <SharedFooter />
    </div>
  )
}
