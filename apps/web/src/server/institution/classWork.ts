// A class's curriculum (set by administrators) and its assignments (set by educators).

import { CATALOG_BY_ID, getSemesterTemplate } from "@medlab/curriculum"

import { supabaseAdmin } from "@/server/supabaseAdmin"
import { listStarterAssignments, listStarterCourses } from "@/server/institution/starter"
import type { InstitutionContext } from "@/server/institution/types"

export type ClassCurriculum = {
  planId: string | null
  unitIds: string[]
  /** Students may practise units outside the curriculum. On unless an administrator turns it off. */
  freePractice?: boolean
}

function unitsOf(raw: ClassCurriculum | null) {
  if (!raw) return []
  const planUnits = raw.planId ? getSemesterTemplate(raw.planId)?.weeks.flatMap((week) => week.unitIds) || [] : []
  return Array.from(new Set([...planUnits, ...(raw.unitIds || [])])).filter((id) => CATALOG_BY_ID.has(id) || id.startsWith("institution:"))
}

function isMissingColumn(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === "42703" || error.code === "PGRST204") && /curriculum/.test(error.message || ""))
}

async function requireCourse(context: InstitutionContext, courseId: string) {
  const { data, error } = await supabaseAdmin.from("courses").select("id,institution_id,name").eq("id", courseId).maybeSingle()
  if (error) throw new Error(`Could not load the class: ${error.message}`)
  if (!data || data.institution_id !== context.institution.id) throw new Error("Class not found.")
  return data
}

/** The units a class's curriculum covers, in plan order. `available` is false before the database update. */
export async function getClassCurriculum(courseId: string): Promise<{ available: boolean; curriculum: ClassCurriculum | null; unitIds: string[] }> {
  const { data, error } = await supabaseAdmin.from("courses").select("curriculum").eq("id", courseId).maybeSingle()
  if (isMissingColumn(error)) return { available: false, curriculum: null, unitIds: [] }
  if (error) throw new Error(`Could not load the curriculum: ${error.message}`)
  const raw = (data?.curriculum || null) as ClassCurriculum | null
  if (!raw) return { available: true, curriculum: null, unitIds: [] }
  return { available: true, curriculum: { planId: raw.planId || null, unitIds: raw.unitIds || [], freePractice: raw.freePractice !== false }, unitIds: unitsOf(raw) }
}

