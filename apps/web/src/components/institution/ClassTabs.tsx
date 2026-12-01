"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export function ClassTabs({ courseId }: { courseId: string }) {
  const pathname = usePathname() || ""
  const base = `/institution/courses/${courseId}`
  const tabs = [
    { href: base, label: "Overview", active: pathname === base },
    { href: `${base}/students`, label: "Students", active: pathname.startsWith(`${base}/students`) },
    { href: `${base}/assignments`, label: "Assignments", active: pathname.startsWith(`${base}/assignments`) },
    { href: `${base}/curriculum`, label: "Curriculum", active: pathname.startsWith(`${base}/curriculum`) },
    { href: `/institution/analytics?courseId=${courseId}`, label: "Analytics", active: false },
  ]
  return (
    <nav aria-label="Class sections" className="mt-6 flex gap-1 overflow-x-auto border-b border-[#E8E6DF]">
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={`-mb-px shrink-0 border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors ${tab.active ? "border-[#0066FF] text-[#0E0F12]" : "border-transparent text-[#6B6A65] hover:text-[#0E0F12]"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
