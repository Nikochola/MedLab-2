"use server"

// Everything an admin does with the students of one class: add them (sheet or one by one),
// pick the educator who follows each, remove them, and manage invitations.

import { revalidatePath } from "next/cache"

import {
  getCourseById,
  inviteMembers,
  parseCsvRows,
  removeMember,
  requireStarterPortalContext,
  resendInstitutionInvite,
  revokeInstitutionInvite,
  setStudentEducator,
} from "@/server/institution"

export type AddStudentsResult = {
  ok: boolean
  invited: number
  skipped: number
  problems: Array<{ email: string; reason: string }>
  message?: string
} | null

async function requireClassAdmin(courseId: string) {
  const { context, sessionWithRole } = await requireStarterPortalContext(`/institution/courses/${courseId}/students`)
  if (context.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators can change a class's students.")
  const course = await getCourseById(courseId)
  if (!course || course.institution_id !== context.institution.id) throw new Error("Class not found.")
  return { context, sessionWithRole, course }
}

function refresh(courseId: string) {
  revalidatePath(`/institution/courses/${courseId}`, "layout")
  revalidatePath("/institution/courses")
  revalidatePath("/institution/overview")
}

const pick = (row: Record<string, string>, keys: string[]) => {
  for (const key of keys) if (row[key]?.trim()) return row[key].trim()
  return ""
}

/** Accepts either an uploaded sheet or a pasted list ("Name <email>", or just emails, one per line). */
export async function addStudentsAction(_previous: AddStudentsResult, formData: FormData): Promise<AddStudentsResult> {
  const courseId = String(formData.get("course_id") || "")
  try {
    const { context, sessionWithRole } = await requireClassAdmin(courseId)
    const file = formData.get("sheet")
    const pasted = String(formData.get("emails") || "").trim()
    type Row = { email: string; name: string | null; metadata: Record<string, string | null> }
    let rows: Row[] = []

    if (file instanceof File && file.size > 0) {
      if (file.size > 2 * 1024 * 1024) return { ok: false, invited: 0, skipped: 0, problems: [], message: "That file is over 2 MB. Is it the student sheet?" }
      let parsed: Record<string, string>[]
      try {
        parsed = parseCsvRows(await file.text())
      } catch {
        return { ok: false, invited: 0, skipped: 0, problems: [], message: "That file couldn't be read. Save the sheet as CSV and try again." }
      }
      rows = parsed.map((row) => {
        const name = pick(row, ["student_name"]) || null
        return {
          email: pick(row, ["student_email", "email"]),
          name,
          metadata: { name, student_name: name, educator_name: pick(row, ["educator_name"]) || null, educator_email: pick(row, ["educator_email"]) || null },
        }
      })
    } else if (pasted) {
      rows = pasted
        .split(/[\n;,]+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const match = line.match(/^(.*?)\s*<\s*([^>]+)\s*>$/)
          const email = (match ? match[2] : line).trim()
          const name = match && match[1].trim() ? match[1].trim().replace(/^"|"$/g, "") : null
          return { email, name, metadata: { name, student_name: name } }
        })
    } else {
      return { ok: false, invited: 0, skipped: 0, problems: [], message: "Add the sheet, or type at least one email." }
    }

    if (!rows.length) return { ok: false, invited: 0, skipped: 0, problems: [], message: "No students were found. Check the sheet has an email column." }
    if (rows.length > 1000) return { ok: false, invited: 0, skipped: 0, problems: [], message: "That's more than 1,000 students. Split the sheet and upload it in parts." }

    const summary = await inviteMembers({
      institutionId: context.institution.id,
      courseId,
      invitedByUserId: sessionWithRole.session.user.id,
      role: "STUDENT",
      rows,
    })
    refresh(courseId)
    const problems = summary.results.filter((result) => result.status === "ERROR")
    // A sending problem on our side (unverified domain, missing key) isn't something the admin can fix row by row.
    if (problems.length && problems.every((p) => /domain is not verified|api key|resend is not configured|email delivery/i.test(p.reason || ""))) {
      return {
        ok: false,
        invited: summary.invited_count,
        skipped: summary.skipped_count,
        problems: [],
        message: `MedLab couldn't send the invitation ${problems.length === 1 ? "email" : "emails"} right now. ${problems.length === 1 ? "The student is" : "The students are"} saved under Invited, so you can resend once email is working. Let hello@medlabinteractive.com know.`,
      }
    }
    return {
      ok: summary.invited_count > 0 || summary.error_count === 0,
      invited: summary.invited_count,
      skipped: summary.skipped_count,
      problems: summary.results.filter((result) => result.status === "ERROR").map((result) => ({ email: result.email, reason: result.reason || "Couldn't be invited" })),
    }
  } catch (error) {
    return { ok: false, invited: 0, skipped: 0, problems: [], message: error instanceof Error ? error.message : "Something went wrong. Try again." }
  }
}

export async function setClassStudentEducatorAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const { context } = await requireClassAdmin(courseId)
  await setStudentEducator({
    context,
    courseId,
    studentUserId: String(formData.get("student_user_id") || ""),
    educatorUserId: String(formData.get("educator_user_id") || "") || null,
  })
  refresh(courseId)
}

export async function removeClassStudentAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  await requireClassAdmin(courseId)
  await removeMember({ courseId, userId: String(formData.get("user_id") || ""), role: "STUDENT" })
  refresh(courseId)
}

export async function resendClassInviteAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const { context } = await requireClassAdmin(courseId)
  await resendInstitutionInvite(context, String(formData.get("invite_id") || ""))
  refresh(courseId)
}

export async function cancelClassInviteAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const { context } = await requireClassAdmin(courseId)
  await revokeInstitutionInvite(context, String(formData.get("invite_id") || ""))
  refresh(courseId)
}

export async function updateJoinCodeAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const { context } = await requireStarterPortalContext(`/institution/courses/${courseId}/students`)
  const course = await getCourseById(courseId)
  if (!course || course.institution_id !== context.institution.id) throw new Error("Class not found.")
  const action = String(formData.get("join_action") || "")
  if (action !== "enable" && action !== "disable" && action !== "regenerate") return
  const { updateCourseJoinCode } = await import("@/server/institution/joinCodes")
  await updateCourseJoinCode(courseId, action)
  refresh(courseId)
}
