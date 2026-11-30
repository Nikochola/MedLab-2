import type { Metadata } from "next"
import Link from "next/link"
import {
  ALL_TRACKS,
  CATALOG_BY_ID,
  CATALOG_STATS,
  COMPETENCIES,
  COMPETENCY_MAP,
  CURRICULUM_CATALOG,
  SEMESTER_TEMPLATES,
  XRAY_FILMS_PER_UNIT,
  XRAY_LIBRARY_SIZE,
  type CatalogUnit,
  type Difficulty,
  type Track,
} from "@medlab/curriculum"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { DEMO_BOOKING_URL } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "Curriculum",
  description: `${CATALOG_STATS.units} reviewed ECG and chest X-ray units, each mapped to learning objectives, year level and five clinical reasoning competencies, with ready-made semester plans.`,
  alternates: { canonical: "/curriculum" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"

const TRACK_NAME: Record<string, string> = { "ecg-fundamentals": "ECG", "chest-xray": "Chest X-ray" }
const LEVELS: Difficulty[] = ["Beginner", "Intermediate", "Advanced"]

/** What a student practises on in a unit: units are a baseline, each one draws many cases. */
function practiceFor(unit: CatalogUnit) {
  if (unit.modality === "ECG") return unit.type === "case" ? "New tracing every case" : "Unlimited tracings"
  const films = XRAY_FILMS_PER_UNIT[unit.id]
  return films ? `${films} reviewed films` : "Films in review"
}

function unitsOf(track: Track): CatalogUnit[] {
  return track.units.map((unit) => CATALOG_BY_ID.get(unit.id)).filter((unit): unit is CatalogUnit => Boolean(unit))
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero() {
  const contents = [
    ...ALL_TRACKS.map((track) => ({ href: `#${track.id}`, label: track.title, detail: `${track.units.length} units` })),
    { href: "#competencies", label: "Competency map", detail: `${COMPETENCIES.length} competencies` },
    { href: "#plans", label: "Semester plans", detail: `${SEMESTER_TEMPLATES.length} ready to assign` },
  ]
  return (
    <section className={`${wrap} pb-16 pt-16 md:pb-24 md:pt-24`}>
      <h1 className="m-0 max-w-[14ch] text-[clamp(44px,6.6vw,92px)] font-bold leading-[0.96] tracking-[-0.055em] text-[#0E0F12]">
        From the first lead to the last film.
      </h1>
      <p className="m-0 mt-8 max-w-[58ch] text-[19px] leading-[1.6] text-[#4A4A48]">
        {CATALOG_STATS.units} units in two tracks, written around {CATALOG_STATS.learningObjectives} learning objectives. Each unit is a starting point, not a single exercise: ECG units draw a new tracing on every attempt, and radiology units draw from a library of reviewed chest films. Every unit passes a multi-stage review before release and is mapped to the competencies your faculty report on.
      </p>

      <nav aria-label="On this page" className="mt-14 grid border-t-[1.5px] border-[#0E0F12] sm:grid-cols-2 lg:grid-cols-4">
        {contents.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="group flex flex-col gap-1 border-b border-[#E6E8EC] py-5 pr-6 transition-colors lg:border-b-0"
          >
            <span className="text-[18px] font-semibold tracking-[-0.02em] text-[#0E0F12] group-hover:text-[#0066FF]">{item.label}</span>
            <span className="text-[15px] text-[#6B6A65]">{item.detail}</span>
          </a>
        ))}
      </nav>
    </section>
  )
}

// ─── Tracks ───────────────────────────────────────────────────────────────────

function LevelMeter({ level }: { level: Difficulty }) {
  const filled = LEVELS.indexOf(level) + 1
  return (
    <span className="flex items-center gap-[3px]" aria-label={level} title={level}>
      {LEVELS.map((_, i) => (
        <span key={i} className={`h-[5px] w-3 rounded-full ${i < filled ? "bg-[#0E0F12]" : "bg-[#DADDE3]"}`} />
      ))}
    </span>
  )
}

