import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { FadeUp } from "@/components/motion/FadeUp"
import { InView } from "@/components/motion/InView"
import { DEMO_BOOKING_URL } from "../lib/runtimeUrls"

export const metadata: Metadata = {
  title: "About MedLab",
  description:
    "MedLab is a clinical reasoning platform for medical schools: objective-driven cases, structured feedback and competency reporting for faculty.",
  alternates: { canonical: "/about" },
}

const eyebrow = { fontSize: 12, fontWeight: 700, color: "#0066FF", letterSpacing: "0.1em", textTransform: "uppercase" as const, display: "block", marginBottom: 20 }
const h2 = { fontWeight: 700, fontSize: "clamp(28px, 3.5vw, 44px)", color: "#0E0F12", letterSpacing: "-0.04em", lineHeight: 1.1, margin: "0 0 20px" }
const body = { fontSize: 16, color: "#4A4A48", lineHeight: 1.75, margin: 0, letterSpacing: "-0.01em" }

// ─── Mission ──────────────────────────────────────────────────────────────────

function Mission() {
  return (
    <section className="px-5 md:px-[80px]" style={{ paddingTop: 96, paddingBottom: 80 }}>
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <FadeUp delay={0.04}>
          <span style={eyebrow}>About MedLab</span>
        </FadeUp>
        <FadeUp delay={0.08}>
          <h1 style={{ fontWeight: 700, fontSize: "clamp(36px, 5vw, 64px)", color: "#0E0F12", letterSpacing: "-0.045em", lineHeight: 1.05, margin: "0 0 28px" }}>
            Clinical reasoning training and assessment for medical schools.
          </h1>
        </FadeUp>
        <FadeUp delay={0.16}>
          <p style={{ ...body, fontSize: 19, color: "#6B6A65", maxWidth: 700 }}>
            Clinical reasoning is a core competency of every medical program, yet it is the hardest one to practise at scale and the hardest to measure before students reach the wards. MedLab gives programs a structured environment where students reason through realistic cases every week, and where faculty can see, measure and act on that reasoning.
          </p>
        </FadeUp>
      </div>
    </section>
  )
}

// ─── The problem we solve ─────────────────────────────────────────────────────

function Problem() {
  const points = [
    {
      title: "Practice is scarce",
      body: "Bedside teaching and simulation sessions are limited by faculty time and space. Most students get few structured opportunities to reason through a case before clerkships.",
    },
    {
      title: "Reasoning is hard to see",
      body: "Knowledge tests show what students remember, not how they think. Gaps in data interpretation or decision-making often surface only at OSCEs.",
    },
    {
      title: "Feedback does not scale",
      body: "Detailed feedback on every case attempt is impossible to deliver by hand for a full cohort, so most practice goes unreviewed.",
    },
  ]
  return (
    <section className="px-5 md:px-[80px]" style={{ background: "#F5F6F8", paddingTop: 80, paddingBottom: 80 }}>
      <InView>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <span style={eyebrow}>The problem</span>
          <h2 style={{ ...h2, maxWidth: 640 }}>Why programs adopt MedLab</h2>
          <div className="grid gap-4 md:grid-cols-3" style={{ marginTop: 36 }}>
            {points.map((point) => (
              <div key={point.title} style={{ background: "#fff", border: "1.5px solid #E6E8EC", borderRadius: 16, padding: 28 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: "#0E0F12", letterSpacing: "-0.02em", margin: "0 0 10px" }}>{point.title}</h3>
                <p style={{ ...body, fontSize: 14, color: "#6B6A65", lineHeight: 1.65 }}>{point.body}</p>
              </div>
            ))}
          </div>
        </div>
      </InView>
    </section>
  )
}

// ─── How we build ─────────────────────────────────────────────────────────────

