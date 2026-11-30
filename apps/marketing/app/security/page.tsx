import type { Metadata } from "next"
import Link from "next/link"
import { JetBrains_Mono } from "next/font/google"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { DataFlowDiagram } from "@/components/security/DataFlowDiagram"
import { AsciiField } from "@/components/security/AsciiField"
import { DEMO_BOOKING_URL } from "../lib/runtimeUrls"

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], display: "swap" })

export const metadata: Metadata = {
  title: "Security",
  description:
    "How MedLab protects student data: encryption in transit and at rest, isolation between institutions, role-based access, no model training on student work, and deletion on request.",
  alternates: { canonical: "/security" },
}

const wrap = "mx-auto w-full max-w-[1200px] px-5 md:px-10"
const CONTACT = "support@getmedlab.com"

// ─── Hero ─────────────────────────────────────────────────────────────────────


function Hero() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-45 md:opacity-100"
          style={{
            maskImage: "linear-gradient(to bottom, transparent 0%, black 22%, black 70%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 22%, black 70%, transparent 100%)",
          }}
        >
          <div
            className="h-full w-full"
            style={{
              maskImage: "radial-gradient(ellipse 58% 62% at 50% 50%, transparent 42%, black 100%)",
              WebkitMaskImage: "radial-gradient(ellipse 58% 62% at 50% 50%, transparent 42%, black 100%)",
            }}
          >
            <AsciiField />
          </div>
        </div>
        <div className={`${wrap} relative flex flex-col items-center pb-24 pt-24 text-center md:pb-32 md:pt-32`}>
          <h1 className="m-0 max-w-[16ch] text-balance text-[clamp(44px,6.4vw,92px)] font-bold leading-[0.97] tracking-[-0.055em] text-[#0E0F12]">
            Student data stays with your school.
          </h1>
          <p className="m-0 mt-7 max-w-[50ch] text-[19px] leading-[1.6] text-[#4A4A48]">
            MedLab holds the minimum it needs to teach, keeps each institution's data walled off from every other, and deletes it when you ask.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild><a href={`mailto:${CONTACT}?subject=Security%20questionnaire`}>Send us your questionnaire</a></Button>
            <Button variant="outline" asChild><a href="#subprocessors">See who handles data</a></Button>
          </div>
        </div>
      </section>
      <section className={`${wrap} pb-20 md:pb-28`}>
        <DataFlowDiagram />
      </section>
    </>
  )
}

// ─── Commitments ──────────────────────────────────────────────────────────────

const COMMITMENTS = [
  {
    tag: "encrypt",
    title: "Encrypted in transit and at rest",
    body: "Every connection uses TLS 1.2 or later. The database and backups are encrypted at rest by our infrastructure provider.",
  },
  {
    tag: "isolate",
    title: "Walled off by institution",
    body: "Each school's data is separated in the database itself, with row-level security on every table that holds student work. One school can never query another's.",
  },
  {
    tag: "no-train",
    title: "Never used to train AI",
    body: "Student answers and conversations are not used to train any model, ours or our provider's. The AI tutor receives the case and the answer, not who wrote it.",
  },
  {
    tag: "delete",
    title: "Deleted when you ask",
    body: "Remove a student, a class or the whole institution and the personal data goes within 30 days, unless the law requires us to keep it.",
  },
]

