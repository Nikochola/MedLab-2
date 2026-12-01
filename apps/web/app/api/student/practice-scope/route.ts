import { NextResponse } from "next/server"

import { getServerSession } from "@/server/auth/session"
import { getStudentPracticeScope } from "@/server/institution/classWork"

export const dynamic = "force-dynamic"

// Which units the signed-in student may open. `restricted: false` means everything.
export async function GET() {
  const session = await getServerSession()
  if (!session?.user?.id) return NextResponse.json({ restricted: false, unitIds: [] })
  const scope = await getStudentPracticeScope(session.user.id)
  return NextResponse.json({ restricted: scope.restricted, unitIds: Array.from(scope.unitIds) }, { headers: { "cache-control": "private, no-store" } })
}
