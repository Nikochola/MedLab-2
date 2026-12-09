import { ToastNotice } from "@/components/ui/toast-notice"
import { InviteEducatorDialog } from "@/components/institution/InviteEducatorDialog"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import {
  inviteMembers,
  listPendingInstitutionInvites,
  listStarterCourses,
  listStarterPeople,
  listUnplacedEducators,
  requireStarterPortalContext,
  resendInstitutionInvite,
  revokeInstitutionInvite
} from "@/server/institution"

export default async function InstitutionEducatorsPage({ searchParams }: { searchParams?: { status?: string } }) {
  const { context } = await requireStarterPortalContext("/institution/educators")
  if (context.membership.role !== "INSTITUTION_ADMIN") redirect("/institution/overview")

  const [courses, people, invites] = await Promise.all([
    listStarterCourses(context),
    listStarterPeople(context),
    listPendingInstitutionInvites(context)
  ])
  const inClasses = people.filter((person) => person.role === "EDUCATOR")
  // Educators invited without a class (for example during setup) belong to the institution too.
  const unplaced = await listUnplacedEducators(context, new Set(inClasses.map((person) => person.userId)))
  const educators = [...inClasses, ...unplaced]
  const pendingInvites = invites.filter((invite) => invite.role === "EDUCATOR")

  async function inviteEducatorAction(formData: FormData) {
    "use server"
    const { context: actionContext, sessionWithRole: actionSession } = await requireStarterPortalContext("/institution/educators")
    if (actionContext.membership.role !== "INSTITUTION_ADMIN") throw new Error("Not authorized")
    const courseId = String(formData.get("course_id") || "")
    const name = String(formData.get("name") || "").trim()
    const email = String(formData.get("email") || "").trim()
    const summary = await inviteMembers({
      institutionId: actionContext.institution.id,
      courseId,
      invitedByUserId: actionSession.session.user.id,
      role: "EDUCATOR",
      rows: [{ email, name, metadata: { name } }]
    })
    revalidatePath("/institution/educators")
    redirect(`/institution/educators?status=${summary.invited_count ? "invited" : "not-sent"}`)
  }

  async function resendAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/educators")
    await resendInstitutionInvite(actionContext, String(formData.get("invite_id") || ""))
    revalidatePath("/institution/educators")
    redirect("/institution/educators?status=resent")
  }

  async function revokeAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/educators")
    await revokeInstitutionInvite(actionContext, String(formData.get("invite_id") || ""))
    revalidatePath("/institution/educators")
    redirect("/institution/educators?status=revoked")
  }

  const statusCopy: Record<string, string> = {
    invited: "Educator invitation sent.",
    "not-sent": "The invitation was not sent. Check for an existing invite or email delivery error.",
    resent: "A new invitation link was sent.",
    revoked: "Invitation cancelled."
  }

  const formatDate = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
  const courseOptions = courses.map((course) => ({ id: course.id, name: course.name }))

  return (
    <main>
      <header className="institution-page-header">
        <div>
          <h1 className="institution-title">Educators</h1>
          <p className="mt-1 text-sm text-[#77746d]">
            {educators.length} {educators.length === 1 ? "educator" : "educators"}
            {pendingInvites.length ? `, ${pendingInvites.length} invited` : ""}
          </p>
        </div>
        {educators.length || pendingInvites.length ? <InviteEducatorDialog action={inviteEducatorAction} courses={courseOptions} /> : null}
      </header>

      {searchParams?.status && statusCopy[searchParams.status] ? <ToastNotice message={statusCopy[searchParams.status]} tone={/not|fail|error/i.test(searchParams.status) ? "error" : "success"} /> : null}

      {!educators.length && !pendingInvites.length ? (
        <section className="rounded-[20px] bg-[#F4F6FA] px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-[#0E0F12]">Invite the people who teach with you</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6B6A65]">Educators assign units to their classes, see each student&apos;s attempts, and export reports. They never see other educators&apos; classes unless you add them.</p>
          <div className="mt-6 flex justify-center"><InviteEducatorDialog action={inviteEducatorAction} courses={courseOptions} label="Invite your first educator" /></div>
        </section>
      ) : (
        <div className="space-y-8">
          {educators.length ? (
            <section aria-label="Educators" className="overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
              <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_140px] gap-4 border-b border-[#EFEDE7] bg-[#FAFAF9] px-5 py-2.5 text-xs font-medium text-[#8a8881] md:grid">
                <span>Educator</span><span>Classes</span><span className="text-right">Students they follow</span>
              </div>
              <ul className="divide-y divide-[#EFEDE7]">
                {educators.map((educator) => (
                  <li key={educator.userId} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_140px] md:items-center md:gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-sm font-semibold text-[#0047CC]">{(educator.name || educator.email).slice(0, 1).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#252521]">{educator.name || educator.email}</p>
                        <p className="truncate text-xs text-[#8a8881]">{educator.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {educator.courses.length ? educator.courses.map((course) => (
                        <a key={course.id} href={`/institution/courses/${course.id}`} className="rounded-full bg-[#F4F6FA] px-2.5 py-1 text-xs font-medium text-[#4A4A48] hover:bg-[#EEF3FF] hover:text-[#0047CC]">{course.name}</a>
                      )) : <span className="text-xs text-[#8a8881]">No classes yet</span>}
                    </div>
                    <p className="text-sm tabular-nums text-[#4A4A48] md:text-right">{educator.assignedStudentCount}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {pendingInvites.length ? (
            <section aria-labelledby="pending-heading">
              <h2 id="pending-heading" className="text-base font-semibold text-[#0E0F12]">Invited</h2>
              <p className="mt-0.5 text-sm text-[#77746d]">They join your educators list once they accept.</p>
              <ul className="mt-3 divide-y divide-[#EFEDE7] overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
                {pendingInvites.map((invite) => (
                  <li key={invite.id} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#252521]">{invite.email}</p>
                      <p className="mt-0.5 text-xs text-[#8a8881]">
                        {invite.courseName || "No class"}, {invite.expired ? <span className="font-medium text-[#B45309]">link expired</span> : `link valid until ${formatDate(invite.expiresAt)}`}
                      </p>
                      {invite.deliveryError ? <p className="mt-0.5 text-xs text-[#B42318]">The email didn&apos;t send: {invite.deliveryError}</p> : null}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <form action={resendAction}><input type="hidden" name="invite_id" value={invite.id} /><button className="h-8 rounded-[8px] px-3 text-xs font-semibold text-[#0066FF] hover:bg-[#EEF3FF]">{invite.expired ? "Send a new link" : "Resend"}</button></form>
                      <form action={revokeAction}><input type="hidden" name="invite_id" value={invite.id} /><button className="h-8 rounded-[8px] px-3 text-xs font-semibold text-[#8a8881] hover:bg-[#FDF0F0] hover:text-[#B42318]">Cancel invite</button></form>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </main>
  )
}