export async function setClassCurriculum(context: InstitutionContext, courseId: string, curriculum: ClassCurriculum | null) {
  if (context.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators set a class's curriculum.")
  await requireCourse(context, courseId)
  const clean = curriculum
    ? {
        planId: curriculum.planId && getSemesterTemplate(curriculum.planId) ? curriculum.planId : null,
        unitIds: Array.from(new Set(curriculum.unitIds.filter((id) => CATALOG_BY_ID.has(id) || id.startsWith("institution:")))),
        freePractice: curriculum.freePractice !== false,
      }
    : null
  // Keep the row when only the free-practice switch is set, so turning it off sticks.
  const value = clean && (clean.planId || clean.unitIds.length || clean.freePractice === false) ? clean : null
  const { error } = await supabaseAdmin.from("courses").update({ curriculum: value }).eq("id", courseId)
  if (isMissingColumn(error)) throw new Error("Class curricula need the latest database update.")
  if (error) throw new Error(`Could not save the curriculum: ${error.message}`)
}

/** Whether the signed-in person teaches this class (and so can assign work to it). */
export async function isClassEducator(context: InstitutionContext, courseId: string) {
  const { data } = await supabaseAdmin
    .from("course_memberships")
    .select("id")
    .eq("course_id", courseId)
    .eq("user_id", context.membership.user_id)
    .eq("role", "EDUCATOR")
    .eq("status", "ACTIVE")
    .limit(1)
  return Boolean(data?.length)
}

/** An administrator who also teaches adds themselves to the class as an educator. */
export async function teachClass(context: InstitutionContext, courseId: string) {
  if (context.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators can do this.")
  await requireCourse(context, courseId)
  const { error } = await supabaseAdmin
    .from("course_memberships")
    .upsert({ course_id: courseId, user_id: context.membership.user_id, role: "EDUCATOR", status: "ACTIVE" }, { onConflict: "course_id,user_id" })
  if (error) throw new Error(`Could not add you to the class: ${error.message}`)
}

export async function updateAssignmentDeadline(context: InstitutionContext, assignmentId: string, dueAt: string | null) {
  const { data: assignment } = await supabaseAdmin.from("case_assignments").select("id,course_id,institution_id").eq("id", assignmentId).maybeSingle()
  if (!assignment || assignment.institution_id !== context.institution.id) throw new Error("Assignment not found.")
  if (!(await isClassEducator(context, String(assignment.course_id)))) throw new Error("Only the class's educators can change its assignments.")
  if (dueAt && Number.isNaN(new Date(dueAt).getTime())) throw new Error("Choose a valid deadline.")
  const { error } = await supabaseAdmin.from("case_assignments").update({ due_at: dueAt || null, updated_at: new Date().toISOString() }).eq("id", assignmentId)
  if (error) throw new Error(`Could not change the deadline: ${error.message}`)
}

export type AssignmentStudentStatus = "done" | "started" | "not-started" | "late"

export type AssignmentDetail = {
  id: string
  courseId: string
  title: string
  instructions: string | null
  caseIds: string[]
  dueAt: string | null
  students: Array<{ userId: string; name: string; email: string; status: AssignmentStudentStatus; completedAt: string | null; score: number | null; attempts: number }>
}

export async function getAssignmentDetail(context: InstitutionContext, assignmentId: string): Promise<AssignmentDetail | null> {
  const { data: assignment } = await supabaseAdmin
    .from("case_assignments")
    .select("id,course_id,institution_id,title,instructions,case_ids,due_at,status")
    .eq("id", assignmentId)
    .maybeSingle()
  if (!assignment || assignment.institution_id !== context.institution.id || assignment.status === "ARCHIVED") return null
  const courses = await listStarterCourses(context)
  if (!courses.some((course) => course.id === assignment.course_id)) return null

  const [{ data: targets }, { data: attempts }] = await Promise.all([
    supabaseAdmin.from("case_assignment_students").select("student_user_id,status,completed_at").eq("assignment_id", assignmentId),
    supabaseAdmin.from("case_attempts").select("user_id,score").eq("assignment_id", assignmentId),
  ])
  const ids = (targets || []).map((target) => String(target.student_user_id))
  const { data: profiles } = ids.length ? await supabaseAdmin.from("profiles").select("id,full_name,email").in("id", ids) : { data: [] }
  const people = new Map((profiles || []).map((profile) => [String(profile.id), profile]))
  const due = assignment.due_at ? new Date(String(assignment.due_at)).getTime() : null
  const now = Date.now()

  const students = (targets || []).map((target) => {
    const userId = String(target.student_user_id)
    const mine = (attempts || []).filter((attempt) => String(attempt.user_id) === userId)
    const scores = mine.map((attempt) => attempt.score).filter((score): score is number => typeof score === "number")
    const completedAt = target.completed_at ? String(target.completed_at) : null
    let status: AssignmentStudentStatus = target.status === "COMPLETED" ? "done" : mine.length || target.status === "IN_PROGRESS" ? "started" : "not-started"
    if (status !== "done" && due && due < now) status = "late"
    const profile = people.get(userId)
    return {
      userId,
      name: String(profile?.full_name || profile?.email || "Student"),
      email: String(profile?.email || ""),
      status,
      completedAt,
      score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      attempts: mine.length,
    }
  })
  const order: Record<AssignmentStudentStatus, number> = { late: 0, "not-started": 1, started: 2, done: 3 }
  students.sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name))

  return {
    id: String(assignment.id),
    courseId: String(assignment.course_id),
    title: String(assignment.title),
    instructions: assignment.instructions ? String(assignment.instructions) : null,
    caseIds: Array.isArray(assignment.case_ids) ? assignment.case_ids.map(String) : [],
    dueAt: assignment.due_at ? String(assignment.due_at) : null,
    students,
  }
}

/** Assignments due in the next seven days (and any overdue in the last three), across every class you can see. */
export async function listDueSoon(context: InstitutionContext) {
  const assignments = await listStarterAssignments(context)
  const now = Date.now()
  return assignments
    .filter((assignment) => {
      if (!assignment.dueAt) return false
      const due = new Date(assignment.dueAt).getTime()
      return due >= now - 3 * 86_400_000 && due <= now + 7 * 86_400_000
    })
    .sort((a, b) => new Date(a.dueAt as string).getTime() - new Date(b.dueAt as string).getTime())
}

/** Every class's curriculum in one query, for the case library. Empty before the database update. */
export async function getInstitutionCurricula(context: InstitutionContext): Promise<{ available: boolean; byCourse: Record<string, { planId: string | null; unitIds: string[]; allUnitIds: string[]; freePractice: boolean }> }> {
  const { data, error } = await supabaseAdmin.from("courses").select("id,curriculum").eq("institution_id", context.institution.id).eq("is_archived", false)
  if (isMissingColumn(error)) return { available: false, byCourse: {} }
  if (error) throw new Error(`Could not load curricula: ${error.message}`)
  const byCourse: Record<string, { planId: string | null; unitIds: string[]; allUnitIds: string[]; freePractice: boolean }> = {}
  for (const row of data || []) {
    const raw = (row.curriculum || null) as ClassCurriculum | null
    byCourse[String(row.id)] = { planId: raw?.planId || null, unitIds: raw?.unitIds || [], allUnitIds: unitsOf(raw), freePractice: raw?.freePractice !== false }
  }
  return { available: true, byCourse }
}

