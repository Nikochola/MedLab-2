import { redirect } from "next/navigation"

// Assignments now live inside each class. Old links (and the case library's "Assign") land there.
export default function AssignmentsRedirect({ searchParams }: { searchParams?: { courseId?: string; caseIds?: string } }) {
  if (!searchParams?.courseId) redirect("/institution/courses")
  const query = searchParams.caseIds ? `?new=${encodeURIComponent(searchParams.caseIds)}` : ""
  redirect(`/institution/courses/${encodeURIComponent(searchParams.courseId)}/assignments${query}`)
}
