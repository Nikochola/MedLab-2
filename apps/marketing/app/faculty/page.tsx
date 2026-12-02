import type { Metadata } from "next"
import Link from "next/link"
import { SEMESTER_TEMPLATES } from "@medlab/curriculum"

import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { FAQAccordion } from "@/components/sections/FAQAccordion"
import { Desktop } from "@/components/portal/Devices"
import { FeatureRow } from "@/components/portal/FeatureRow"
import { DEMO_BOOKING_URL, tryDemoUrl } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "Faculty portal",
  description: "The MedLab faculty portal for medical school administrators: set each class's curriculum from ready-made semester plans, follow cohort analytics, and report clinical reasoning competency for curriculum review.",
  alternates: { canonical: "/faculty" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"

const CONTROL = [
  { label: "Classes and people", text: "Create classes, add students by email or join code, and choose which educator follows each student." },
  { label: "Curriculum", text: "Set each class's units from the reviewed library, or apply a semester plan in one step." },
  { label: "Analytics", text: "Activity, completion and scores across every class, with the hardest units named." },
  { label: "Reports and exports", text: "A competency report you can print or export, and every attempt available as CSV." },
]

const FACTS = [
  { title: "One view of the whole school", body: "Administrators see every class, educator and student. Educators see only their own classes, so access follows your teaching structure." },
  { title: "Evidence, not anecdotes", body: "Each unit maps to the clinical reasoning competencies it assesses, so a semester of practice becomes a clear picture of how your cohort reasons." },
  { title: "Your data stays yours", body: "Export everything your institution holds at any time, and ask us to delete it. Student data is never used to train AI models." },
]

const FAQS = [
  { q: "Who uses the faculty portal?", a: "Program and course leads, curriculum and assessment staff, and anyone who manages classes for the institution. Educators get their own, narrower portal for the classes they teach." },
  { q: "How long does setup take?", a: "We set up your first classes and curriculum with you on a call. Your students can be practising within a week of the call." },
  { q: "Can we use our own curriculum?", a: `Yes. Choose units one by one from the library, or start from one of our ${SEMESTER_TEMPLATES.length} semester plans and adjust it for each class.` },
  { q: "What goes into the competency report?", a: "Participation, assignment completion, average score and score change over the period, a cohort score for each of five competencies, and every student's score per competency with those below 70% flagged." },
]

export default function FacultyPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="Faculty" />
      <main>
        <section className={`${wrap} flex flex-col items-center pb-12 pt-16 text-center md:pt-24`}>
          <p className="m-0 text-[15px] font-semibold text-[#0066FF]">The faculty portal</p>
          <h1 className="m-0 mt-4 max-w-[17ch] text-balance text-[clamp(40px,5.8vw,80px)] font-bold leading-[0.98] tracking-[-0.05em]">
            Run clinical reasoning across your whole program.
          </h1>
          <p className="m-0 mt-6 max-w-[56ch] text-[18px] leading-[1.6] text-[#4A4A48] md:text-[19px]">
            Set the curriculum for every class, follow how each cohort is doing, and bring a clear competency report to curriculum review. All from one portal.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
            <Button variant="outline" asChild><Link href={tryDemoUrl()}>Try what students see</Link></Button>
          </div>
        </section>

        <section className="px-5 md:px-10">
          <Desktop src="/images/product/case-library.webp" alt="MedLab faculty portal case library: semester plans and units with level and year" priority />
          <dl className="mx-auto mt-14 grid max-w-[1040px] gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {CONTROL.map((item) => (
              <div key={item.label} className="border-t-[1.5px] border-[#0E0F12] pt-4">
                <dt className="text-[16px] font-bold tracking-[-0.01em]">{item.label}</dt>
                <dd className="m-0 mt-1.5 text-[14.5px] leading-[1.55] text-[#4A4A48]">{item.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-24 px-3 md:mt-32 md:px-5">
          <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[linear-gradient(180deg,#F4F6FA_0%,#EEF3FF_100%)] py-20 md:py-28">
            <div className={`${wrap} flex flex-col gap-24 md:gap-32`}>
              <FeatureRow
                title="See every cohort, and who is falling behind."
                body="Activity, completion and scores for the whole institution or a single class, the units students find hardest, and every student who has not started, while there is still time to act."
                points={["Filter by class in one click", "Inactive and lowest-scoring students listed first", "CSV export for every class"]}
              >
                <Desktop src="/images/product/analytics.webp" alt="MedLab faculty analytics: active students, attempts, completion, activity per day and hardest units" />
              </FeatureRow>
              <FeatureRow
                flip
                title="Bring evidence to curriculum review."
                body="The competency report turns a semester of practice into a picture of how each student reasons across five competencies, with score change over the period. Print it, save it as a PDF or export it."
                points={["Cohort and per-student competency scores", "Students below 70% flagged", "Doubles as your end-of-pilot report"]}
              >
                <Desktop src="/images/product/competency-report.webp" alt="MedLab clinical reasoning competency report with cohort performance by competency and per-student scores" />
              </FeatureRow>
            </div>
          </div>
        </section>

        <section className={`${wrap} py-24 md:py-32`}>
          <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">Built for the people who run the program.</h2>
          <dl className="m-0 mt-12 grid gap-10 md:grid-cols-3">
            {FACTS.map((item) => (
              <div key={item.title} className="border-t-[1.5px] border-[#0E0F12] pt-5">
                <dt className="text-[19px] font-bold tracking-[-0.02em]">{item.title}</dt>
                <dd className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">{item.body}</dd>
              </div>
            ))}
          </dl>
          <p className="m-0 mt-10 text-[15px] text-[#4A4A48]">
            See how <Link href="/educators" className="font-semibold text-[#0066FF] hover:underline">educators</Link> and <Link href="/students" className="font-semibold text-[#0066FF] hover:underline">students</Link> use MedLab.
          </p>
        </section>

        <section className={`${wrap} grid gap-16 pb-24 md:pb-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20`}>
          <div>
            <h2 className="m-0 max-w-[16ch] text-[clamp(28px,3.4vw,42px)] font-bold leading-[1.08] tracking-[-0.04em]">See it with your own program.</h2>
            <p className="m-0 mt-4 max-w-[44ch] text-[17px] leading-[1.6] text-[#4A4A48]">
              In a 30-minute call we walk through the faculty portal and map MedLab to one of your teaching blocks.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
              <Button variant="outline" asChild><Link href="/#pilot">Start a semester pilot</Link></Button>
            </div>
          </div>
          <FAQAccordion items={FAQS} title="Questions about the faculty portal" />
        </section>
      </main>
      <SharedFooter />
    </div>
  )
}
