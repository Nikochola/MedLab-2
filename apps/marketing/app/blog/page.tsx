import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SharedFooter } from "@/components/sections/SharedFooter"
import { SharedNavbar } from "@/components/sections/SharedNavbar"
import { articles } from "@/lib/articles"

export const metadata: Metadata = {
  title: "Clinical Reasoning Blog",
  description: "Practical guides on clinical reasoning, ECG interpretation, chest X-ray practice, OSCE preparation and medical education.",
  alternates: {
    canonical: "/blog",
  },
}

export default function BlogPage() {
  return (
    <div style={{ backgroundColor: "#FFFFFF", color: "#0E0F12", minHeight: "100vh" }} className="overflow-x-clip">
      <SharedNavbar active="Blog" />

      <main>
        <section className="px-5 md:px-[80px]" style={{ paddingTop: 80, paddingBottom: 56 }}>
          <div style={{ maxWidth: 1040, margin: "0 auto" }}>
            <p style={{ color: "#0066FF", fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 16px" }}>
              MedLab Blog
            </p>
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
              <div style={{ maxWidth: 720 }}>
                <h1 style={{ fontSize: "clamp(42px, 5.5vw, 72px)", fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.04, margin: 0 }}>
                  Clinical reasoning guides for medical students and educators.
                </h1>
                <p style={{ color: "#6B6A65", fontSize: 18, lineHeight: 1.65, margin: "22px 0 0" }}>
                  Practical articles on ECGs, X-rays, OSCEs, patient scenarios, AI simulation, and scalable feedback.
                </p>
              </div>
              <Button asChild>
                <Link href="/">Start Learning Free</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="px-5 md:px-[80px]" style={{ paddingBottom: 72 }}>
          <div className="grid gap-5 md:grid-cols-2" style={{ maxWidth: 1040, margin: "0 auto" }}>
            {articles.map((article) => (
              <Link
                key={article.slug}
                href={`/blog/${article.slug}`}
                style={{ background: "#fff", border: "1.5px solid #E6E8EC", borderRadius: 20, padding: 28, textDecoration: "none" }}
              >
                <p style={{ color: "#9B9A94", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", margin: "0 0 16px" }}>
                  {article.category}
                </p>
                <h2 style={{ color: "#0E0F12", fontSize: 26, fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.14, margin: "0 0 14px" }}>
                  {article.title}
                </h2>
                <p style={{ color: "#6B6A65", fontSize: 15, lineHeight: 1.65, margin: "0 0 20px" }}>
                  {article.excerpt}
                </p>
                <span style={{ color: "#0066FF", fontSize: 14, fontWeight: 700 }}>
                  Read article
                </span>
              </Link>
            ))}
          </div>
        </section>

      </main>

      <SharedFooter />
    </div>
  )
}
