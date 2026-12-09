import crypto from "crypto"

import { parse } from "csv-parse/sync"

import { sendInviteEmail } from "@/server/institution/email"
import { institutionPortalOrigin } from "@/lib/institutionDomains"
import { supabaseAdmin } from "@/server/supabaseAdmin"

import type { InviteInputRow, InviteSummary, MemberRow } from "@/server/institution/types"

type CourseMembershipRecord = {
  id: string
  user_id: string
  role: "EDUCATOR" | "STUDENT"
  status: "ACTIVE" | "INVITED" | "DROPPED"
  created_at: string
}

type UserRecord = {
  id: string
  email: string
  full_name: string | null
}

export const INVITE_TTL_MS = 14 * 24 * 60 * 60 * 1000
// Keep under Resend's default 2 requests/second limit during bulk imports.
const INVITE_SEND_INTERVAL_MS = 550

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

function isValidEmail(value: string) {
  return EMAIL_REGEX.test(value)
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex")
}

function buildToken() {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomBytes(16).toString("hex")
}

// Header names people actually type in Excel or Google Sheets, mapped to the importer's columns.
const HEADER_ALIASES: Record<string, string> = {
  email: "student_email",
  email_address: "student_email",
  student_email_address: "student_email",
  e_mail: "student_email",
  name: "student_name",
  full_name: "student_name",
  student: "student_name",
  student_full_name: "student_name",
  educator: "educator_name",
  tutor_name: "educator_name",
  tutor_email: "educator_email",
}

function normaliseHeader(header: string) {
  const key = header.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")
  return HEADER_ALIASES[key] || key
}

/**
 * Parse an uploaded sheet. Handles Excel's byte-order mark, and comma, semicolon or tab separators
 * (European Excel saves CSV with semicolons). Header names are matched loosely ("Student email" works).
 */
export function parseCsvRows(rawCsv: string) {
  const text = rawCsv.replace(/^\uFEFF/, "")
  const firstLine = text.split(/\r?\n/, 1)[0] || ""
  const delimiter = [",", ";", "\t"].reduce((best, d) => (firstLine.split(d).length > firstLine.split(best).length ? d : best), ",")
  return parse(text, {
    columns: (headers: string[]) => headers.map(normaliseHeader),
    delimiter,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true
  }) as Record<string, string>[]
}

export async function listMembers(input: {
  courseId: string
  role: "EDUCATOR" | "STUDENT"
}) {
  const { data: memberships, error: membershipError } = await supabaseAdmin
    .from("course_memberships")
    .select("id,user_id,role,status,created_at")
    .eq("course_id", input.courseId)
    .eq("role", input.role)
    .eq("status", "ACTIVE")
    .order("created_at", { ascending: true })

  if (membershipError) {
    throw new Error(`Failed to list members: ${membershipError.message}`)
  }

  if (!memberships?.length) {
    return [] as MemberRow[]
  }
  const typedMemberships = memberships as CourseMembershipRecord[]

  const userIds = typedMemberships.map((membership) => membership.user_id)
  const { data: users, error: usersError } = await supabaseAdmin
    .from("profiles")
    .select("id,email,full_name")
    .in("id", userIds)

  if (usersError) {
    throw new Error(`Failed to load users for member list: ${usersError.message}`)
  }

  const typedUsers = (users || []) as UserRecord[]
  const usersById = new Map(typedUsers.map((user) => [user.id, user]))

  return typedMemberships.map((membership) => {
    const user = usersById.get(membership.user_id)

    return {
      membership_id: membership.id,
      user_id: membership.user_id,
      email: user?.email || "",
      name: user?.full_name || null,
      avatar_url: null,
      role: membership.role,
      status: membership.status,
      created_at: membership.created_at
    }
  }) as MemberRow[]
}

