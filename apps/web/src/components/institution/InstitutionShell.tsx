"use client"

// Faculty/admin portal shell. Deliberately mirrors the student StudentShell (same sidebar,
// top bar, nav pills and white canvas) so the whole product feels like one app.

import type { CSSProperties, ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Books,
  ChalkboardTeacher,
  ChartBar,
  ClipboardText,
  FileText,
  Gear,
  GraduationCap,
  House,
  PlugsConnected,
  Question,
  ShieldCheck,
  Users,
  type Icon,
} from "@phosphor-icons/react"

import { ShellNavItem } from "@/components/shell/ShellNavItem"

type Role = "INSTITUTION_ADMIN" | "EDUCATOR"
type NavEntry = { label: string; href: string; icon: Icon; adminOnly?: boolean }

const TEACHING: NavEntry[] = [
  { label: "Overview", href: "/institution/overview", icon: House },
  { label: "Classes", href: "/institution/courses", icon: GraduationCap },
  { label: "Educators", href: "/institution/educators", icon: ChalkboardTeacher, adminOnly: true },
  { label: "Students", href: "/institution/students", icon: Users },
  { label: "Case library", href: "/institution/library", icon: Books },
  { label: "Assignments", href: "/institution/assignments", icon: ClipboardText },
  { label: "Analytics", href: "/institution/analytics", icon: ChartBar },
  { label: "Reports", href: "/institution/reports", icon: FileText },
]

const WORKSPACE: NavEntry[] = [
  { label: "Integrations", href: "/institution/integrations", icon: PlugsConnected, adminOnly: true },
  { label: "Enterprise", href: "/institution/enterprise", icon: ShieldCheck, adminOnly: true },
  { label: "Settings", href: "/institution/settings", icon: Gear },
  { label: "Support", href: "/institution/support", icon: Question },
]

function visible(items: NavEntry[], role: Role) {
  return items.filter((item) => !item.adminOnly || role === "INSTITUTION_ADMIN")
}

export type InstitutionShellProps = {
  children: ReactNode
  institutionName: string
  role: Role
  brandName?: string | null
  brandLogoUrl?: string | null
  primaryColor?: string | null
  accentColor?: string | null
}

export function InstitutionShell(props: InstitutionShellProps) {
  const pathname = usePathname() || ""
  const teaching = visible(TEACHING, props.role)
  const workspace = visible(WORKSPACE, props.role)

  const logo = props.brandLogoUrl
    ? <img src={props.brandLogoUrl} alt={props.brandName || props.institutionName} className="max-w-[170px] object-contain object-left" style={{ height: 28 }} />
    : props.brandName
      ? <span className="text-lg font-semibold tracking-[-.03em] text-[#0e0f12]">{props.brandName}</span>
      : <img src="/images/logo_black.svg" alt="MedLab" style={{ height: 20 }} />

  return (
    <div
      className="institution-shell h-screen w-screen overflow-hidden bg-white text-slate-900"
      style={{ height: "100dvh", "--institution-primary": props.primaryColor || "#0066FF", "--institution-accent": props.accentColor || "#EEF3FF" } as CSSProperties}
    >
      <div className="flex h-full">
        {/* Sidebar (desktop) — same as the student sidebar */}
        <aside className="institution-rail hidden h-full flex-shrink-0 flex-col lg:flex" style={{ width: 240, backgroundColor: "white", borderRight: "1px solid #E8E6DF" }}>
          <div className="flex items-center px-6" style={{ height: 72 }}>
            <Link href="/institution/overview">{logo}</Link>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-3 py-4" aria-label="Institution portal">
            {teaching.map((item) => <ShellNavItem key={item.href} href={item.href} label={item.label} icon={item.icon} />)}
            <p className="px-4 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9B9A94]">Workspace</p>
            {workspace.map((item) => <ShellNavItem key={item.href} href={item.href} label={item.label} icon={item.icon} />)}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile header (desktop uses the sidebar only) */}
          <header className="institution-topbar flex shrink-0 items-center justify-between gap-3 bg-white px-4 lg:hidden" style={{ height: 60, borderBottom: "1px solid #E8E6DF" }}>
            <span className="shrink-0">{logo}</span>
            <span className="max-w-[60%] truncate text-[13px] font-semibold" style={{ color: "#0E0F12" }}>{props.institutionName}</span>
          </header>

          {/* Mobile nav */}
          <nav className="institution-mobile-nav flex shrink-0 gap-1 overflow-x-auto border-b border-[#E8E6DF] bg-white px-3 py-2 lg:hidden" aria-label="Institution portal">
            {[...teaching, ...workspace].map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
              const NavIcon = item.icon
              return (
                <Link key={item.href} href={item.href} className="flex shrink-0 items-center gap-2 rounded-[9px] px-3 py-2 text-[13px] font-medium" style={{ backgroundColor: active ? "#EEF3FF" : "transparent", border: active ? "1.5px solid #C7D9FF" : "1.5px solid transparent", color: active ? "#0066FF" : "#6B6A65" }}>
                  <NavIcon size={16} weight={active ? "fill" : "regular"} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <main className="institution-main relative flex-1 overflow-y-auto overflow-x-hidden">
            <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 lg:py-12">{props.children}</div>
          </main>
        </div>
      </div>
    </div>
  )
}
