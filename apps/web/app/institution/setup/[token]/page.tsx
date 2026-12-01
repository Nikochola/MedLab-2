import Link from "next/link"
import { redirect } from "next/navigation"

import { InstitutionOnboardingWizard } from "@/components/institution/InstitutionOnboardingWizard"
import { getServerSession, needsOnboarding } from "@/server/auth/session"
import { getInstitutionSetupContextByToken } from "@/server/institution/access"

export default async function InstitutionSetupPage({ params }: { params: { token: string } }) {
  const setupContext = await getInstitutionSetupContextByToken(params.token)

  if (!setupContext || setupContext.isExpired || setupContext.claimed_at) {
    const session = await getServerSession()

    if (session?.user?.id && (await needsOnboarding(session.user.id))) {
      redirect("/institution/onboarding")
    }

    return <SetupLinkProblem kind={!setupContext ? "unknown" : setupContext.claimed_at ? "used" : "expired"} institutionName={setupContext?.institution_name} />
  }

  return (
    <InstitutionOnboardingWizard
      initialAdminName={setupContext.full_name}
      initialEmail={setupContext.work_email}
      domainMatch={setupContext.existingInstitution ? { name: setupContext.existingInstitution.name, slug: setupContext.existingInstitution.slug } : null}
      setupLink={{
        token: params.token,
        requestId: setupContext.request_id,
        fullName: setupContext.full_name,
        workEmail: setupContext.work_email,
        institutionName: setupContext.institution_name,
        institutionType: setupContext.institution_type,
        estimatedStudents: setupContext.estimated_students
      }}
    />
  )
}

function SetupLinkProblem({ kind, institutionName }: { kind: "unknown" | "used" | "expired"; institutionName?: string | null }) {
  const subject = encodeURIComponent(`New MedLab setup link${institutionName ? ` for ${institutionName}` : ""}`)
  const copy = {
    used: {
      title: "This setup link has already been used",
      body: "Your institution's MedLab account is set up. Sign in with the email address the link was sent to.",
    },
    expired: {
      title: "This setup link has expired",
      body: "Setup links work for 7 days. Ask us for a new one and we'll send it straight away. Nothing you entered before is lost.",
    },
    unknown: {
      title: "This setup link isn't valid",
      body: "It may have been copied incompletely, or replaced by a newer link. Check the latest email from MedLab, or ask us for a new link.",
    },
  }[kind]
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0e0f12]">{copy.title}</h1>
        <p className="mt-3 text-sm leading-6 text-[#4a4a48]">{copy.body}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {kind === "used" ? (
            <Link href="/institution/login" className="institution-button-primary">Sign in</Link>
          ) : (
            <a href={`mailto:hello@medlabinteractive.com?subject=${subject}`} className="institution-button-primary">Ask for a new link</a>
          )}
          {kind !== "used" ? <Link href="/institution/login" className="institution-button-secondary">Sign in instead</Link> : null}
        </div>
      </div>
    </main>
  )
}