async function hasPendingInvite(input: {
  institutionId: string
  courseId: string | null
  email: string
  role: "INSTITUTION_ADMIN" | "EDUCATOR" | "STUDENT"
}) {
  let query = supabaseAdmin
    .from("invites")
    .select("id,last_error")
    .eq("institution_id", input.institutionId)
    .eq("email", input.email)
    .eq("role", input.role)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .limit(1)

  if (input.courseId) {
    query = query.eq("course_id", input.courseId)
  } else {
    query = query.is("course_id", null)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to inspect pending invite: ${error.message}`)
  }

  const pending = data?.[0] as { id: string; last_error: string | null } | undefined
  if (!pending) return false

  // An invite whose email never went out shouldn't block a fresh attempt.
  if (pending.last_error) {
    const { error: expireError } = await supabaseAdmin
      .from("invites")
      .update({ expires_at: new Date().toISOString() })
      .eq("id", pending.id)

    if (expireError) {
      throw new Error(`Failed to replace undelivered invite: ${expireError.message}`)
    }

    return false
  }

  return true
}

async function userAlreadyActiveInCourse(courseId: string, userId: string, role: "EDUCATOR" | "STUDENT") {
  const { data, error } = await supabaseAdmin
    .from("course_memberships")
    .select("id")
    .eq("course_id", courseId)
    .eq("user_id", userId)
    .eq("status", "ACTIVE")
    .eq("role", role)
    .limit(1)

  if (error) {
    throw new Error(`Failed to inspect existing course membership: ${error.message}`)
  }

  return Boolean(data?.length)
}

async function userAlreadyActiveInInstitution(input: {
  institutionId: string
  userId: string
  role: "INSTITUTION_ADMIN" | "EDUCATOR" | "STUDENT"
}) {
  const { data, error } = await supabaseAdmin
    .from("institution_memberships")
    .select("id")
    .eq("institution_id", input.institutionId)
    .eq("user_id", input.userId)
    .eq("status", "ACTIVE")
    .eq("role", input.role)
    .limit(1)

  if (error) {
    throw new Error(`Failed to inspect existing institution membership: ${error.message}`)
  }

  return Boolean(data?.length)
}

export async function inviteMembers(input: {
  institutionId: string
  courseId: string | null
  invitedByUserId: string
  role: "INSTITUTION_ADMIN" | "EDUCATOR" | "STUDENT"
  rows: InviteInputRow[]
}) {
  const summary: InviteSummary = {
    role: input.role,
    total_rows: input.rows.length,
    invited_count: 0,
    skipped_count: 0,
    error_count: 0,
    results: []
  }

  if (!input.rows.length) {
    return summary
  }

  const { data: institution, error: institutionError } = await supabaseAdmin
    .from("institutions")
    .select("name,slug,billing_plan,subdomain_enabled")
    .eq("id", input.institutionId)
    .maybeSingle()

  if (institutionError || !institution) {
    throw new Error(`Failed to load institution for invites: ${institutionError?.message || "Not found"}`)
  }
  const typedInstitution = institution as { name: string; slug: string | null; billing_plan: string | null; subdomain_enabled: boolean | null }
  const portalOrigin = institutionPortalOrigin(typedInstitution)

  let courseName: string | null = null
  if (input.courseId) {
    const { data: course, error: courseError } = await supabaseAdmin
      .from("courses")
      .select("name")
      .eq("id", input.courseId)
      .eq("institution_id", input.institutionId)
      .maybeSingle()

    if (courseError || !course) {
      throw new Error(`Failed to load course for invites: ${courseError?.message || "Not found"}`)
    }

    courseName = course.name
  }

  const seenEmails = new Set<string>()
  let lastSendAt = 0

  for (const row of input.rows) {
    const rawEmail = row.email || ""
    const email = normalizeEmail(rawEmail)

    if (!email || !isValidEmail(email)) {
      summary.error_count += 1
      summary.results.push({
        email: rawEmail || "(empty)",
        status: "ERROR",
        reason: "Invalid email"
      })
      continue
    }

    if (seenEmails.has(email)) {
      summary.skipped_count += 1
      summary.results.push({
        email,
        status: "SKIPPED",
        reason: "Duplicate email in upload"
      })
      continue
    }

    seenEmails.add(email)

    const { data: existingUser, error: existingUserError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle()

    if (existingUserError) {
      summary.error_count += 1
      summary.results.push({
        email,
        status: "ERROR",
        reason: existingUserError.message
      })
      continue
    }

    if (existingUser?.id) {
      const isAlreadyInstitutionMember = await userAlreadyActiveInInstitution({
        institutionId: input.institutionId,
        userId: existingUser.id,
        role: input.role
      })

      if (isAlreadyInstitutionMember && input.role === "INSTITUTION_ADMIN") {
        summary.skipped_count += 1
        summary.results.push({
          email,
          status: "SKIPPED",
          reason: "User is already an institution admin"
        })
        continue
      }

      if (
        input.courseId &&
        input.role !== "INSTITUTION_ADMIN" &&
        (await userAlreadyActiveInCourse(input.courseId, existingUser.id, input.role))
      ) {
        summary.skipped_count += 1
        summary.results.push({
          email,
          status: "SKIPPED",
          reason: "User is already active in this course"
        })
        continue
      }
    }

    const pendingInvite = await hasPendingInvite({
      institutionId: input.institutionId,
      courseId: input.role === "INSTITUTION_ADMIN" ? null : input.courseId,
      email,
      role: input.role
    })

    if (pendingInvite) {
      summary.skipped_count += 1
      summary.results.push({
        email,
        status: "SKIPPED",
        reason: "Pending invite already exists"
      })
      continue
    }

    const token = buildToken()
    const tokenHash = hashToken(token)

    const { data: inviteRow, error: inviteError } = await supabaseAdmin
      .from("invites")
      .insert({
        institution_id: input.institutionId,
        course_id: input.role === "INSTITUTION_ADMIN" ? null : input.courseId,
        email,
        role: input.role,
        token_hash: tokenHash,
        expires_at: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
        created_by_user_id: input.invitedByUserId,
        metadata: row.metadata || (row.name ? { name: row.name } : null),
        last_error: null
      })
      .select("id")
      .single()

    if (inviteError || !inviteRow) {
      summary.error_count += 1
      summary.results.push({
        email,
        status: "ERROR",
        reason: inviteError?.message || "Failed to create invite"
      })
      continue
    }

    const waitMs = lastSendAt + INVITE_SEND_INTERVAL_MS - Date.now()
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs))
    lastSendAt = Date.now()

    const emailResult = await sendInviteEmail({
      email,
      token,
      role: input.role,
      institutionName: typedInstitution.name,
      courseName,
      portalOrigin
    })

    if (!emailResult.sent) {
      await supabaseAdmin
        .from("invites")
        .update({ last_error: emailResult.error || "Failed to send invite email" })
        .eq("id", inviteRow.id)

      summary.error_count += 1
      summary.results.push({
        email,
        status: "ERROR",
        reason: emailResult.error || "Email delivery failed"
      })
      continue
    }

    summary.invited_count += 1
    summary.results.push({
      email,
      status: "INVITED"
    })
  }

  return summary
}

export async function removeMember(input: {
  courseId: string
  userId: string
  role: "EDUCATOR" | "STUDENT"
}) {
  const { error } = await supabaseAdmin
    .from("course_memberships")
    .update({ status: "DROPPED" })
    .eq("course_id", input.courseId)
    .eq("user_id", input.userId)
    .eq("role", input.role)

  if (error) {
    throw new Error(`Failed to remove member from course: ${error.message}`)
  }

  if (input.role === "STUDENT") {
    await suspendStudentWithoutActiveCourses(input.courseId, input.userId)
  }
}

// A student dropped from their last class loses institution access (and the
// Pro entitlement it grants). Re-inviting them reactivates the membership.
async function suspendStudentWithoutActiveCourses(courseId: string, userId: string) {
  const { data: course, error: courseError } = await supabaseAdmin
    .from("courses")
    .select("institution_id")
    .eq("id", courseId)
    .maybeSingle()

  if (courseError || !course) {
    throw new Error(`Failed to load course for member removal: ${courseError?.message || "Not found"}`)
  }

  const { data: remaining, error: remainingError } = await supabaseAdmin
    .from("course_memberships")
    .select("id,courses!inner(institution_id)")
    .eq("user_id", userId)
    .eq("status", "ACTIVE")
    .eq("courses.institution_id", course.institution_id)
    .limit(1)

  if (remainingError) {
    throw new Error(`Failed to inspect remaining course memberships: ${remainingError.message}`)
  }

  if (remaining?.length) return

  const { error: suspendError } = await supabaseAdmin
    .from("institution_memberships")
    .update({ status: "SUSPENDED" })
    .eq("institution_id", course.institution_id)
    .eq("user_id", userId)
    .eq("role", "STUDENT")

  if (suspendError) {
    throw new Error(`Failed to suspend institution membership: ${suspendError.message}`)
  }
}
