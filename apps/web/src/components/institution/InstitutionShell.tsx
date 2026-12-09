"use client"

// Faculty/admin portal shell. Deliberately mirrors the student StudentShell (same sidebar,
// top bar, nav pills and white canvas) so the whole product feels like one app.

import type { CSSProperties, ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { GettingStartedPopup } from "@/components/institution/GettingStartedPopup"
import { UserAvatar } from "@/components/ui/user-avatar"
import {
  Books,
  ChalkboardTeacher,
  ChartBar,
  FileText,
  Gear,
  GraduationCap,
  House,
  Question,
  type Icon,
} from "@phosphor-icons/react"


type Role = "INSTITUTION_ADMIN" | "EDUCATOR"
type NavEntry = { label: string; href: string; icon: Icon; adminOnly?: boolean; matchPaths?: string[]; educatorLabel?: string }

const TEACHING: NavEntry[] = [
  { label: "Overview", href: "/institution/overview", icon: House, educatorLabel: "This week" },
  { label: "Classes", href: "/institution/courses", icon: GraduationCap, matchPaths: ["/institution/courses", "/institution/students"] },
  { label: "Educators", href: "/institution/educators", icon: ChalkboardTeacher, adminOnly: true },
  { label: "Case library", href: "/institution/library", icon: Books },
  // Educators follow their students from their classes and the home page; institution-wide
  // analytics and reports are for administrators.
  { label: "Analytics", href: "/institution/analytics", icon: ChartBar, adminOnly: true },
  { label: "Reports", href: "/institution/reports", icon: FileText, adminOnly: true },
]

const WORKSPACE: NavEntry[] = [
  // Integrations and Enterprise live as tabs inside Settings, so the sidebar fits without scrolling.
  { label: "Settings", href: "/institution/settings", icon: Gear, matchPaths: ["/institution/settings", "/institution/integrations", "/institution/enterprise"], educatorLabel: "Account" },
  { label: "Support", href: "/institution/support", icon: Question },
]

// Same sizes as the student sidebar (ShellNavItem). Hover is pure CSS, so it responds instantly.
function NavItem({ item, pathname }: { item: NavEntry; pathname: string }) {
  const active = (item.matchPaths || [item.href]).some((path) => pathname === path || pathname.startsWith(`${path}/`))
  const NavIcon = item.icon
  return (
    <Link
      href={item.href}
      prefetch
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-[9px] border-[1.5px] px-4 py-3 text-[15px] font-medium transition-colors ${
        active ? "border-[#C7D9FF] bg-[#EEF3FF] text-[#0066FF]" : "border-transparent text-[#6B6A65] hover:bg-[#F5F5F3] hover:text-[#0E0F12]"
      }`}
    >
      <NavIcon size={20} weight={active ? "fill" : "regular"} className={active ? "text-[#0066FF]" : "text-[#9B9A94]"} />
      {item.label}
    </Link>
  )
}

function visible(items: NavEntry[], role: Role) {
  return items
    .filter((item) => !item.adminOnly || role === "INSTITUTION_ADMIN")
    .map((item) => (role === "EDUCATOR" && item.educatorLabel ? { ...item, label: item.educatorLabel } : item))
}

export type InstitutionShellProps = {
  children: ReactNode
  institutionName: string
  /** The institution's own logo, from setup or Settings. Shown beside the MedLab logo. */
  institutionLogoUrl?: string | null
  /** The signed-in person, shown at the foot of the sidebar with their photo. */
  user?: { name: string; avatarUrl: string | null }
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
      : props.institutionLogoUrl
        ? (
          <span className="flex min-w-0 items-center gap-3">
            <img src={props.institutionLogoUrl} alt={props.institutionName} className="max-w-[80px] shrink-0 object-contain object-left" style={{ height: 30 }} />
            <span className="h-6 w-px shrink-0 bg-[#E8E6DF]" aria-hidden="true" />
            <img src="/images/logo_black.svg" alt="MedLab" style={{ height: 16 }} />
          </span>
        )
        : <img src="/images/logo_black.svg" alt="MedLab" style={{ height: 20 }} />

  return (
    <div
      className="institution-shell h-screen w-screen overflow-hidden bg-white text-slate-900"
      style={{ height: "100dvh", "--institution-primary": props.primaryColor || "#0066FF", "--institution-accent": props.accentColor || "#EEF3FF" } as CSSProperties}
    >
      <div className="flex h-full">
        {/* Sidebar (desktop) — same as the student sidebar */}
        <aside className="institution-rail hidden h-full flex-shrink-0 flex-col lg:flex" style={{ width: 240, backgroundColor: "white", borderRight: "1px solid #E8E6DF" }}>
          <div className="flex shrink-0 items-center px-6" style={{ height: 72 }}>
            <Link href="/institution/overview">{logo}</Link>
          </div>
          <nav className="flex flex-1 flex-col gap-1 overflow-hidden px-3 py-4" aria-label="Institution portal">
            {teaching.map((item) => <NavItem key={item.href} item={item} pathname={pathname} />)}
            <div className="mx-4 my-2 h-px shrink-0 bg-[#EFEDE7]" />
            {workspace.map((item) => <NavItem key={item.href} item={item} pathname={pathname} />)}
            {props.user ? (
              <Link href="/institution/settings" className="mt-auto flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 transition-colors hover:bg-[#F5F5F3]" title="Your account">
                <UserAvatar url={props.user.avatarUrl} name={props.user.name} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-[#0E0F12]">{props.user.name}</span>
                  <span className="block truncate text-[12px] text-[#9B9A94]">{props.institutionName}</span>
                </span>
              </Link>
            ) : (
              <p className="mt-auto truncate px-3.5 pt-4 text-[12px] text-[#9B9A94]" title={props.institutionName}>{props.institutionName}</p>
            )}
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
          {props.role === "INSTITUTION_ADMIN" ? <GettingStartedPopup /> : null}
        </div>
      </div>
    </div>
  )
}
