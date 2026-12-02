import crypto from "crypto"

import { CATALOG_BY_ID, SEMESTER_TEMPLATES } from "@/lib/tracks/trackData"
import { createCourse } from "@/server/institution/courses"
import { createInstitutionForUser } from "@/server/institution/onboarding"
import { supabaseAdmin } from "@/server/supabaseAdmin"

// A self-contained demo institution for sales demos and screenshots.
// Everything lives under one institution ("MedLab Demo University") and demo accounts on a
// reserved `.invalid` email domain, so it never mixes with real customers and never emails anyone.

export const DEMO_INSTITUTION_SLUG = "medlab-demo-university"
const DEMO_INSTITUTION_NAME = "MedLab Demo University"
const DEMO_EMAIL_DOMAIN = "demo.medlab.invalid"
export const DEMO_ADMIN_EMAIL = `admin@${DEMO_EMAIL_DOMAIN}`

/** Demo access is on only when DEMO_ACCESS_KEY is set (at least 16 characters). */
export function demoAccessKey() {
  const key = process.env.DEMO_ACCESS_KEY?.trim() || ""
  return key.length >= 16 ? key : null
}

export function isValidDemoKey(candidate: string | null | undefined) {
  const key = demoAccessKey()
  if (!key || !candidate) return false
  const a = Buffer.from(candidate)
  const b = Buffer.from(key)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

/** Demo account passwords are derived from the access key, so no extra secret is needed. */
export function demoPassword(email: string) {
  const key = demoAccessKey()
  if (!key) throw new Error("Demo access is not configured")
  return `Demo-${crypto.createHmac("sha256", key).update(email).digest("base64url").slice(0, 24)}`
}

// ─── Demo people ──────────────────────────────────────────────────────────────

const EDUCATORS = [
  { email: `r.amari@${DEMO_EMAIL_DOMAIN}`, name: "Dr. Rana Amari" },
  { email: `j.whitfield@${DEMO_EMAIL_DOMAIN}`, name: "Dr. James Whitfield" },
]

const STUDENT_NAMES = [
  "Amira Haddad", "Daniel Okafor", "Lena Fischer", "Marco Rossi", "Priya Nair", "Tomás Ortega",
  "Hannah Kim", "Yusuf Demir", "Chloé Martin", "Ethan Brooks", "Sofia Lindqvist", "Kwame Mensah",
  "Nina Petrova", "Lucas Moreau", "Aisha Rahman", "Oliver Grant", "Mei Chen", "Samuel Adeyemi",
  "Isabella Costa", "Noah Fischer", "Leila Karimi", "Jonas Weber", "Grace O'Neill", "Arjun Mehta",
]

/** The accounts /api/demo/enter can sign in as, besides the administrator. */
export function demoAccountEmail(as: "educator" | "student") {
  return as === "educator" ? EDUCATORS[0].email : studentEmail("Chloé Martin")
}

function studentEmail(name: string) {
  const [first, ...rest] = name.normalize("NFD").replace(/[̀-ͯ']/g, "").toLowerCase().split(" ")
  return `${first[0]}.${rest.join("-")}@${DEMO_EMAIL_DOMAIN}`
}

// Deterministic randomness so a re-seed produces the same-looking demo.
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ─── Users ────────────────────────────────────────────────────────────────────

async function findUserIdByEmail(email: string) {
  const { data } = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle()
  if (data?.id) return String(data.id)
  for (let page = 1; page < 50; page++) {
    const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 })
    if (error || !list?.users?.length) return null
    const match = list.users.find((user) => user.email?.toLowerCase() === email)
    if (match) return match.id
    if (list.users.length < 200) return null
  }
  return null
}

async function upsertDemoUser(email: string, name: string, primaryRole: "institution" | "student") {
  const password = demoPassword(email)
  const metadata = { full_name: name, primary_role: primaryRole, demo: true }
  let userId = await findUserIdByEmail(email)
  if (userId) {
    await supabaseAdmin.auth.admin.updateUserById(userId, { password, email_confirm: true, user_metadata: metadata })
  } else {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: metadata })
    if (error || !data.user) throw new Error(`Demo user ${email} could not be created: ${error?.message}`)
    userId = data.user.id
  }
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .upsert({ id: userId, email, full_name: name, primary_role: primaryRole }, { onConflict: "id" })
  if (profileError) throw new Error(`Demo profile ${email} could not be saved: ${profileError.message}`)
  return userId
}

// ─── Seed ─────────────────────────────────────────────────────────────────────

type DemoClass = { name: string; code: string; term: string; templateId: string; educator: number; students: string[] }

const CLASSES: DemoClass[] = [
  { name: "Cardiology Block · Year 2", code: "CARD-Y2", term: "Spring 2027", templateId: "ecg-fundamentals-6wk", educator: 0, students: STUDENT_NAMES.slice(0, 14) },
  { name: "Acute Medicine · Year 4", code: "ACUTE-Y4", term: "Spring 2027", templateId: "ecg-acute-4wk", educator: 1, students: STUDENT_NAMES.slice(14) },
]

