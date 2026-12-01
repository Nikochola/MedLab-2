import { redirect } from "next/navigation"

// Students now live inside their class. Old links land on the class (or the class list).
export default function StudentsRedirect({ searchParams }: { searchParams?: { courseId?: string } }) {
  redirect(searchParams?.courseId ? `/institution/courses/${encodeURIComponent(searchParams.courseId)}/students` : "/institution/courses")
}