/** Change one class's curriculum from the case library. */
export async function editClassCurriculum(
  context: InstitutionContext,
  courseId: string,
  change: { op: "add" | "remove"; unitIds: string[] } | { op: "plan"; planId: string | null } | { op: "freePractice"; value: boolean }
) {
  const current = (await getClassCurriculum(courseId)).curriculum || { planId: null, unitIds: [], freePractice: true }
  const next: ClassCurriculum = { planId: current.planId, unitIds: [...current.unitIds], freePractice: current.freePractice !== false }
  if (change.op === "add") next.unitIds = Array.from(new Set([...next.unitIds, ...change.unitIds]))
  if (change.op === "remove") {
    const removing = new Set(change.unitIds)
    next.unitIds = next.unitIds.filter((id) => !removing.has(id))
    // Removing a unit that only came from the plan means the plan no longer fits: keep its other units, drop the plan.
    const planUnits = next.planId ? getSemesterTemplate(next.planId)?.weeks.flatMap((week) => week.unitIds) || [] : []
    if (planUnits.some((id) => removing.has(id))) {
      next.unitIds = Array.from(new Set([...next.unitIds, ...planUnits.filter((id) => !removing.has(id))]))
      next.planId = null
    }
  }
  if (change.op === "plan") next.planId = change.planId
  if (change.op === "freePractice") next.freePractice = change.value
  await setClassCurriculum(context, courseId, next)
}

/**
 * What a student may practise. Students in no class, or in any class with free practice on, practise everything.
 * Otherwise: their classes' curricula plus anything assigned to them.
 */
export async function getStudentPracticeScope(userId: string): Promise<{ restricted: boolean; unitIds: Set<string> }> {
  const { data: memberships } = await supabaseAdmin.from("course_memberships").select("course_id").eq("user_id", userId).eq("role", "STUDENT").eq("status", "ACTIVE")
  const courseIds = (memberships || []).map((row) => String(row.course_id))
  if (!courseIds.length) return { restricted: false, unitIds: new Set() }
  const { data: courses, error } = await supabaseAdmin.from("courses").select("id,curriculum").in("id", courseIds)
  if (error) return { restricted: false, unitIds: new Set() }
  const curricula = (courses || []).map((row) => (row.curriculum || null) as ClassCurriculum | null)
  if (curricula.some((raw) => !raw || raw.freePractice !== false)) return { restricted: false, unitIds: new Set() }
  const allowed = new Set(curricula.flatMap((raw) => unitsOf(raw)))
  const { data: targets } = await supabaseAdmin.from("case_assignment_students").select("case_assignments(case_ids,status)").eq("student_user_id", userId)
  for (const target of targets || []) {
    const assignment = (Array.isArray(target.case_assignments) ? target.case_assignments[0] : target.case_assignments) as { case_ids?: string[]; status?: string } | null
    if (assignment && assignment.status !== "ARCHIVED") for (const id of assignment.case_ids || []) allowed.add(String(id))
  }
  return { restricted: true, unitIds: allowed }
}

/**
 * Delete a class for good: its assignments, memberships, invitations and every attempt recorded in it.
 * Students and educators keep their accounts. The institution's default class can't be deleted.
 */
export async function deleteClass(context: InstitutionContext, courseId: string) {
  if (context.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators can delete a class.")
  const course = await requireCourse(context, courseId)
  const { data: row } = await supabaseAdmin.from("courses").select("code").eq("id", courseId).maybeSingle()
  if (row?.code === "DEFAULT") throw new Error("The General class can't be deleted.")
  // Attempts are the one table that doesn't cascade from a class.
  const { error: attemptsError } = await supabaseAdmin.from("case_attempts").delete().eq("course_id", courseId)
  if (attemptsError) throw new Error(`Could not remove the class's attempts: ${attemptsError.message}`)
  const { error } = await supabaseAdmin.from("courses").delete().eq("id", courseId)
  if (error) throw new Error(`Could not delete the class: ${error.message}`)
  return { name: String(course.name) }
}

/**
 * Put a member of staff in a class as one of its educators, or take them out. Administrators only.
 * Taking an educator out also clears the students they followed in that class.
 */
export async function setClassEducator(context: InstitutionContext, input: { userId: string; courseId: string; teaches: boolean }) {
  if (context.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators can change who teaches a class.")
  await requireCourse(context, input.courseId)
  const { data: member } = await supabaseAdmin
    .from("institution_memberships")
    .select("role")
    .eq("institution_id", context.institution.id)
    .eq("user_id", input.userId)
    .eq("status", "ACTIVE")
    .maybeSingle()
  if (!member || (member.role !== "EDUCATOR" && member.role !== "INSTITUTION_ADMIN")) throw new Error("That person isn't on your team.")

  if (input.teaches) {
    const { error } = await supabaseAdmin
      .from("course_memberships")
      .upsert({ course_id: input.courseId, user_id: input.userId, role: "EDUCATOR", status: "ACTIVE" }, { onConflict: "course_id,user_id" })
    if (error) throw new Error(`Could not add them to the class: ${error.message}`)
    return
  }
  await supabaseAdmin.from("educator_student_assignments").delete().eq("course_id", input.courseId).eq("educator_user_id", input.userId)
  const { error } = await supabaseAdmin.from("course_memberships").delete().eq("course_id", input.courseId).eq("user_id", input.userId).eq("role", "EDUCATOR")
  if (error) throw new Error(`Could not remove them from the class: ${error.message}`)
}
