// The five steps from an empty workspace to students practising, for the admin's Getting started popup.

import { supabaseAdmin } from "@/server/supabaseAdmin"
import type { InstitutionContext } from "@/server/institution/types"

export type GettingStartedStep = { title: string; detail: string; href: string; action: string; done: boolean }

export async function getGettingStarted(context: InstitutionContext): Promise<GettingStartedStep[] | null> {
  if (context.membership.role !== "INSTITUTION_ADMIN") return null
  const id = context.institution.id
  const [classes, educators, students, invites, assignments, attempts, curricula] = await Promise.all([
    supabaseAdmin.from("courses").select("id", { head: true, count: "exact" }).eq("institution_id", id).eq("is_archived", false).neq("code", "DEFAULT"),
    supabaseAdmin.from("institution_memberships").select("id", { head: true, count: "exact" }).eq("institution_id", id).eq("status", "ACTIVE").eq("role", "EDUCATOR"),
    supabaseAdmin.from("institution_memberships").select("id", { head: true, count: "exact" }).eq("institution_id", id).eq("status", "ACTIVE").eq("role", "STUDENT"),
    supabaseAdmin.from("invites").select("id", { head: true, count: "exact" }).eq("institution_id", id).eq("role", "STUDENT"),
    supabaseAdmin.from("case_assignments").select("id", { head: true, count: "exact" }).eq("institution_id", id).eq("status", "PUBLISHED"),
    supabaseAdmin.from("case_attempts").select("id", { head: true, count: "exact" }).eq("institution_id", id).limit(1),
    // Before the curriculum column exists this errors; the step then counts assignments only.
    supabaseAdmin.from("courses").select("id", { head: true, count: "exact" }).eq("institution_id", id).not("curriculum", "is", null),
  ])
  const n = (result: { count: number | null }) => result.count || 0
  return [
    { title: "Create a class", detail: "One class for each cohort or module you'll teach with MedLab.", href: "/institution/courses?new=1", action: "Create a class", done: n(classes) > 0 },
    { title: "Invite your educators", detail: "They assign units and see their students' results.", href: "/institution/educators", action: "Invite educators", done: n(educators) > 0 },
    { title: "Add your students", detail: "Open a class and drop in the student sheet, or paste their emails.", href: "/institution/courses", action: "Add students", done: n(students) + n(invites) > 0 },
    { title: "Set a class's curriculum", detail: "Choose a semester plan or units in the case library. Educators assign from it.", href: "/institution/library", action: "Open the library", done: (curricula.error ? 0 : n(curricula)) + n(assignments) > 0 },
    { title: "Students start practising", detail: "Results appear as soon as a student finishes a case.", href: "/institution/analytics", action: "See analytics", done: n(attempts) > 0 },
  ]
}
