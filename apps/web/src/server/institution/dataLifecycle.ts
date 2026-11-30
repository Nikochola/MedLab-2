// Export and delete everything an institution has in MedLab.
// Used by the MedLab team (platform admin) when a school leaves or asks for its data,
// and by institution admins for "Export all data".

import { supabaseAdmin } from "@/server/supabaseAdmin"

type Row = Record<string, unknown>

// Tables keyed directly by institution_id, in the order they are removed (children first).
const INSTITUTION_TABLES = [
  "case_attempts",
  "educator_student_assignments",
  "invites",
  "institution_integration_syncs",
  "institution_integrations",
  "institution_api_keys",
  "institution_cases",
  "institution_branding",
  "institution_success_profiles",
  "institution_audit_events",
] as const

// A missing table (older database) should not stop an export or deletion.
function isMissingTable(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === "42P01" || error.code === "PGRST205" || /does not exist|could not find the table/i.test(error.message || "")))
}

async function selectAll(table: string, column: string, values: string[]): Promise<Row[]> {
  if (!values.length) return []
  const rows: Row[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin.from(table).select("*").in(column, values).range(from, from + PAGE - 1)
    if (isMissingTable(error)) return rows
    if (error) throw new Error(`Could not read ${table}: ${error.message}`)
    rows.push(...((data || []) as Row[]))
    if (!data || data.length < PAGE) return rows
  }
}

async function removeWhere(table: string, column: string, values: string[]): Promise<number> {
  if (!values.length) return 0
  let removed = 0
  // Chunk long id lists so the request URL stays within limits.
  for (let i = 0; i < values.length; i += 200) {
    const { count, error } = await supabaseAdmin.from(table).delete({ count: "exact" }).in(column, values.slice(i, i + 200))
    if (isMissingTable(error)) return removed
    if (error) throw new Error(`Could not delete from ${table}: ${error.message}`)
    removed += count || 0
  }
  return removed
}

async function loadScope(institutionId: string) {
  const { data: institution, error } = await supabaseAdmin.from("institutions").select("*").eq("id", institutionId).maybeSingle()
  if (error) throw new Error(`Could not read the institution: ${error.message}`)
  if (!institution) throw new Error("Institution not found")
  const courses = await selectAll("courses", "institution_id", [institutionId])
  const memberships = await selectAll("institution_memberships", "institution_id", [institutionId])
  const assignments = await selectAll("case_assignments", "institution_id", [institutionId])
  return {
    institution: institution as Row,
    courses,
    memberships,
    assignments,
    courseIds: courses.map((c) => String(c.id)),
    assignmentIds: assignments.map((a) => String(a.id)),
    memberIds: Array.from(new Set(memberships.map((m) => String(m.user_id)).filter(Boolean))),
  }
}

/** Everything the institution has, as one JSON document. */
export async function exportInstitutionData(institutionId: string) {
  const scope = await loadScope(institutionId)
  const tables: Record<string, Row[]> = {
    institutions: [scope.institution],
    courses: scope.courses,
    institution_memberships: scope.memberships,
    case_assignments: scope.assignments,
    course_memberships: await selectAll("course_memberships", "course_id", scope.courseIds),
    case_assignment_students: await selectAll("case_assignment_students", "assignment_id", scope.assignmentIds),
  }
  for (const table of INSTITUTION_TABLES) {
    if (table === "institution_api_keys") {
      // Never export key hashes; list the keys without their secret material.
      const keys = await selectAll(table, "institution_id", [institutionId])
      tables[table] = keys.map(({ key_hash, hashed_key, secret, ...rest }) => rest)
      continue
    }
    if (table === "institution_integrations") {
      // LMS access tokens stay with us, even encrypted.
      const integrations = await selectAll(table, "institution_id", [institutionId])
      tables[table] = integrations.map(({ encrypted_access_token, ...rest }) => rest)
      continue
    }
    tables[table] = await selectAll(table, "institution_id", [institutionId])
  }
  // Attempts recorded against the school's courses but missing institution_id.
  const known = new Set(tables.case_attempts.map((r) => String(r.id)))
  for (const row of await selectAll("case_attempts", "course_id", scope.courseIds)) {
    if (!known.has(String(row.id))) tables.case_attempts.push(row)
  }
  const profiles = await selectAll("profiles", "id", scope.memberIds)
  tables.people = profiles.map((p) => ({ id: p.id, email: p.email, full_name: p.full_name }))

  return {
    exported_at: new Date().toISOString(),
    institution: { id: scope.institution.id, name: scope.institution.name },
    counts: Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])),
    tables,
  }
}

export type DeletionReceipt = {
  institution: { id: string; name: string }
  deleted_at: string
  deleted_by: string
  removed: Record<string, number>
  accounts_deleted: number
  accounts_kept: number
}

/**
 * Permanently deletes an institution and its coursework. People's accounts are deleted too,
 * unless they belong to another institution or have their own paid subscription.
 * The caller must already have checked that the requester is on the MedLab team.
 */
export async function deleteInstitutionData(
  institutionId: string,
  options: { deletedBy: string; deleteAccounts: boolean }
): Promise<DeletionReceipt> {
  const scope = await loadScope(institutionId)
  const removed: Record<string, number> = {}

  // Work out which accounts can go before memberships disappear.
  let accountsToDelete: string[] = []
  if (options.deleteAccounts && scope.memberIds.length) {
    const otherMemberships = await selectAll("institution_memberships", "user_id", scope.memberIds)
    const elsewhere = new Set(otherMemberships.filter((m) => String(m.institution_id) !== institutionId).map((m) => String(m.user_id)))
    const subs = await selectAll("subscriptions", "user_id", scope.memberIds)
    const paying = new Set(subs.filter((s) => ["active", "trialing", "past_due"].includes(String(s.status || "").toLowerCase())).map((s) => String(s.user_id)))
    accountsToDelete = scope.memberIds.filter((id) => !elsewhere.has(id) && !paying.has(id))
  }

  removed.case_assignment_students = await removeWhere("case_assignment_students", "assignment_id", scope.assignmentIds)
  removed.case_attempts = await removeWhere("case_attempts", "course_id", scope.courseIds)
  for (const table of INSTITUTION_TABLES) {
    removed[table] = (removed[table] || 0) + (await removeWhere(table, "institution_id", [institutionId]))
  }
  removed.case_assignments = await removeWhere("case_assignments", "institution_id", [institutionId])
  removed.course_memberships = await removeWhere("course_memberships", "course_id", scope.courseIds)
  removed.courses = await removeWhere("courses", "institution_id", [institutionId])
  removed.institution_memberships = await removeWhere("institution_memberships", "institution_id", [institutionId])
  removed.institutions = await removeWhere("institutions", "id", [institutionId])

  let accountsDeleted = 0
  for (const userId of accountsToDelete) {
    // Personal practice history goes with the account.
    await removeWhere("case_attempts", "user_id", [userId])
    await removeWhere("profiles", "id", [userId])
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (!error || /not found/i.test(error.message)) accountsDeleted += 1
    else console.error(`[institution-deletion] could not delete account ${userId}: ${error.message}`)
  }

  const receipt: DeletionReceipt = {
    institution: { id: String(scope.institution.id), name: String(scope.institution.name || "") },
    deleted_at: new Date().toISOString(),
    deleted_by: options.deletedBy,
    removed,
    accounts_deleted: accountsDeleted,
    accounts_kept: scope.memberIds.length - accountsDeleted,
  }
  // The institution's own audit log is gone with it, so the receipt is written to the server log.
  console.info("[institution-deletion]", JSON.stringify(receipt))
  return receipt
}
