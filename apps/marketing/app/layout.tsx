import type { Metadata } from "next"
import { Instrument_Sans } from "next/font/google"
import Script from "next/script"
import "./globals.css"

const siteUrl = new URL(
  process.env.NEXT_PUBLIC_MARKETING_URL ||
    process.env.MARKETING_URL ||
    "https://medlabinteractive.com"
)

const title = "MedLab | The clinical reasoning platform for medical schools"
const description =
  "MedLab is a B2B education software platform for medical schools and universities. Faculty assign ECG and chest X-ray cases mapped to learning objectives, an AI tutor coaches each student's reasoning, and a faculty portal reports competency for curriculum review and accreditation."

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl.origin}/#organization`,
      name: "MedLab",
      alternateName: "MedLab Interactive",
      url: siteUrl.origin,
      logo: `${siteUrl.origin}/logo.svg`,
      email: "hello@medlabinteractive.com",
      description:
        "MedLab builds clinical reasoning training and assessment software for medical schools. It sells annual per-student licences and paid semester pilots to universities, medical faculties and teaching hospitals.",
      knowsAbout: [
        "Medical education",
        "Clinical reasoning",
        "ECG interpretation",
        "Chest X-ray interpretation",
        "Competency-based medical education",
        "Case-based learning",
      ],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl.origin}/#software`,
      name: "MedLab",
      url: siteUrl.origin,
      applicationCategory: "EducationalApplication",
      applicationSubCategory: "Medical education software (EdTech, SaaS)",
      operatingSystem: "Web browser",
      publisher: { "@id": `${siteUrl.origin}/#organization` },
      audience: {
        "@type": "EducationalAudience",
        educationalRole: "Medical schools, university medical faculties, course directors and clinical educators",
      },
      description:
        "A web platform where medical students practise ECG and chest X-ray interpretation on clinician-reviewed cases with an AI tutor, while faculty assign cases, apply ready-made semester plans and track cohort competency in a faculty portal.",
      featureList: [
        "Clinician-reviewed ECG and chest X-ray cases mapped to learning objectives",
        "Unlimited generated 12-lead ECGs",
        "AI tutor that questions students step by step",
        "Faculty portal for courses, assignments and semester plans",
        "Competency and outcomes reports with CSV and PDF export",
        "Institution data export and deletion",
      ],
      offers: {
        "@type": "Offer",
        category: "Annual institutional licence, priced per student per year",
        url: `${siteUrl.origin}/#pilot`,
      },
    },
  ],
}

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
})

export const metadata: Metadata = {
  metadataBase: siteUrl,
  applicationName: "MedLab",
  title: {
    default: title,
    template: "%s | MedLab",
  },
  description,
  keywords: [
    "clinical reasoning platform",
    "medical school software",
    "medical education software",
    "ECG interpretation training",
    "chest X-ray teaching",
    "competency-based medical education",
    "medical school assessment",
    "faculty analytics",
    "AI tutor for medical students",
  ],
  category: "Education technology",
  creator: "MedLab",
  publisher: "MedLab",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "MedLab",
    title,
    description,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "MedLab clinical reasoning platform preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/twitter-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrumentSans.variable} scroll-smooth`}>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
      </head>
      <body className="antialiased" style={{ backgroundColor: "#FFFFFF", color: "#0E0F12", fontFamily: "var(--font-instrument-sans), system-ui, sans-serif" }}>
        <Script
          defer
          data-website-id="dfid_GOAXYCcC4YzgRGLJFgj8q"
          data-domain="medlabinteractive.com"
          src="https://datafa.st/js/script.js"
        />
        {children}
      </body>
    </html>
  )
}