function Approach() {
  const principles = [
    {
      number: "01",
      title: "Built on learning objectives",
      body: "Every case and simulation is written against explicit learning objectives and current clinical guidelines, so faculty know exactly what each unit teaches and assesses before they assign it.",
    },
    {
      number: "02",
      title: "Mapped to your curriculum",
      body: "Units are tagged by body system, year level and reasoning competency, and come with ready-made semester plans that slot into existing teaching blocks.",
    },
    {
      number: "03",
      title: "AI that questions, not answers",
      body: "MedLab's AI tutor guides students with questions, the way a good clinical teacher does. It does not hand out diagnoses, and it is scoped to the case in front of the student.",
    },
    {
      number: "04",
      title: "Evidence for faculty",
      body: "Every attempt feeds cohort analytics and a competency report that faculty can export for curriculum review, student support and accreditation documentation.",
    },
  ]
  return (
    <section className="px-5 md:px-[80px]" style={{ paddingTop: 88, paddingBottom: 88 }}>
      <InView>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <span style={eyebrow}>How we build</span>
          <h2 style={{ ...h2, maxWidth: 640 }}>Built for programs, not just for individual study</h2>
          <div className="grid gap-x-12 gap-y-10 md:grid-cols-2" style={{ marginTop: 44 }}>
            {principles.map((principle) => (
              <div key={principle.number} className="flex gap-5">
                <span style={{ fontSize: 13, fontWeight: 700, color: "#0066FF", letterSpacing: "0.04em", flexShrink: 0, paddingTop: 3 }}>{principle.number}</span>
                <div>
                  <h3 style={{ fontSize: 19, fontWeight: 700, color: "#0E0F12", letterSpacing: "-0.025em", margin: "0 0 10px" }}>{principle.title}</h3>
                  <p style={{ ...body, fontSize: 15, color: "#6B6A65" }}>{principle.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </InView>
    </section>
  )
}

// ─── Commitments ──────────────────────────────────────────────────────────────

function Commitments() {
  const commitments = [
    { title: "Student data stays yours", body: "Student data is never sold and never used to train third-party AI models." },
    { title: "Role-based access", body: "Administrators, educators and students each see only what their role allows. Educators see only their own classes." },
    { title: "Invite-only workspaces", body: "Institution workspaces are provisioned by MedLab and joined by invitation only." },
    { title: "Exportable records", body: "Performance data can be exported at any time as CSV, by institution or by class." },
  ]
  return (
    <section className="px-5 md:px-[80px]" style={{ background: "#0E0F12", paddingTop: 80, paddingBottom: 80 }}>
      <InView>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <span style={{ ...eyebrow, color: "#5B9BFF" }}>Our commitments</span>
          <h2 style={{ ...h2, color: "#fff", maxWidth: 640 }}>Responsible by default</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" style={{ marginTop: 36 }}>
            {commitments.map((item) => (
              <div key={item.title} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 16, padding: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "#fff", letterSpacing: "-0.02em", margin: "0 0 8px" }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: "rgba(255,255,255,0.55)", lineHeight: 1.65, margin: 0 }}>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </InView>
    </section>
  )
}

// ─── CTA ──────────────────────────────────────────────────────────────────────

function CTA() {
  return (
    <section className="px-5 md:px-[80px]" style={{ paddingTop: 88, paddingBottom: 96 }}>
      <InView>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8" style={{ maxWidth: 1100, margin: "0 auto", border: "1.5px solid #E6E8EC", borderRadius: 20, padding: "44px 40px" }}>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: "clamp(24px, 3vw, 34px)", color: "#0E0F12", letterSpacing: "-0.035em", lineHeight: 1.15, margin: "0 0 10px" }}>
              Talk to us about your program.
            </h2>
            <p style={{ fontSize: 15, color: "#6B6A65", lineHeight: 1.65, margin: 0, maxWidth: 480 }}>
              A 30-minute call with the MedLab team: we walk through the faculty portal and map MedLab to one of your teaching blocks.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3" style={{ flexShrink: 0 }}>
            <Button asChild><Link href={DEMO_BOOKING_URL} target="_blank" rel="noreferrer">Book a demo</Link></Button>
            <Button variant="outline" asChild><Link href="/">For medical schools</Link></Button>
          </div>
        </div>
      </InView>
    </section>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AboutPage() {
  return (
    <div style={{ backgroundColor: "#FFFFFF", color: "#0E0F12", minHeight: "100vh" }} className="overflow-x-clip">
      <SharedNavbar active="About" />
      <Mission />
      <Problem />
      <Approach />
      <Commitments />
      <CTA />
      <SharedFooter />
    </div>
  )
}
