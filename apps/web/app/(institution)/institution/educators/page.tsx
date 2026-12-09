import { ToastNotice } from "@/components/ui/toast-notice"
import { FormSelect } from "@/components/ui/form-controls"
import { setClassEducator } from "@/server/institution/classWork"
import { InviteEducatorDialog } from "@/components/institution/InviteEducatorDialog"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import {
  inviteMembers,
  listPendingInstitutionInvites,
  listStarterCourses,
  listInstitutionStaff,
  listStarterPeople,
  requireStarterPortalContext,
  setStaffRole,
  resendInstitutionInvite,
  revokeInstitutionInvite
} from "@/server/institution"

export default async function InstitutionEducatorsPage({ searchParams }: { searchParams?: { status?: string } }) {
  const { context } = await requireStarterPortalContext("/institution/educators")
  if (context.membership.role !== "INSTITUTION_ADMIN") redirect("/institution/overview")

  const [courses, people, invites, staff] = await Promise.all([
    listStarterCourses(context),
    listStarterPeople(context),
    listPendingInstitutionInvites(context),
    listInstitutionStaff(context)
  ])
  // Everyone on the team by their institution role, with the classes they teach (from class memberships).
  const byUser = new Map(people.map((person) => [person.userId, person]))
  const team = staff.map((member) => {
    const person = byUser.get(member.userId)
    return { ...member, courses: person?.role === "EDUCATOR" ? person.courses : [], assignedStudentCount: person?.assignedStudentCount || 0 }
  })
  const educators = team.filter((member) => member.role === "EDUCATOR")
  const admins = team.filter((member) => member.role === "INSTITUTION_ADMIN")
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

  async function setRoleAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/educators")
    const role = String(formData.get("role") || "") as "INSTITUTION_ADMIN" | "EDUCATOR"
    let status = role === "INSTITUTION_ADMIN" ? "made-admin" : "made-educator"
    try {
      await setStaffRole(actionContext, String(formData.get("user_id") || ""), role)
    } catch (error) {
      status = /at least one administrator/.test(error instanceof Error ? error.message : "") ? "last-admin" : "role-failed"
    }
    revalidatePath("/institution/educators")
    redirect(`/institution/educators?status=${status}`)
  }

  async function classAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/educators")
    const teaches = formData.get("teaches") === "1"
    const courseId = String(formData.get("course_id") || "")
    if (!courseId) redirect("/institution/educators")
    let status = teaches ? "class-added" : "class-removed"
    try {
      await setClassEducator(actionContext, { userId: String(formData.get("user_id") || ""), courseId, teaches })
    } catch {
      status = "class-failed"
    }
    revalidatePath("/institution/educators")
    revalidatePath(`/institution/courses/${courseId}`, "layout")
    redirect(`/institution/educators?status=${status}`)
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
    revoked: "Invitation cancelled.",
    "made-admin": "They're now a co-administrator.",
    "made-educator": "They're now an educator.",
    "last-admin": "Your institution needs at least one administrator. Make someone else an administrator first.",
    "role-failed": "The role couldn't be changed. Try again.",
    "class-added": "Added to the class.",
    "class-removed": "Removed from the class.",
    "class-failed": "That class change didn't go through. Try again."
  }

  const formatDate = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
  const courseOptions = courses.map((course) => ({ id: course.id, name: course.name }))

  return (
    <main>
      <header className="institution-page-header">
        <div>
          <h1 className="institution-title">Educators</h1>
          <p className="mt-1 text-sm text-[#77746d]">
            {admins.length} {admins.length === 1 ? "administrator" : "administrators"}, {educators.length} {educators.length === 1 ? "educator" : "educators"}
            {pendingInvites.length ? `, ${pendingInvites.length} invited` : ""}
          </p>
        </div>
        {educators.length || pendingInvites.length ? <InviteEducatorDialog action={inviteEducatorAction} courses={courseOptions} /> : null}
      </header>

      {searchParams?.status && statusCopy[searchParams.status] ? <ToastNotice message={statusCopy[searchParams.status]} tone={/not|fail|error|last-admin/i.test(searchParams.status) ? "error" : "success"} /> : null}

      {!educators.length && !pendingInvites.length && admins.length <= 1 ? (
        <section className="rounded-[20px] bg-[#F4F6FA] px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-[#0E0F12]">Invite the people who teach with you</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6B6A65]">Educators assign units to their classes, see each student&apos;s attempts, and export reports. They never see other educators&apos; classes unless you add them.</p>
          <div className="mt-6 flex justify-center"><InviteEducatorDialog action={inviteEducatorAction} courses={courseOptions} label="Invite your first educator" /></div>
        </section>
      ) : (
        <div className="space-y-8">
          {team.length ? (
            <section aria-label="Your team" className="overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
              <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_110px_180px] gap-4 border-b border-[#EFEDE7] bg-[#FAFAF9] px-5 py-2.5 text-xs font-medium text-[#8a8881] md:grid">
                <span>Person</span><span>Classes</span><span className="text-right">Students they follow</span><span>Role</span>
              </div>
              <ul className="divide-y divide-[#EFEDE7]">
                {[...admins, ...educators].map((member) => (
                  <li key={member.userId} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_110px_180px] md:items-center md:gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-sm font-semibold text-[#0047CC]">{(member.name || member.email).replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, "").slice(0, 1).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#252521]">{member.name || member.email}{member.isYou ? <span className="ml-1.5 font-normal text-[#8a8881]">(you)</span> : null}</p>
                        <p className="truncate text-xs text-[#8a8881]">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {member.courses.map((course) => (
                        <span key={course.id} className="inline-flex items-center rounded-full bg-[#F4F6FA] text-xs font-medium text-[#4A4A48]">
                          <a href={`/institution/courses/${course.id}`} className="py-1 pl-2.5 pr-1 hover:text-[#0047CC]">{course.name}</a>
                          <form action={classAction}>
                            <input type="hidden" name="user_id" value={member.userId} />
                            <input type="hidden" name="course_id" value={course.id} />
                            <input type="hidden" name="teaches" value="0" />
                            <button aria-label={`Remove ${member.name || member.email} from ${course.name}`} title="Remove from class" className="mr-1 flex h-5 w-5 items-center justify-center rounded-full text-[#9B9A94] hover:bg-[#FDF0F0] hover:text-[#B42318]">
                              <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true"><path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                            </button>
                          </form>
                        </span>
                      ))}
                      {!member.courses.length ? <span className="text-xs text-[#8a8881]">{member.role === "INSTITUTION_ADMIN" ? "Not teaching a class" : "No classes yet"}</span> : null}
                      {courseOptions.some((course) => !member.courses.some((taught) => taught.id === course.id)) ? (
                        <form action={classAction} className="w-full max-w-[220px]">
                          <input type="hidden" name="user_id" value={member.userId} />
                          <input type="hidden" name="teaches" value="1" />
                          <FormSelect
                            name="course_id"
                            submitOnChange
                            placeholder="Add to class"
                            ariaLabel={`Add ${member.name || member.email} to a class`}
                            options={courseOptions.filter((course) => !member.courses.some((taught) => taught.id === course.id)).map((course) => ({ value: course.id, label: course.name }))}
                          />
                        </form>
                      ) : null}
                    </div>
                    <p className="text-sm tabular-nums text-[#4A4A48] md:text-right">{member.assignedStudentCount}</p>
                    <div>
                      {member.isYou ? (
                        <span className="text-sm text-[#4A4A48]">Administrator</span>
                      ) : (
                        <form action={setRoleAction}>
                          <input type="hidden" name="user_id" value={member.userId} />
                          <FormSelect
                            name="role"
                            submitOnChange
                            ariaLabel={`Role for ${member.name || member.email}`}
                            defaultValue={member.role}
                            options={[{ value: "INSTITUTION_ADMIN", label: "Administrator" }, { value: "EDUCATOR", label: "Educator" }]}
                          />
                        </form>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <p className="-mt-4 text-xs leading-5 text-[#8a8881]">Administrators manage the whole institution: classes, curriculum, people, reports and settings. Educators see only the classes they teach. An administrator can also teach a class from its Assignments tab.</p>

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
