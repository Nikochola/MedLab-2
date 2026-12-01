import Link from "next/link"

import { ClassTabs } from "@/components/institution/ClassTabs"
import { notFound, redirect } from "next/navigation"
import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"

import { getSessionWithRole } from "@/server/auth/session"
import { getCourseById, requireInstitutionRole, userCanAccessCourse } from "@/server/institution"

interface CourseLayoutProps {
  children: ReactNode
  params: { courseId: string }
}

export default async function CourseLayout({ children, params }: CourseLayoutProps) {
  const sessionWithRole = await getSessionWithRole()

  if (!sessionWithRole) {
    redirect(`/institution/login?next=/institution/courses/${params.courseId}/students`)
  }
  const ensuredSession = sessionWithRole

  const context = await requireInstitutionRole(ensuredSession.session.user.id, ["INSTITUTION_ADMIN", "EDUCATOR"])

  const course = await getCourseById(params.courseId)

  if (!course || course.institution_id !== context.institution.id) {
    notFound()
  }
  const ensuredCourse = course

  const canAccess = await userCanAccessCourse({
    courseId: ensuredCourse.id,
    userId: ensuredSession.session.user.id,
    institutionRole: context.membership.role
  })

  if (!canAccess) {
    redirect("/institution/courses")
  }

  const meta = [ensuredCourse.term, ensuredCourse.code && ensuredCourse.code !== "DEFAULT" ? ensuredCourse.code : null].filter(Boolean).join(", ")

  return (
    <main>
      <Link href="/institution/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#77746d] hover:text-[#0E0F12]"><ArrowLeft className="h-4 w-4" /> Classes</Link>
      <h1 className="institution-title mt-3">{ensuredCourse.name}</h1>
      {meta ? <p className="mt-1 text-sm text-[#8a8881]">{meta}</p> : null}
      <ClassTabs courseId={ensuredCourse.id} />
      <div className="pt-6">{children}</div>
    </main>
  )
}
