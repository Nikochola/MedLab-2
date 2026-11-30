import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { FAQAccordion } from "@/components/sections/FAQAccordion"
import { MonitorStrip } from "@/components/ecg/MonitorStrip"
import { StudentPricing } from "./StudentPricing"
import { buildStudentAppUrl } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "MedLab for Students",
  description: "Practise ECGs, chest X-rays and patient cases with an AI attending. Free to start, with unlimited ECGs from RhythmLab on Pro.",
  alternates: { canonical: "/students" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"

const practice = [
  { title: "ECGs from RhythmLab", body: "A new, realistic 12-lead every time, from normal sinus rhythm to complete heart block. Measure the intervals and commit to a diagnosis." },
  { title: "Chest X-rays", body: "Work through films with a systematic approach, from projection and quality to pneumothorax and pulmonary oedema." },
  { title: "Patient cases", body: "Take a history, read the investigations and decide what to do next. The AI attending questions your reasoning instead of giving you the answer." },
]

const faqs = [
  { q: "Is the Free plan really free?", a: "Yes. Free forever, no card required. You get 5 cases a month and the core features." },
  { q: "What does Pro add?", a: "Unlimited cases and RhythmLab ECGs, full AI patient simulations, every specialty, and detailed performance analytics. Pro starts with a 7-day free trial." },
  { q: "Can I cancel anytime?", a: "Yes. Cancel whenever you like and keep access until the end of your billing period." },
  { q: "My university uses MedLab. Do I need to pay?", a: "No. If your school has a MedLab workspace, sign in with the invite from your faculty and everything your course needs is included." },
]

export default function StudentsPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="Students" />
      <main>
        <section className={`${wrap} grid gap-10 pb-14 pt-16 md:pt-24 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16`}>
          <h1 className="m-0 text-[clamp(40px,5.4vw,74px)] font-bold leading-[1] tracking-[-0.045em]">
            Get good at reading ECGs before the wards test you.
          </h1>
          <div className="flex flex-col gap-7 lg:pb-2">
            <p className="m-0 max-w-[44ch] text-[18px] leading-[1.6] text-[#4A4A48]">
              Practise ECGs, chest X-rays and patient cases with an AI attending that asks the questions a good registrar would.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild><Link href={buildStudentAppUrl("/student/signup")}>Start free</Link></Button>
              <Button variant="outline" asChild><Link href="#pricing">See plans</Link></Button>
            </div>
            <p className="m-0 text-[14px] text-[#6B6A65]">Already practising? <Link href={buildStudentAppUrl("/student/login")} className="font-semibold text-[#0066FF] hover:underline">Log in</Link></p>
          </div>
        </section>

        <div className="border-y-[1.5px] border-[#F2B0BC]"><MonitorStrip height={200} /></div>

        <section className={`${wrap} py-20 md:py-28`}>
          <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">What you&apos;ll practise</h2>
          <dl className="m-0 mt-12 grid gap-10 md:grid-cols-3">
            {practice.map((item) => (
              <div key={item.title} className="border-t-[1.5px] border-[#0E0F12] pt-5">
                <dt className="text-[19px] font-bold tracking-[-0.02em]">{item.title}</dt>
                <dd className="m-0 mt-2 text-[15px] leading-[1.6] text-[#4A4A48]">{item.body}</dd>
              </div>
            ))}
          </dl>
          <Link href="/rhythmlab" className="mt-10 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">Try RhythmLab in your browser</Link>
        </section>

        <section id="pricing" className="scroll-mt-20 px-3 md:px-5">
          <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[linear-gradient(180deg,#F4F6FA_0%,#EEF3FF_100%)] py-20 md:py-28">
            <div className={wrap}>
              <h2 className="m-0 text-center text-[clamp(30px,3.8vw,48px)] font-bold leading-[1.05] tracking-[-0.04em]">Plans</h2>
              <p className="m-0 mx-auto mt-4 max-w-[46ch] text-center text-[17px] leading-[1.6] text-[#4A4A48]">Start free. Upgrade when you want unlimited practice.</p>
              <div className="mt-12"><StudentPricing /></div>
            </div>
          </div>
        </section>

        <section className={`${wrap} grid gap-16 py-20 md:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20`}>
          <div>
            <h2 className="m-0 max-w-[16ch] text-[clamp(28px,3.4vw,42px)] font-bold leading-[1.08] tracking-[-0.04em]">Want MedLab for your whole class?</h2>
            <p className="m-0 mt-4 max-w-[44ch] text-[17px] leading-[1.6] text-[#4A4A48]">
              Medical schools run MedLab across a course, with assignments, faculty analytics and every student included. Point your faculty to us.
            </p>
            <Link href="/" className="mt-6 inline-block text-[15px] font-semibold text-[#0066FF] hover:underline">MedLab for medical schools</Link>
          </div>
          <FAQAccordion items={faqs} title="Student questions" />
        </section>
      </main>
      <SharedFooter />
    </div>
  )
}
