import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { FAQAccordion } from "@/components/sections/FAQAccordion"
import { Laptop, Tablet } from "@/components/portal/Devices"
import { FeatureRow } from "@/components/portal/FeatureRow"
import { DEMO_BOOKING_URL, tryDemoUrl } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "Student portal",
  description: "What your students get with MedLab: ECGs, chest X-rays and patient cases with a tutor that questions their reasoning, with every attempt scored and reported to faculty.",
  alternates: { canonical: "/students" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"

const PRACTICE = [
  { title: "ECGs from RhythmLab", body: "A new, realistic 12-lead every attempt, from normal sinus rhythm to complete heart block, so students can't memorise the answers." },
  { title: "Chest X-rays", body: "Real adult radiographs, read systematically from projection and quality through to pneumothorax and pulmonary oedema." },
  { title: "Patient cases", body: "A history, the investigations and a decision to make. The tutor questions the student's reasoning instead of handing over the answer." },
]

const OUTCOMES = [
  { title: "Practice that happens", body: "Assignments appear on each student's home with their due date, and educators see who hasn't started while there is still time." },
  { title: "Feedback at scale", body: "Every step gets a response from the tutor, so each student gets one-to-one feedback without adding to faculty marking." },
  { title: "Evidence for your reports", body: "Every attempt is scored against the competencies it tests and feeds the faculty analytics and competency report." },
]

const FAQS = [
  { q: "How do students get access?", a: "Your administrators add students to their classes by email or with a class join code. Students sign in and see the work their educators have assigned." },
  { q: "What devices does it run on?", a: "Any modern browser on a laptop, desktop or tablet. There is nothing to install." },
  { q: "Can students practise beyond their assignments?", a: "Yes, unless an administrator limits a class to its curriculum. Self-directed practice is recorded alongside assigned work." },
  { q: "Is the tutor safe to learn from?", a: "The tutor checks each answer against the case's known findings and questions the student's reasoning rather than lecturing. MedLab is for teaching, not clinical decisions." },
]

export default function StudentsPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="Students" />
      <main>
        <section className={`${wrap} flex flex-col items-center pb-12 pt-16 text-center md:pt-24`}>
          <p className="m-0 text-[15px] font-semibold text-[#0066FF]">The student portal</p>
          <h1 className="m-0 mt-4 max-w-[17ch] text-balance text-[clamp(40px,5.8vw,80px)] font-bold leading-[0.98] tracking-[-0.05em]">
            Clinical reasoning practice your students will actually do.
          </h1>
          <p className="m-0 mt-6 max-w-[56ch] text-[18px] leading-[1.6] text-[#4A4A48] md:text-[19px]">
            Students read ECGs, chest X-rays and patient cases with a tutor that questions their reasoning and shows them how to work it out. Every attempt is scored and reported to your faculty.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
            <Button variant="outline" asChild><Link href={tryDemoUrl()}>Try what students see</Link></Button>
          </div>
        </section>

        <section className="px-5 md:px-10">
          <Laptop src="/images/product/student-1-ecg-simulation.webp" alt="A MedLab ECG simulation: the tutor corrects a student's heart rate estimate and shows how to work it out from the R-R interval" priority />
        </section>

        <section className={`${wrap} pt-24 md:pt-32`}>
          <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">What your students practise</h2>
          <dl className="m-0 mt-12 grid gap-10 md:grid-cols-3">
            {PRACTICE.map((item) => (
              <div key={item.title} className="border-t-[1.5px] border-[#0E0F12] pt-5">
                <dt className="text-[19px] font-bold tracking-[-0.02em]">{item.title}</dt>
                <dd className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">{item.body}</dd>
              </div>
            ))}
          </dl>
          <Link href="/curriculum" className="mt-10 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">See the full curriculum</Link>
        </section>

        <section className="mt-24 px-3 md:mt-32 md:px-5">
          <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[linear-gradient(180deg,#F4F6FA_0%,#EEF3FF_100%)] py-20 md:py-28">
            <div className={`${wrap} flex flex-col gap-24 md:gap-32`}>
              <FeatureRow
                title="A systematic read, on every film."
                body="The tutor takes students through chest radiographs the way your radiology teaching does: projection and quality first, then findings, then an impression. Every film is a real adult radiograph."
                points={["Technical quality assessed before findings", "Hints when a student is stuck, never the answer", "Effusions, consolidation, pneumothorax and more"]}
              >
                <Laptop src="/images/product/student-2-xray.webp" alt="A MedLab chest X-ray simulation: the tutor asks the student to assess the technical quality of an AP film" />
              </FeatureRow>
              <FeatureRow
                flip
                title="Cases that start with a patient."
                body="Students read the history, look at the 12-lead and work through rate, rhythm, axis and intervals to a diagnosis, then get feedback on their full report. It runs on a laptop or a tablet between ward rounds."
                points={["A new tracing every attempt", "Seven structured steps from rate to diagnosis", "Scored against the competencies each case tests"]}
              >
                <Tablet src="/images/product/student-3-ecg-case-ipad.webp" alt="A MedLab ECG case on a tablet: a 12-lead tracing beside the heart rate question" />
              </FeatureRow>
            </div>
          </div>
        </section>

        <section className={`${wrap} py-24 md:py-32`}>
          <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">What it means for your program.</h2>
          <dl className="m-0 mt-12 grid gap-10 md:grid-cols-3">
            {OUTCOMES.map((item) => (
              <div key={item.title} className="border-t-[1.5px] border-[#0E0F12] pt-5">
                <dt className="text-[19px] font-bold tracking-[-0.02em]">{item.title}</dt>
                <dd className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">{item.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${wrap} grid gap-16 pb-24 md:pb-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20`}>
          <div>
            <h2 className="m-0 max-w-[16ch] text-[clamp(28px,3.4vw,42px)] font-bold leading-[1.08] tracking-[-0.04em]">Try it the way your students would.</h2>
            <p className="m-0 mt-4 max-w-[44ch] text-[17px] leading-[1.6] text-[#4A4A48]">
              Open an ECG or chest X-ray session now, no account needed, or book a call and we will walk you through a semester with your own classes.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
              <Button variant="outline" asChild><Link href={tryDemoUrl()}>Try what students see</Link></Button>
            </div>
          </div>
          <FAQAccordion items={FAQS} title="Questions about the student portal" />
        </section>
      </main>
      <SharedFooter />
    </div>
  )
}
