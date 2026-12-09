import { ToastNotice } from "@/components/ui/toast-notice"
import Link from "next/link"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { ArrowRight, BookOpenCheck, Check, Circle, GraduationCap, Plus, UsersRound } from "lucide-react"

import { createCourse, listStarterAssignments, listStarterCourses, listStarterPeople, requireStarterPortalContext } from "@/server/institution"
import { FindStudent } from "@/components/institution/students/FindStudent"
import { CreateClassDialog } from "@/components/institution/CreateClassDialog"

export default async function InstitutionCoursesPage({ searchParams }: { searchParams?: { status?: string; new?: string } }) {
  const { context } = await requireStarterPortalContext("/institution/courses")
  const [courses, people, assignments] = await Promise.all([listStarterCourses(context), listStarterPeople(context), listStarterAssignments(context)])
  const findable = people.filter((person) => person.role === "STUDENT").map((person) => ({ userId: person.userId, name: person.name, email: person.email, classes: person.courses }))
  const progress = new Map<string, { assigned: number; completed: number; live: number }>()
  for (const assignment of assignments) {
    if (assignment.status === "ARCHIVED") continue
    const entry = progress.get(assignment.courseId) || { assigned: 0, completed: 0, live: 0 }
    entry.assigned += assignment.assignedCount
    entry.completed += assignment.completedCount
    entry.live += 1
    progress.set(assignment.courseId, entry)
  }
  const canCreate = context.membership.role === "INSTITUTION_ADMIN"

  async function createCourseAction(formData: FormData) {
    "use server"
    const { context: actionContext } = await requireStarterPortalContext("/institution/courses")
    if (actionContext.membership.role !== "INSTITUTION_ADMIN") throw new Error("Only administrators can create classes")

    await createCourse({
      institutionId: actionContext.institution.id,
      name: String(formData.get("name") || ""),
      code: String(formData.get("code") || "") || null,
      term: String(formData.get("term") || "") || null,
      startDate: String(formData.get("start_date") || "") || null,
      endDate: String(formData.get("end_date") || "") || null
    })

    revalidatePath("/institution/courses")
    redirect("/institution/courses?status=created")
  }

  return (
    <main>
      <header className="institution-page-header">
        <div>
          <h1 className="institution-title">Classes</h1>
          
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {findable.length ? <FindStudent students={findable} /> : null}
          {canCreate ? <CreateClassDialog action={createCourseAction} openInitially={searchParams?.new === "1"} /> : null}
        </div>
      </header>

      {searchParams?.status === "created" ? <ToastNotice message="Class created." /> : null}
      {searchParams?.status === "deleted" ? <ToastNotice message="Class deleted." /> : null}

      <section>
        <div className="grid content-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => {
            const isDefault = course.code === "DEFAULT"
            const meta = isDefault ? "Everyone in your institution" : [course.term, course.code].filter(Boolean).join(", ")
            return (
              <Link key={course.id} href={`/institution/courses/${course.id}`} className="institution-panel group block p-5 transition-colors hover:border-[#C7D9FF]">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold tracking-[-0.02em] text-[#0e0f12]">{course.name}</h2>
                    <p className="mt-0.5 truncate text-sm text-[#8a8881]">{meta || "No term set"}</p>
                  </div>
                  <ArrowRight className="mt-1.5 h-4 w-4 shrink-0 text-[#C3C1BA] transition-colors group-hover:text-[#0066ff]" />
                </div>
                <div className="mt-6 flex gap-6 text-sm text-[#65635d]">
                  <p><span className="text-xl font-semibold tabular-nums text-[#0e0f12]">{course.studentCount}</span> {course.studentCount === 1 ? "student" : "students"}</p>
                  <p><span className="text-xl font-semibold tabular-nums text-[#0e0f12]">{course.educatorCount}</span> {course.educatorCount === 1 ? "educator" : "educators"}</p>
                </div>
                {(() => {
                  const entry = progress.get(course.id)
                  if (!entry?.live) return <p className="mt-5 border-t border-[#EFEDE7] pt-4 text-[13px] text-[#8a8881]">Nothing assigned yet</p>
                  const pct = entry.assigned ? Math.round((entry.completed / entry.assigned) * 100) : 0
                  return (
                    <div className="mt-5 border-t border-[#EFEDE7] pt-4">
                      <div className="flex items-baseline justify-between text-[13px]">
                        <span className="text-[#6B6A65]">{entry.live} {entry.live === 1 ? "assignment" : "assignments"}</span>
                        <span className="font-medium tabular-nums text-[#0E0F12]">{pct}% done</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1F2F5]"><div className="h-full rounded-full bg-[#0066FF]" style={{ width: `${pct}%` }} /></div>
                    </div>
                  )
                })()}
              </Link>
            )
          })}
          {!courses.length ? <div className="institution-panel col-span-full py-16 text-center"><GraduationCap className="mx-auto h-7 w-7 text-[#aaa79f]" /><h2 className="mt-4 text-base font-semibold text-[#353431]">No classes available</h2><p className="mt-1 text-sm text-[#8a8881]">{canCreate ? "Create your first class to begin the rollout." : "Ask your institution administrator to assign you to a class."}</p></div> : null}
        </div>

      </section>
    </main>
  )
}
