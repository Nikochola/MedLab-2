import { notFound } from "next/navigation"

import { AddStudentsDialog } from "@/components/institution/students/AddStudentsDialog"
import { ClassStudentsTable, type ClassStudentRow } from "@/components/institution/students/ClassStudentsTable"
import { JoinCodeLine } from "@/components/institution/students/JoinCodeLine"
import { buildStudentAppUrl } from "@/lib/runtimeUrls"
import { cancelClassInviteAction, resendClassInviteAction } from "@/server/actions/classStudents"
import { getStarterAnalytics, listPendingInstitutionInvites, listStarterPeople, requireStarterPortalContext } from "@/server/institution"
import { getCourseJoinCode } from "@/server/institution/joinCodes"

// Bulk imports send emails one at a time; allow time for large cohorts.
export const maxDuration = 300

// Everything about a class's students, in one place: add them, follow their progress, manage invitations.
export default async function ClassStudentsPage({ params }: { params: { courseId: string } }) {
  const { context } = await requireStarterPortalContext(`/institution/courses/${params.courseId}/students`)
  const canManage = context.membership.role === "INSTITUTION_ADMIN"
  const [analytics, people, invites, joinCode] = await Promise.all([
    getStarterAnalytics(context, params.courseId),
    listStarterPeople(context),
    canManage ? listPendingInstitutionInvites(context) : Promise.resolve([]),
    getCourseJoinCode(params.courseId),
  ])
  const course = analytics.courses[0]
  if (!course) notFound()

  const stats = new Map(analytics.students.map((student) => [student.studentId, student]))
  const rows: ClassStudentRow[] = people
    .filter((person) => person.role === "STUDENT" && person.courses.some((item) => item.id === course.id))
    .map((person) => {
      const stat = stats.get(person.userId)
      const assignment = person.educatorAssignments.find((item) => item.courseId === course.id)
      return {
        userId: person.userId,
        name: person.name,
        avatarUrl: person.avatarUrl,
        email: person.email,
        averageScore: stat?.averageScore ?? null,
        attempts: stat?.attempts ?? 0,
        completion: stat?.assignmentCompletion ?? null,
        lastActive: stat?.lastActive ?? null,
        educatorUserId: assignment?.educatorUserId || null,
        educatorName: assignment?.educatorName || null,
      }
    })
  const educators = people
    .filter((person) => person.role === "EDUCATOR" && person.courses.some((item) => item.id === course.id))
    .map((person) => ({ userId: person.userId, name: person.name || person.email }))
  const pending = invites.filter((invite) => invite.role === "STUDENT" && invite.courseId === course.id)
  const notStarted = rows.filter((row) => row.attempts === 0).length
  const formatDate = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-[#0E0F12]">
            {rows.length} {rows.length === 1 ? "student" : "students"}
          </h2>
          <p className="mt-0.5 text-sm text-[#77746d]">
            {[pending.length ? `${pending.length} invited` : null, rows.length && notStarted ? `${notStarted} not started yet` : null].filter(Boolean).join(", ") || (rows.length ? "Everyone has started" : "No one has joined yet")}
          </p>
        </div>
        {canManage ? <AddStudentsDialog courseId={course.id} courseName={course.name} /> : null}
      </div>

      {canManage && joinCode.available ? (
        <JoinCodeLine courseId={course.id} code={joinCode.code} enabled={joinCode.enabled} joinUrl={joinCode.code ? buildStudentAppUrl(`/join?code=${joinCode.code}`) : ""} />
      ) : null}

      {rows.length ? (
        <ClassStudentsTable courseId={course.id} rows={rows} educators={educators} canManage={canManage} />
      ) : (
        <section className="rounded-[20px] bg-[#F4F6FA] px-6 py-14 text-center">
          <h3 className="text-base font-semibold text-[#0E0F12]">No students in {course.name} yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6B6A65]">
            {canManage ? "Drop in the student sheet or paste their emails. Each student gets an invitation to join." : "Your administrator adds students to this class."}
          </p>
          {canManage && !pending.length ? <div className="mt-5 flex justify-center"><AddStudentsDialog courseId={course.id} courseName={course.name} label="Add your students" /></div> : null}
        </section>
      )}

      {canManage && pending.length ? (
        <section aria-labelledby="invited-heading">
          <h3 id="invited-heading" className="text-base font-semibold text-[#0E0F12]">Invited</h3>
          <p className="mt-0.5 text-sm text-[#77746d]">They move to the list above once they set up their account.</p>
          <ul className="mt-3 divide-y divide-[#EFEDE7] overflow-hidden rounded-[16px] border-[1.5px] border-[#E8E6DF]">
            {pending.map((invite) => (
              <li key={invite.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#252521]">{invite.email}</p>
                  <p className="mt-0.5 text-xs text-[#8a8881]">
                    {invite.expired ? <span className="font-medium text-[#B45309]">Link expired</span> : `Link valid until ${formatDate(invite.expiresAt)}`}
                    {invite.deliveryError ? <span className="text-[#B42318]">, the email didn&apos;t send</span> : null}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <form action={resendClassInviteAction}><input type="hidden" name="course_id" value={course.id} /><input type="hidden" name="invite_id" value={invite.id} /><button className="h-8 rounded-[8px] px-3 text-xs font-semibold text-[#0066FF] hover:bg-[#EEF3FF]">{invite.expired ? "Send a new link" : "Resend"}</button></form>
                  <form action={cancelClassInviteAction}><input type="hidden" name="course_id" value={course.id} /><input type="hidden" name="invite_id" value={invite.id} /><button className="h-8 rounded-[8px] px-3 text-xs font-semibold text-[#8a8881] hover:bg-[#FDF0F0] hover:text-[#B42318]">Cancel invite</button></form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