function isoDaysAgo(days: number, hour = 10) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - days)
  date.setUTCHours(hour, Math.floor(days * 7) % 60, 0, 0)
  return date.toISOString()
}

/**
 * Creates (or refreshes) the demo institution. Safe to run repeatedly.
 * With `reset`, demo classes, assignments and attempts are rebuilt from scratch.
 */
export async function ensureDemoWorkspace(options: { reset?: boolean } = {}) {
  const adminId = await upsertDemoUser(DEMO_ADMIN_EMAIL, "Dr. Elena Vasquez", "institution")

  const { data: existing } = await supabaseAdmin.from("institutions").select("id").eq("slug", DEMO_INSTITUTION_SLUG).maybeSingle()
  let institutionId = existing?.id ? String(existing.id) : null

  if (institutionId && !options.reset) {
    const { count } = await supabaseAdmin.from("case_attempts").select("id", { head: true, count: "exact" }).eq("institution_id", institutionId)
    if ((count || 0) > 0) return { institutionId, adminId, seeded: false }
  }

  if (!institutionId) {
    try {
      const institution = await createInstitutionForUser({
        userId: adminId,
        institutionName: DEMO_INSTITUTION_NAME,
        workspaceSlug: DEMO_INSTITUTION_SLUG,
        institutionType: "Medical School",
        estimatedStudents: STUDENT_NAMES.length,
        billingPlan: "GROWTH",
        contentLibrary: "BOTH",
        studentAccessPolicy: "INVITE_ONLY",
      })
      institutionId = String(institution.id)
    } catch (error) {
      // Another request may have created it concurrently; use that one.
      const { data: raced } = await supabaseAdmin.from("institutions").select("id").eq("slug", DEMO_INSTITUTION_SLUG).maybeSingle()
      if (!raced?.id) throw error
      return { institutionId: String(raced.id), adminId, seeded: false }
    }
  } else {
    await supabaseAdmin.from("institution_memberships").upsert(
      { institution_id: institutionId, user_id: adminId, role: "INSTITUTION_ADMIN", status: "ACTIVE" },
      { onConflict: "institution_id,user_id" }
    )
  }

  // Start from a clean slate for the demo classes (cascades to memberships, assignments and attempts).
  await supabaseAdmin.from("case_attempts").delete().eq("institution_id", institutionId)
  const { error: classDeleteError } = await supabaseAdmin.from("courses").delete().eq("institution_id", institutionId).neq("code", "DEFAULT")
  if (classDeleteError) throw new Error(`Old demo classes could not be removed: ${classDeleteError.message}`)
  await supabaseAdmin.from("courses").update({ is_archived: true }).eq("institution_id", institutionId).eq("code", "DEFAULT")

  const educatorIds: string[] = []
  for (const educator of EDUCATORS) {
    const id = await upsertDemoUser(educator.email, educator.name, "institution")
    educatorIds.push(id)
    await supabaseAdmin.from("institution_memberships").upsert(
      { institution_id: institutionId, user_id: id, role: "EDUCATOR", status: "ACTIVE" },
      { onConflict: "institution_id,user_id" }
    )
  }

  const random = rng(20270209)
  let attemptRows: Record<string, unknown>[] = []

  for (const demoClass of CLASSES) {
    const course = await createCourse({ institutionId, name: demoClass.name, code: demoClass.code, term: demoClass.term })
    const courseId = String(course.id)
    const educatorId = educatorIds[demoClass.educator]
    await supabaseAdmin.from("course_memberships").upsert(
      { course_id: courseId, user_id: educatorId, role: "EDUCATOR", status: "ACTIVE" },
      { onConflict: "course_id,user_id" }
    )

    // Students, each with an ability level and an engagement level.
    const students: { id: string; ability: number; engagement: number }[] = []
    for (const name of demoClass.students) {
      const id = await upsertDemoUser(studentEmail(name), name, "student")
      await supabaseAdmin.from("institution_memberships").upsert(
        { institution_id: institutionId, user_id: id, role: "STUDENT", status: "ACTIVE" },
        { onConflict: "institution_id,user_id" }
      )
      await supabaseAdmin.from("course_memberships").upsert(
        { course_id: courseId, user_id: id, role: "STUDENT", status: "ACTIVE" },
        { onConflict: "course_id,user_id" }
      )
      await supabaseAdmin.from("educator_student_assignments").upsert(
        { institution_id: institutionId, course_id: courseId, educator_user_id: educatorId, student_user_id: id, created_by_user_id: adminId },
        { onConflict: "course_id,student_user_id" }
      )
      students.push({ id, ability: 0.45 + random() * 0.5, engagement: 0.35 + random() * 0.65 })
    }

    // The class follows its semester plan. The second-to-last week is due in three days, so the
    // educator has a live week to follow, and the final week is still to be assigned.
    const template = SEMESTER_TEMPLATES.find((item) => item.id === demoClass.templateId)!
    await supabaseAdmin.from("courses").update({ curriculum: { planId: template.id, unitIds: [], freePractice: true } }).eq("id", courseId)
    const startDaysAgo = 7 * (template.weeks.length - 1) - 4
    for (const week of template.weeks.slice(0, -1)) {
      const dueDaysAgo = startDaysAgo - week.week * 7 + 1
      const { data: assignment, error } = await supabaseAdmin
        .from("case_assignments")
        .insert({
          institution_id: institutionId,
          course_id: courseId,
          title: `Week ${week.week}: ${week.title}`,
          instructions: `${template.title}, week ${week.week} of ${template.weeks.length}.`,
          case_ids: week.unitIds,
          due_at: isoDaysAgo(dueDaysAgo, 22),
          status: "PUBLISHED",
          created_by_user_id: educatorId,
          created_at: isoDaysAgo(startDaysAgo - (week.week - 1) * 7, 8),
        })
        .select("id")
        .single()
      if (error || !assignment) throw new Error(`Demo assignment could not be created: ${error?.message}`)

      const targets: Record<string, unknown>[] = []
      for (const student of students) {
        const isOpen = dueDaysAgo < 0
        let completed = 0
        for (const unitId of week.unitIds) {
          const attempts = random() < Math.min(1, student.engagement * (isOpen ? 1.15 : 1)) ? 1 + Math.floor(random() * 3) : 0
          for (let attemptIndex = 0; attemptIndex < attempts; attemptIndex++) {
            // Scores improve over the semester and across repeated attempts.
            const progress = week.week / template.weeks.length
            const difficulty = CATALOG_BY_ID.get(unitId)?.difficulty === "Advanced" ? -10 : CATALOG_BY_ID.get(unitId)?.difficulty === "Beginner" ? 6 : 0
            const score = Math.round(Math.max(22, Math.min(100, 38 + student.ability * 45 + progress * 12 + attemptIndex * 7 + difficulty + (random() - 0.5) * 18)))
            const daysAgo = Math.max(0, dueDaysAgo + 1 + Math.floor(random() * 6))
            attemptRows.push({
              user_id: student.id,
              case_id: unitId,
              score,
              is_correct: score >= 70,
              duration_sec: Math.round((CATALOG_BY_ID.get(unitId)?.durationMin || 12) * 60 * (0.6 + random() * 0.8)),
              institution_id: institutionId,
              course_id: courseId,
              assignment_id: assignment.id,
              modality: CATALOG_BY_ID.get(unitId)?.modality || "ECG",
              metadata: { source: "web", scoreSource: "demo_seed", demo: true },
              created_at: isoDaysAgo(daysAgo, 8 + Math.floor(random() * 13)),
            })
          }
          if (attempts > 0) completed++
        }
        // In the open week some students have opened the case but not finished it.
        const openedOnly = isOpen && completed === 0 && random() < 0.5
        const status = completed === week.unitIds.length ? "COMPLETED" : completed > 0 || openedOnly ? "IN_PROGRESS" : "ASSIGNED"
        targets.push({ assignment_id: assignment.id, student_user_id: student.id, status, completed_at: status === "COMPLETED" ? isoDaysAgo(Math.max(0, dueDaysAgo + 1)) : null })
      }
      const { error: targetError } = await supabaseAdmin.from("case_assignment_students").insert(targets)
      if (targetError) throw new Error(`Demo assignment targets could not be created: ${targetError.message}`)
    }

    // A little self-directed practice outside assignments.
    for (const student of students) {
      if (random() > student.engagement) continue
      const unitId = ["ecg-u3", "ecg-u4", "ecg-u9", "ecg-u11"][Math.floor(random() * 4)]
      const score = Math.round(Math.max(30, Math.min(100, 45 + student.ability * 45 + (random() - 0.5) * 16)))
      attemptRows.push({
        user_id: student.id, case_id: unitId, score, is_correct: score >= 70, duration_sec: 600 + Math.floor(random() * 600),
        institution_id: institutionId, course_id: courseId, modality: "ECG",
        metadata: { source: "web", scoreSource: "demo_seed", demo: true }, created_at: isoDaysAgo(Math.floor(random() * 10), 19),
      })
    }
  }

  while (attemptRows.length) {
    const batch = attemptRows.slice(0, 500)
    attemptRows = attemptRows.slice(500)
    const { error } = await supabaseAdmin.from("case_attempts").insert(batch)
    if (error) throw new Error(`Demo attempts could not be created: ${error.message}`)
  }

  return { institutionId, adminId, seeded: true }
}
