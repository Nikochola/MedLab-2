"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

// Settings, Integrations and Enterprise share one place in the sidebar; these tabs move between them.
export function SettingsTabs({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname() || ""
  const tabs = [
    { href: "/institution/settings", label: "General" },
    ...(isAdmin ? [{ href: "/institution/integrations", label: "Integrations" }, { href: "/institution/enterprise", label: "Enterprise" }] : []),
  ]
  if (tabs.length < 2) return null
  return (
    <nav aria-label="Settings sections" className="mb-6 flex gap-1 border-b border-[#E8E6DF]">
      {tabs.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors ${active ? "border-[#0066FF] text-[#0E0F12]" : "border-transparent text-[#6B6A65] hover:text-[#0E0F12]"}`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