function UnitRow({ unit }: { unit: CatalogUnit }) {
  return (
    <details className="group border-b border-[#E6E8EC] [&_summary::-webkit-details-marker]:hidden">
      <summary className="grid cursor-pointer list-none grid-cols-[36px_minmax(0,1fr)_auto] items-baseline gap-x-4 py-5 outline-none focus-visible:bg-[#F4F6FA] md:grid-cols-[44px_minmax(0,1fr)_230px_24px]">
        <span className="text-[15px] font-medium tabular-nums text-[#9B9A94]">{String(unit.number).padStart(2, "0")}</span>
        <span className="text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#0E0F12] md:text-[19px]">{unit.title}</span>
        <span className="hidden items-center justify-end gap-3 text-[14px] text-[#6B6A65] md:flex">
          {practiceFor(unit)}
        </span>
        <span className="justify-self-end text-[#0E0F12] transition-transform group-open:rotate-45" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </span>
      </summary>
      <div className="grid gap-6 pb-8 pl-[52px] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:pl-[60px] md:pr-10">
        <div>
          <p className="m-0 text-[16px] leading-[1.6] text-[#4A4A48]">{unit.description}</p>
          <p className="m-0 mt-4 text-[14px] text-[#6B6A65] md:hidden">
            {practiceFor(unit)}
          </p>
        </div>
        <div>
          <p className="m-0 text-[14px] font-semibold text-[#0E0F12]">Students will be able to</p>
          <ul className="m-0 mt-2 list-none space-y-2 p-0">
            {unit.objectives.map((objective) => (
              <li key={objective} className="flex gap-3 text-[15px] leading-snug text-[#0E0F12]">
                <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-[#0066FF]" aria-hidden="true" />
                {objective}
              </li>
            ))}
          </ul>
          <p className="m-0 mt-5 text-[14px] leading-relaxed text-[#6B6A65]">
            Assesses {unit.competencies.map((id) => COMPETENCY_MAP[id].label.toLowerCase()).join(", ")}.
          </p>
        </div>
      </div>
    </details>
  )
}

function TrackSection({ track, index }: { track: Track; index: number }) {
  const units = unitsOf(track)
  const cases = units.filter((unit) => unit.type === "case").length
  const plan = SEMESTER_TEMPLATES.find((template) => template.weeks.some((week) => week.unitIds.some((id) => track.units.some((unit) => unit.id === id))))
  const years = Array.from(new Set(units.map((unit) => unit.recommendedYear))).join(" and ")
  const facts = [
    { label: "Units", value: `${units.length}, ${cases} built around patient cases` },
    {
      label: "Cases",
      value: track.modality === "ECG"
        ? "A new 12-lead on every attempt"
        : `${XRAY_LIBRARY_SIZE} reviewed films, with more in review`,
    },
    { label: "Year level", value: years },
  ]

  return (
    <section id={track.id} className={`scroll-mt-20 ${index ? "pt-24 md:pt-32" : ""}`}>
      <div className={`${wrap} grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16`}>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="m-0 text-[16px] font-semibold text-[#0066FF]">Track {index + 1}</p>
          <h2 className="m-0 mt-3 max-w-[14ch] text-[clamp(34px,4.2vw,52px)] font-bold leading-[1.02] tracking-[-0.045em] text-[#0E0F12]">{track.title}</h2>
          <p className="m-0 mt-5 max-w-[42ch] text-[17px] leading-[1.6] text-[#4A4A48]">{track.description}</p>
          <dl className="m-0 mt-8 border-t border-[#E6E8EC]">
            {facts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-[130px_minmax(0,1fr)] gap-4 border-b border-[#E6E8EC] py-3 text-[15px]">
                <dt className="text-[#6B6A65]">{fact.label}</dt>
                <dd className="m-0 font-medium text-[#0E0F12]">{fact.value}</dd>
              </div>
            ))}
          </dl>
          {plan ? (
            <a href={`#plan-${plan.id}`} className="mt-6 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">See the {plan.title.split(":")[0]} semester plan</a>
          ) : null}
        </div>

        <div>
          {LEVELS.map((level) => {
            const group = units.filter((unit) => unit.difficulty === level)
            if (!group.length) return null
            return (
              <div key={level} className="mb-10 last:mb-0">
                <div className="flex items-center justify-between border-b-[1.5px] border-[#0E0F12] pb-3">
                  <h3 className="m-0 text-[15px] font-semibold text-[#0E0F12]">{level}</h3>
                  <LevelMeter level={level} />
                </div>
                {group.map((unit) => <UnitRow key={unit.id} unit={unit} />)}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ─── Competency map ───────────────────────────────────────────────────────────

function CompetencyMap() {
  return (
    <section id="competencies" className="scroll-mt-20 pt-24 md:pt-32">
      <div className="mx-auto max-w-[1400px] px-3 md:px-5">
        <div className="rounded-[32px] bg-[#F4F6FA] py-16 md:py-24">
          <div className={wrap}>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
              <h2 className="m-0 max-w-[16ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
                Every unit counts toward a competency.
              </h2>
              <p className="m-0 max-w-[48ch] text-[17px] leading-[1.6] text-[#4A4A48]">
                Five clinical reasoning competencies run through the whole curriculum. As students work, their scores roll up into the competency report faculty bring to curriculum review.
              </p>
            </div>

            <div className="mt-12 overflow-x-auto rounded-[20px] bg-white p-5 md:p-8">
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr>
                    <th className="w-[230px]" />
                    {ALL_TRACKS.map((track) => (
                      <th key={track.id} colSpan={track.units.length} className="pb-2 pl-1 text-[14px] font-semibold text-[#0E0F12]">
                        {TRACK_NAME[track.id] ?? track.title}
                      </th>
                    ))}
                    <th className="w-[72px]" />
                  </tr>
                  <tr>
                    <th />
                    {CURRICULUM_CATALOG.map((unit, i) => (
                      <th
                        key={unit.id}
                        scope="col"
                        title={unit.title}
                        className={`pb-3 text-center text-[12px] font-medium tabular-nums text-[#9B9A94] ${i > 0 && CURRICULUM_CATALOG[i - 1].trackId !== unit.trackId ? "border-l border-[#E6E8EC]" : ""}`}
                      >
                        {unit.number}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {COMPETENCIES.map((competency) => {
                    const count = CURRICULUM_CATALOG.filter((unit) => unit.competencies.includes(competency.id)).length
                    return (
                      <tr key={competency.id} className="border-t border-[#E6E8EC]">
                        <th scope="row" className="py-4 pr-4 align-top">
                          <span className="block text-[15px] font-semibold text-[#0E0F12]">{competency.label}</span>
                          <span className="mt-1 block text-[13px] font-normal leading-snug text-[#6B6A65]">{competency.description}</span>
                        </th>
                        {CURRICULUM_CATALOG.map((unit, i) => {
                          const on = unit.competencies.includes(competency.id)
                          return (
                            <td
                              key={unit.id}
                              className={`text-center ${i > 0 && CURRICULUM_CATALOG[i - 1].trackId !== unit.trackId ? "border-l border-[#E6E8EC]" : ""}`}
                            >
                              <span
                                className={`mx-auto block rounded-full ${on ? "h-3 w-3 bg-[#0066FF]" : "h-1.5 w-1.5 bg-[#D5D9E0]"}`}
                                aria-label={on ? `${unit.title}: assessed` : undefined}
                              />
                            </td>
                          )
                        })}
                        <td className="pl-4 text-right text-[14px] tabular-nums text-[#6B6A65]">{count} units</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="m-0 mt-4 text-[14px] text-[#6B6A65]">Columns are units, numbered as in each track above. A filled dot means the unit is scored on that competency.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Semester plans ───────────────────────────────────────────────────────────

function Plans() {
  return (
    <section id="plans" className={`${wrap} scroll-mt-20 pt-24 md:pt-32`}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <h2 className="m-0 max-w-[16ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
          Drop a block straight into your timetable.
        </h2>
        <p className="m-0 max-w-[48ch] text-[17px] leading-[1.6] text-[#4A4A48]">
          Pick a plan, a class and a start date. MedLab sets one assignment a week with its deadline and objectives, and faculty can change any week afterwards.
        </p>
      </div>

      <div className="mt-12 grid gap-3 md:gap-4 lg:grid-cols-3">
        {SEMESTER_TEMPLATES.map((plan) => (
          <article key={plan.id} id={`plan-${plan.id}`} className="flex scroll-mt-24 flex-col rounded-[28px] bg-[#F4F6FA] p-6 md:p-7">
            <p className="m-0 text-[14px] text-[#6B6A65]">{plan.audience}, {plan.weeks.length} weeks</p>
            <h3 className="m-0 mt-2 text-[22px] font-bold leading-tight tracking-[-0.03em] text-[#0E0F12]">{plan.title.split(":")[0]}</h3>
            <p className="m-0 mt-2 text-[15px] leading-[1.55] text-[#4A4A48]">{plan.summary}</p>
            <ol className="m-0 mt-6 list-none space-y-2 p-0">
              {plan.weeks.map((week) => (
                <li key={week.week} className="grid grid-cols-[64px_minmax(0,1fr)] items-baseline gap-3 rounded-[14px] bg-white px-4 py-3">
                  <span className="text-[14px] font-semibold tabular-nums text-[#0066FF]">Week {week.week}</span>
                  <span>
                    <span className="block text-[15px] font-medium leading-snug text-[#0E0F12]">{week.title}</span>
                    <span className="mt-0.5 block text-[13px] text-[#6B6A65]">
                      {week.unitIds.map((id) => CATALOG_BY_ID.get(id)?.title).filter(Boolean).join(", ")}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  )
}

// ─── Beyond the units ─────────────────────────────────────────────────────────

function Beyond() {
  const items = [
    { title: "Unlimited ECGs", body: "RhythmLab draws a new 12-lead whenever a student wants more practice, so there is always another tracing after the unit ends.", href: "/rhythmlab", link: "See RhythmLab" },
    { title: "An attending in every unit", body: "Students commit to a reading, then the AI attending asks why. It questions their reasoning instead of handing over the answer.", href: "/#rhythmlab", link: "See an exchange" },
    { title: "Reviewed before release", body: "Every case and tracing is checked against its learning objectives, and every film passes an agentic review workflow with machine-learning label checks before students see it.", href: "/about", link: "How we build" },
  ]
  return (
    <section className={`${wrap} pt-24 md:pt-32`}>
      <div className="grid gap-10 border-t-[1.5px] border-[#0E0F12] pt-10 md:grid-cols-3 md:gap-12">
        {items.map((item) => (
          <div key={item.title}>
            <h3 className="m-0 text-[20px] font-bold tracking-[-0.025em] text-[#0E0F12]">{item.title}</h3>
            <p className="m-0 mt-3 text-[16px] leading-[1.6] text-[#4A4A48]">{item.body}</p>
            <Link href={item.href} className="mt-4 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">{item.link}</Link>
          </div>
        ))}
      </div>
    </section>
  )
}

// ─── Close ────────────────────────────────────────────────────────────────────

function Close() {
  return (
    <section className={`${wrap} pb-24 pt-28 text-center md:pb-32 md:pt-36`}>
      <h2 className="mx-auto m-0 max-w-[18ch] text-[clamp(34px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.05em] text-[#0E0F12]">
        See how it fits your program.
      </h2>
      <p className="mx-auto m-0 mt-5 max-w-[46ch] text-[18px] leading-[1.6] text-[#4A4A48]">
        We will map these units onto your syllabus with you, week by week.
      </p>
      <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
        <Button variant="outline" asChild><Link href="/">MedLab for medical schools</Link></Button>
      </div>
    </section>
  )
}

export default function CurriculumPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="Curriculum" />
      <main>
        <Hero />
        {ALL_TRACKS.map((track, index) => <TrackSection key={track.id} track={track} index={index} />)}
        <CompetencyMap />
        <Plans />
        <Beyond />
        <Close />
      </main>
      <SharedFooter />
    </div>
  )
}
