"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { applySemesterTemplate, archiveStarterAssignment, createStarterAssignment, requireStarterPortalContext } from "@/server/institution"
import { deleteClass, editClassCurriculum, isClassEducator, setClassCurriculum, teachClass, updateAssignmentDeadline } from "@/server/institution/classWork"

export type FormResult = { ok: boolean; message?: string } | null

function refresh(courseId: string) {
  revalidatePath(`/institution/courses/${courseId}`, "layout")
  revalidatePath("/institution/courses")
  revalidatePath("/institution/overview")
}

async function context(courseId: string) {
  const { context: ctx } = await requireStarterPortalContext(`/institution/courses/${courseId}`)
  return ctx
}

export async function teachClassAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const ctx = await context(courseId)
  await teachClass(ctx, courseId)
  refresh(courseId)
}

export async function createClassAssignmentAction(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const courseId = String(formData.get("course_id") || "")
  try {
    const ctx = await context(courseId)
    if (!(await isClassEducator(ctx, courseId))) return { ok: false, message: "Only the class's educators can assign work." }
    const caseIds = formData.getAll("case_ids").map(String)
    if (!caseIds.length) return { ok: false, message: "Choose at least one unit." }
    await createStarterAssignment({
      context: ctx,
      courseId,
      title: String(formData.get("title") || ""),
      instructions: String(formData.get("instructions") || "") || null,
      dueAt: String(formData.get("due_at") || "") || null,
      caseIds,
    })
    refresh(courseId)
    return { ok: true, message: "Assignment published." }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "The assignment couldn't be created." }
  }
}

export async function schedulePlanAction(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const courseId = String(formData.get("course_id") || "")
  try {
    const ctx = await context(courseId)
    if (!(await isClassEducator(ctx, courseId))) return { ok: false, message: "Only the class's educators can assign work." }
    await applySemesterTemplate({
      context: ctx,
      courseId,
      templateId: String(formData.get("plan_id") || ""),
      startDate: String(formData.get("start_date") || ""),
    })
    refresh(courseId)
    return { ok: true, message: "Plan scheduled. Each week is now its own assignment." }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "The plan couldn't be scheduled." }
  }
}

export async function updateDeadlineAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const ctx = await context(courseId)
  await updateAssignmentDeadline(ctx, String(formData.get("assignment_id") || ""), String(formData.get("due_at") || "") || null)
  refresh(courseId)
}

export async function archiveAssignmentAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const ctx = await context(courseId)
  if (!(await isClassEducator(ctx, courseId))) throw new Error("Only the class's educators can change its assignments.")
  await archiveStarterAssignment(ctx, String(formData.get("assignment_id") || ""))
  refresh(courseId)
  redirect(`/institution/courses/${courseId}/assignments`)
}

/** From the case library: add or remove units, set or clear the plan. */
export async function editCurriculumAction(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const courseId = String(formData.get("course_id") || "")
  const op = String(formData.get("op") || "")
  try {
    const ctx = await context(courseId)
    if (ctx.membership.role !== "INSTITUTION_ADMIN") return { ok: false, message: "Only administrators set a class's curriculum." }
    const unitIds = formData.getAll("unit_ids").map(String)
    if (op === "add" || op === "remove") await editClassCurriculum(ctx, courseId, { op, unitIds })
    else if (op === "plan") await editClassCurriculum(ctx, courseId, { op, planId: String(formData.get("plan_id") || "") || null })
    else return { ok: false, message: "Unknown change." }
    refresh(courseId)
    revalidatePath("/institution/library")
    const n = unitIds.length
    const message = op === "add" ? `Added ${n} ${n === 1 ? "unit" : "units"} to the curriculum.`
      : op === "remove" ? `Removed ${n} ${n === 1 ? "unit" : "units"} from the curriculum.`
      : formData.get("plan_id") ? "Plan set as the class's curriculum." : "Plan removed from the curriculum."
    return { ok: true, message }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "The curriculum couldn't be updated." }
  }
}

export async function setFreePracticeAction(formData: FormData) {
  const courseId = String(formData.get("course_id") || "")
  const ctx = await context(courseId)
  if (ctx.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators can change this.")
  await editClassCurriculum(ctx, courseId, { op: "freePractice", value: formData.get("value") === "on" })
  refresh(courseId)
}

export async function deleteClassAction(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const courseId = String(formData.get("course_id") || "")
  const ctx = await context(courseId)
  try {
    await deleteClass(ctx, courseId)
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "The class couldn't be deleted." }
  }
  revalidatePath("/institution/courses")
  revalidatePath("/institution/overview")
  redirect("/institution/courses?status=deleted")
}
