import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Try MedLab: ECG and chest X-ray demo",
  description: "Read a 12-lead ECG or a chest X-ray with MedLab's tutor. No account needed.",
}

export default function DemoLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-[100dvh] bg-white text-[#0E0F12]">{children}</div>
}
