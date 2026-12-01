import { NextResponse } from "next/server"

interface TemplateRouteContext {
  params: {
    courseId: string
  }
}

export async function GET(request: Request, _context: TemplateRouteContext) {
  const { searchParams } = new URL(request.url)
  const role = (searchParams.get("role") || "student").toLowerCase()

  const csv =
    role === "educator"
      ? "Educator email,Educator name\nexample.educator@university.edu,Dr Example\n"
      : "Student email,Student name,Educator name,Educator email\nexample.student@university.edu,Student Example,Dr Example,example.educator@university.edu\n"

  const filename = role === "educator" ? "medlab-educator-sheet.csv" : "medlab-student-sheet.csv"

  // The byte-order mark makes Excel open the file as UTF-8, so non-Latin names survive.
  return new NextResponse(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename=\"${filename}\"`
    }
  })
}
