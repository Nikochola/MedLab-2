// Join codes: a short code per class, so a student the invite sheet missed can still join.
// Codes avoid look-alike characters (0/O, 1/I/L) and are matched case-insensitively.

import crypto from "crypto"

import { supabaseAdmin } from "@/server/supabaseAdmin"

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

export class JoinCodeSetupError extends Error {}

function isMissingColumn(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === "42703" || error.code === "PGRST204") && /join_code/.test(error.message || ""))
}

function newCode() {
  const bytes = crypto.randomBytes(8)
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")
  return `${chars.slice(0, 4)}-${chars.slice(4)}`
}

export function normaliseJoinCode(raw: string) {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "")
  return clean.length === 8 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean
}

export async function getCourseJoinCode(courseId: string): Promise<{ code: string | null; enabled: boolean; available: boolean }> {
  const { data, error } = await supabaseAdmin.from("courses").select("join_code, join_code_enabled").eq("id", courseId).maybeSingle()
  if (isMissingColumn(error)) return { code: null, enabled: false, available: false }
  if (error) throw new Error(`Could not read the join code: ${error.message}`)
  return { code: data?.join_code || null, enabled: Boolean(data?.join_code_enabled), available: true }
}

/** Turn the code on (creating one if needed), turn it off, or replace it with a new one. */
export async function updateCourseJoinCode(courseId: string, action: "enable" | "disable" | "regenerate") {
  const current = await getCourseJoinCode(courseId)
  if (!current.available) throw new JoinCodeSetupError("Join codes need the latest database update.")
  if (action === "disable") {
    const { error } = await supabaseAdmin.from("courses").update({ join_code_enabled: false }).eq("id", courseId)
    if (error) throw new Error(`Could not turn off the join code: ${error.message}`)
    return
  }
  const needsCode = action === "regenerate" || !current.code
  for (let attempt = 0; attempt < 5; attempt++) {
    const update = needsCode ? { join_code: newCode(), join_code_enabled: true } : { join_code_enabled: true }
    const { error } = await supabaseAdmin.from("courses").update(update).eq("id", courseId)
    if (!error) return
    if (error.code !== "23505") throw new Error(`Could not set the join code: ${error.message}`)
  }
  throw new Error("Could not create a unique join code. Try again.")
}

/** Whether a code belongs to an open, active class. Used to allow sign-up while self sign-up is paused. */
export async function isOpenJoinCode(raw: string) {
  const code = normaliseJoinCode(raw)
  if (code.length !== 9) return false
  const { data, error } = await supabaseAdmin.from("courses").select("id, is_archived, join_code_enabled").ilike("join_code", code).maybeSingle()
  if (error || !data) return false
  return Boolean(data.join_code_enabled && !data.is_archived)
}

export type JoinResult = { courseName: string; institutionName: string; alreadyMember: boolean }

/** Add the signed-in person to the class as a student. Never lowers an existing role. */
export async function joinCourseWithCode(input: { code: string; userId: string; email: string; name?: string | null }): Promise<JoinResult> {
  const code = normaliseJoinCode(input.code)
  if (code.length !== 9) throw new Error("Join codes have 8 letters and numbers, like K7QM-4XPA.")

  const { data: course, error } = await supabaseAdmin
    .from("courses")
    .select("id, name, institution_id, is_archived, join_code_enabled, institutions(name)")
    .ilike("join_code", code)
    .maybeSingle()
  if (isMissingColumn(error)) throw new JoinCodeSetupError("Join codes aren't available yet.")
  if (error) throw new Error(`Could not check the code: ${error.message}`)
  if (!course || !course.join_code_enabled || course.is_archived) {
    throw new Error("That code doesn't match an open class. Check it with your educator.")
  }
  const institution = (Array.isArray(course.institutions) ? course.institutions[0] : course.institutions) as { name?: string } | null

  const { data: existing } = await supabaseAdmin
    .from("institution_memberships")
    .select("role, status")
    .eq("institution_id", course.institution_id)
    .eq("user_id", input.userId)
    .maybeSingle()

  await supabaseAdmin.from("profiles").upsert(
    { id: input.userId, email: input.email.trim().toLowerCase(), ...(input.name ? { full_name: input.name } : {}) },
    { onConflict: "id" }
  )

  if (!existing) {
    const { error: membershipError } = await supabaseAdmin
      .from("institution_memberships")
      .insert({ institution_id: course.institution_id, user_id: input.userId, role: "STUDENT", status: "ACTIVE" })
    if (membershipError) throw new Error(`Could not add you to the institution: ${membershipError.message}`)
  } else if (existing.status !== "ACTIVE") {
    throw new Error("Your access to this institution is paused. Ask your educator.")
  }

  const { data: existingCourse } = await supabaseAdmin
    .from("course_memberships")
    .select("role, status")
    .eq("course_id", course.id)
    .eq("user_id", input.userId)
    .maybeSingle()
  if (existingCourse?.status === "DROPPED") {
    throw new Error("You were removed from this class, so the code can't add you back. Ask your educator.")
  }
  if (!existingCourse) {
    const { error: courseError } = await supabaseAdmin
      .from("course_memberships")
      .insert({ course_id: course.id, user_id: input.userId, role: "STUDENT", status: "ACTIVE" })
    if (courseError) throw new Error(`Could not add you to the class: ${courseError.message}`)
  }

  return {
    courseName: String(course.name),
    institutionName: String(institution?.name || ""),
    alreadyMember: Boolean(existingCourse && existingCourse.status === "ACTIVE"),
  }
}
