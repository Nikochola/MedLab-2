import Link from "next/link"

const columns = [
  {
    title: "Product",
    links: [
      { label: "MedLab for medical schools", href: "/" },
      { label: "RhythmLab", href: "/rhythmlab" },
      { label: "Curriculum", href: "/curriculum" },
      { label: "Semester pilot", href: "/#pilot" },
    ],
  },
  {
    title: "MedLab",
    links: [
      { label: "Faculty portal", href: "/faculty" },
      { label: "Educator portal", href: "/educators" },
      { label: "Student portal", href: "/students" },
      { label: "Blog", href: "/blog" },
      { label: "About", href: "/about" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "hello@medlabinteractive.com", href: "mailto:hello@medlabinteractive.com" },
      { label: "Security", href: "/security" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
]

export function SharedFooter() {
  return (
    <footer className="px-5 md:px-[80px]" style={{ borderTop: "1px solid #E6E8EC", paddingTop: 48, paddingBottom: 32 }}>
      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]" style={{ maxWidth: 1120, margin: "0 auto" }}>
        <div>
          <Link href="/">
            <img src="/logo.svg" alt="MedLab" style={{ height: 18 }} />
          </Link>
          <p style={{ fontSize: 14, color: "#6B6A65", lineHeight: 1.6, margin: "14px 0 0", maxWidth: 280 }}>
            The clinical reasoning platform for medical schools.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#0E0F12", margin: "0 0 14px" }}>{column.title}</p>
            <ul className="flex flex-col gap-2.5" style={{ margin: 0, padding: 0, listStyle: "none" }}>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} style={{ fontSize: 14, color: "#6B6A65" }} className="hover:text-[#0E0F12] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 13, color: "#9B9A94", margin: "40px auto 0", maxWidth: 1120 }}>© {new Date().getFullYear()} MedLab</p>
    </footer>
  )
}