function Commitments() {
  return (
    <section className="px-3 md:px-5">
      <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[#0E0F12] py-16 text-white md:py-24">
        <div className={wrap}>
          <h2 className="m-0 max-w-[18ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.03] tracking-[-0.045em]">
            Four things we hold to, whatever the contract says.
          </h2>
          <div className="mt-14 grid gap-x-12 gap-y-12 md:grid-cols-2">
            {COMMITMENTS.map((item) => (
              <div key={item.tag} className="border-t border-white/15 pt-6">
                <p className={`${mono.className} m-0 text-[13px] text-[#7FB0FF]`}>$ {item.tag}</p>
                <h3 className="m-0 mt-3 text-[22px] font-bold tracking-[-0.025em]">{item.title}</h3>
                <p className="m-0 mt-3 max-w-[48ch] text-[16px] leading-[1.6] text-white/70">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Access ───────────────────────────────────────────────────────────────────

const ROLES = [
  { role: "Student", sees: "Their own attempts, scores and feedback.", cannot: "Anyone else's work." },
  { role: "Educator", sees: "The classes they teach and the students in them.", cannot: "Other educators' classes, unless an administrator adds them." },
  { role: "Institution administrator", sees: "Every class, educator and report in their institution.", cannot: "Any other institution." },
  { role: "MedLab team", sees: "Only what is needed to support you, when you ask for help.", cannot: "Browse student data at will. Production access is limited to a few named people." },
]

function Access() {
  return (
    <section className={`${wrap} pt-24 md:pt-32`}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 className="m-0 max-w-[14ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
            Who can see what.
          </h2>
          <p className="m-0 mt-5 max-w-[40ch] text-[17px] leading-[1.6] text-[#4A4A48]">
            Access follows your institution's structure. Nobody sees more than their role needs.
          </p>
        </div>
        <div>
          {ROLES.map((item) => (
            <div key={item.role} className="grid gap-2 border-b border-[#E6E8EC] py-6 first:pt-0 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
              <p className="m-0 text-[18px] font-bold tracking-[-0.02em] text-[#0E0F12]">{item.role}</p>
              <div className="space-y-1.5 text-[16px] leading-[1.55]">
                <p className="m-0 text-[#0E0F12]">
                  <span className={`${mono.className} mr-2 text-[13px] text-[#1F8A4C]`}>[+]</span>
                  {item.sees}
                </p>
                <p className="m-0 text-[#6B6A65]">
                  <span className={`${mono.className} mr-2 text-[13px] text-[#C2264B]`}>[-]</span>
                  {item.cannot}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Sub-processors ───────────────────────────────────────────────────────────

const PROCESSORS = [
  { name: "Supabase", purpose: "Database, authentication and file storage", data: "Account details, coursework, scores" },
  { name: "Vercel", purpose: "Hosting the MedLab apps", data: "Requests in transit, server logs" },
  { name: "Google (Gemini API)", purpose: "The AI tutor's replies", data: "Case content and the student's answer, no name or email" },
  { name: "Resend", purpose: "Invitations and account email", data: "Name and email address" },
  { name: "Cloudflare R2", purpose: "Storing radiology images", data: "Teaching images only, no student data" },
  { name: "Dodo Payments", purpose: "Individual student subscriptions", data: "Billing details for students who pay themselves" },
  { name: "DataFast", purpose: "Visitor statistics on the public website", data: "Anonymous page views, no cookies" },
]

function Processors() {
  return (
    <section id="subprocessors" className={`${wrap} scroll-mt-20 pt-24 md:pt-32`}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <h2 className="m-0 max-w-[16ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
          Every company that touches your data.
        </h2>
        <p className="m-0 max-w-[46ch] text-[17px] leading-[1.6] text-[#4A4A48]">
          The full list, with what each one receives. We tell institutions before we add a new one.
        </p>
      </div>

      <div className="mt-12 overflow-x-auto rounded-[24px] bg-[#F4F6FA] p-2 md:p-3">
        <table className="w-full min-w-[720px] border-collapse rounded-[18px] bg-white text-left">
          <thead>
            <tr className={`${mono.className} text-[12px] text-[#6B6A65]`}>
              <th className="px-5 py-4 font-medium">provider</th>
              <th className="px-5 py-4 font-medium">what for</th>
              <th className="px-5 py-4 font-medium">what it receives</th>
            </tr>
          </thead>
          <tbody>
            {PROCESSORS.map((item) => (
              <tr key={item.name} className="border-t border-[#E6E8EC] align-top">
                <td className="px-5 py-4 text-[16px] font-semibold text-[#0E0F12]">{item.name}</td>
                <td className="px-5 py-4 text-[15px] text-[#4A4A48]">{item.purpose}</td>
                <td className="px-5 py-4 text-[15px] text-[#4A4A48]">{item.data}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// ─── Procurement ──────────────────────────────────────────────────────────────

type Status = "ready" | "on request"

const PAPERWORK: { item: string; detail: string; status: Status }[] = [
  { item: "Data Processing Agreement", detail: "Our standard DPA, signed before any student data arrives.", status: "ready" },
  { item: "FERPA and GDPR", detail: "MedLab acts as a school official / processor. Your institution stays in control of the records.", status: "ready" },
  { item: "Security questionnaire", detail: "Send us your institution's form. We return it within five working days.", status: "ready" },
  { item: "Single sign-on", detail: "SAML or OIDC through your identity provider, on the Enterprise plan.", status: "on request" },
  { item: "Accessibility report", detail: "A VPAT covering the student and faculty apps against WCAG 2.1 AA.", status: "on request" },
  { item: "Data export", detail: "Every attempt, score and report as CSV, at any time, from the faculty portal.", status: "ready" },
]

function Procurement() {
  return (
    <section className={`${wrap} pt-24 md:pt-32`}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 className="m-0 max-w-[14ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.03] tracking-[-0.045em] text-[#0E0F12]">
            For your procurement team.
          </h2>
          <p className="m-0 mt-5 max-w-[40ch] text-[17px] leading-[1.6] text-[#4A4A48]">
            The documents IT and legal usually ask for, and where each one stands.
          </p>
        </div>
        <ul className="m-0 list-none p-0">
          {PAPERWORK.map((row) => (
            <li key={row.item} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 border-b border-[#E6E8EC] py-5 first:pt-0">
              <span className="text-[18px] font-bold tracking-[-0.02em] text-[#0E0F12]">{row.item}</span>
              <span className={`${mono.className} row-span-2 self-start whitespace-pre pt-1 text-[13px] ${row.status === "ready" ? "text-[#0066FF]" : "text-[#6B6A65]"}`}>
                [ {row.status.padEnd(10, " ")} ]
              </span>
              <span className="text-[15px] leading-[1.55] text-[#4A4A48]">{row.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ─── Disclosure + close ───────────────────────────────────────────────────────

function Close() {
  return (
    <section className={`${wrap} pb-24 pt-24 md:pb-32 md:pt-32`}>
      <div className="grid gap-12 border-t-[1.5px] border-[#0E0F12] pt-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16">
        <div>
          <h2 className="m-0 max-w-[18ch] text-[clamp(30px,3.6vw,44px)] font-bold leading-[1.05] tracking-[-0.045em] text-[#0E0F12]">
            Questions from your IT or legal team?
          </h2>
          <p className="m-0 mt-5 max-w-[48ch] text-[17px] leading-[1.6] text-[#4A4A48]">
            Bring them to a call. We will walk through how MedLab would sit inside your institution, and send the documents afterwards.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a call</Link></Button>
            <Button variant="outline" asChild><Link href="/privacy">Read the privacy policy</Link></Button>
          </div>
        </div>
        <div>
          <h3 className="m-0 text-[18px] font-bold tracking-[-0.02em] text-[#0E0F12]">Found a vulnerability?</h3>
          <p className="m-0 mt-3 text-[16px] leading-[1.6] text-[#4A4A48]">
            Email us with the details and how to reproduce it. We reply within two working days and will not take action against good-faith research.
          </p>
          <a href={`mailto:${CONTACT}?subject=Security%20report`} className={`${mono.className} mt-4 inline-block text-[14px] text-[#0066FF] hover:underline`}>
            {CONTACT}
          </a>
        </div>
      </div>
    </section>
  )
}

export default function SecurityPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#0E0F12]">
      <SharedNavbar active="Security" />
      <main>
        <Hero />
        <Commitments />
        <Access />
        <Processors />
        <Procurement />
        <Close />
      </main>
      <SharedFooter />
    </div>
  )
}
