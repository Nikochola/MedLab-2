import { NextResponse } from "next/server"

import { getSessionWithRole } from "@/server/auth/session"
import { requireInstitutionRole } from "@/server/institution"
import { exportInstitutionData } from "@/server/institution/dataLifecycle"

export const dynamic = "force-dynamic"

// Institution admins can download everything their institution has in MedLab.
export async function GET() {
  const sessionWithRole = await getSessionWithRole()
  if (!sessionWithRole) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const context = await requireInstitutionRole(sessionWithRole.session.user.id, ["INSTITUTION_ADMIN"])
  const data = await exportInstitutionData(context.institution.id)
  const date = data.exported_at.slice(0, 10)
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="medlab-export-${date}.json"`,
      "cache-control": "private, no-store",
    },
  })
}
