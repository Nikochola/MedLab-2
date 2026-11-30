import { NextResponse } from "next/server"

import { exportInstitutionData } from "@/server/institution/dataLifecycle"
import { requireMedlabTeamAccess } from "@/server/internal/medlabTeam"

export const dynamic = "force-dynamic"

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  await requireMedlabTeamAccess("/admin/institutions")
  try {
    const data = await exportInstitutionData(params.id)
    const date = data.exported_at.slice(0, 10)
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="medlab-institution-${params.id}-${date}.json"`,
        "cache-control": "private, no-store",
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Export failed" }, { status: 500 })
  }
}
