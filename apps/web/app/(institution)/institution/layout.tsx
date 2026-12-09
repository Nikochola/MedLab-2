import { redirect } from "next/navigation"
import type { CSSProperties, ReactNode } from "react"

import { InstitutionShell } from "@/components/institution/InstitutionShell"
import { getCurrentInstitutionForUser } from "@/server/institution"
import { getInstitutionBranding } from "@/server/institution/enterprise"
import { supabaseAdmin } from "@/server/supabaseAdmin"
import { getServerSession, getSessionWithRole } from "@/server/auth/session"

export default async function InstitutionLayout({ children }: { children: ReactNode }) {
  // The session cookie gives the user id straight away, so the institution lookup
  // runs alongside the profile and role checks instead of after them.
  const session = await getServerSession()
  const [sessionWithRole, context] = await Promise.all([
    getSessionWithRole(),
    session?.user?.id ? getCurrentInstitutionForUser(session.user.id) : Promise.resolve(null),
  ])

  if (!sessionWithRole) {
    redirect("/institution/login?next=/institution/overview")
  }

  if (!context) {
    redirect(sessionWithRole.role === "student" ? "/learn" : "/institution/onboarding")
  }

  // Institution membership is authoritative for portal access. A student's
  // profile-level role may still be "institution", so it cannot safely gate
  // the staff portal by itself.
  if (context.membership.role === "STUDENT") {
    redirect("/learn")
  }

  const userName = sessionWithRole.session.user.name || sessionWithRole.session.user.email?.split("@")[0] || "MedLab member"
  const userEmail = sessionWithRole.session.user.email || ""
  const [branding, { data: ownProfile }] = await Promise.all([
    getInstitutionBranding(context),
    supabaseAdmin.from("profiles").select("avatar_url").eq("id", sessionWithRole.session.user.id).maybeSingle(),
  ])
  const shellStyle = branding ? { "--institution-primary": branding.primaryColor, "--institution-accent": branding.accentColor } as CSSProperties : undefined

  return (
    <>
      {branding?.faviconUrl ? <link rel="icon" href={branding.faviconUrl} /> : null}
      <InstitutionShell
        institutionName={context.institution.name}
        institutionLogoUrl={context.institution.logo_url || null}
        user={{ name: userName, avatarUrl: ownProfile?.avatar_url ? String(ownProfile.avatar_url) : null }}
        role={context.membership.role as "INSTITUTION_ADMIN" | "EDUCATOR"}
        brandName={branding?.productName || null}
        brandLogoUrl={branding?.logoUrl || null}
        primaryColor={branding?.primaryColor || null}
        accentColor={branding?.accentColor || null}
      >
        {children}
      </InstitutionShell>
    </>
  )
}
