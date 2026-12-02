import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { FAQAccordion } from "@/components/sections/FAQAccordion"
import { Laptop } from "@/components/portal/Devices"
import { FeatureRow } from "@/components/portal/FeatureRow"
import { DEMO_BOOKING_URL, tryDemoUrl } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "Educator portal",
  description: "What MedLab gives your teaching staff: each educator sees their own classes' week, the students who need attention and where the cohort struggles, without marking or spreadsheets.",
  alternates: { canonical: "/educators" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"

const WEEK = [
  { label: "Due this week", text: "Who has finished the week's work, who is part-way, and who hasn't started." },
  { label: "Needs a look", text: "Students scoring low, gone quiet, or behind on the current assignment." },
  { label: "Where they struggle", text: "The units the class finds hardest, and the reasoning skills they test." },
  { label: "Up next", text: "The next week of the curriculum you set, ready to assign in one click." },
]

const FACTS = [
  { title: "Access by class", body: "Educators see only the classes they teach and the students they follow. Administrators see the whole institution." },
  { title: "No added marking", body: "Every case is scored and gets tutor feedback as the student works, so staff review patterns instead of submissions." },
  { title: "Curriculum stays yours", body: "Administrators set each class's curriculum. Educators schedule the weeks within it, so every cohort covers the same ground." },
]

const FAQS = [
  { q: "Do our educators need to build cases?", a: "No. Administrators set each class's curriculum from MedLab's reviewed units and semester plans. Educators assign the weeks and follow their students." },
  { q: "What can an educator see?", a: "Only the classes they teach and the students they follow. Institution-wide analytics, reports and settings stay with administrators." },
  { q: "How much training do educators need?", a: "Very little. The portal opens on the current week. We run a short walkthrough for your teaching staff as part of setup." },
  { q: "How are scores worked out?", a: "Each case is scored step by step against its answer, and each unit maps to the clinical reasoning competencies it tests. A student's competency score is the average of the scored cases that test it." },
]

export default function EducatorsPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="Educators" />
      <main>
        <section className={`${wrap} flex flex-col items-center pb-12 pt-16 text-center md:pt-24`}>
          <p className="m-0 text-[15px] font-semibold text-[#0066FF]">The educator portal</p>
          <h1 className="m-0 mt-4 max-w-[17ch] text-balance text-[clamp(40px,5.8vw,80px)] font-bold leading-[0.98] tracking-[-0.05em]">
            Give every educator a clear view of their class.
          </h1>
          <p className="m-0 mt-6 max-w-[54ch] text-[18px] leading-[1.6] text-[#4A4A48] md:text-[19px]">
            Each educator sees their own week of teaching: what is due, who has done it, who needs attention and what to teach next. No spreadsheets, no extra marking.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
            <Button variant="outline" asChild><Link href={tryDemoUrl()}>Try what students see</Link></Button>
          </div>
        </section>

        <section className="px-5 md:px-10">
          <Laptop src="/images/product/educator-1-this-week.webp" alt="MedLab educator home: this week's assignment progress, students who need a look, the hardest units and the next week to assign" priority />
          <dl className="mx-auto mt-14 grid max-w-[1040px] gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {WEEK.map((item) => (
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
                title="Every student's reasoning, one page."
                body="Educators open any student to see their average, how far they have come since their first cases, and a score for each clinical reasoning competency, with their weakest skill named at the top."
                points={["Five competencies, from data interpretation to management planning", "Every assignment with its status and score", "Every case they have done, with time spent"]}
              >
                <Laptop src="/images/product/educator-2-student.webp" alt="A student's page in MedLab: average score, change since their first cases, competency scores and assignments" />
              </FeatureRow>
              <FeatureRow
                flip
                title="Who has done the week's work, at a glance."
                body="Each assignment shows who has finished, who has started and who hasn't opened it yet, with their scores. Educators can move a deadline if the week runs long."
                points={["Late and not-started students listed first", "Average score across the class", "Deadlines you can change in place"]}
              >
                <Laptop src="/images/product/educator-3-assignment.webp" alt="A MedLab assignment: done, started, not started and late counts, with each student's status and score" />
              </FeatureRow>
            </div>
          </div>
        </section>

        <section className={`${wrap} py-24 md:py-32`}>
          <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">Built for how your faculty already teaches.</h2>
          <dl className="m-0 mt-12 grid gap-10 md:grid-cols-3">
            {FACTS.map((item) => (
              <div key={item.title} className="border-t-[1.5px] border-[#0E0F12] pt-5">
                <dt className="text-[19px] font-bold tracking-[-0.02em]">{item.title}</dt>
                <dd className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">{item.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${wrap} grid gap-16 pb-24 md:pb-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20`}>
          <div>
            <h2 className="m-0 max-w-[16ch] text-[clamp(28px,3.4vw,42px)] font-bold leading-[1.08] tracking-[-0.04em]">See it with your own classes.</h2>
            <p className="m-0 mt-4 max-w-[44ch] text-[17px] leading-[1.6] text-[#4A4A48]">
              We set up your classes and curriculum with you, and your educators follow their students from day one. A 30-minute call is enough to see the portal.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
              <Button variant="outline" asChild><Link href="/faculty">See the faculty portal</Link></Button>
            </div>
          </div>
          <FAQAccordion items={FAQS} title="Questions about the educator portal" />
        </section>
      </main>
      <SharedFooter />
    </div>
  )
}
