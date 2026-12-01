import { NextResponse } from "next/server"

import { getSessionWithRole } from "@/server/auth/session"
import { getCurrentInstitutionForUser } from "@/server/institution"
import { getGettingStarted } from "@/server/institution/gettingStarted"

export const dynamic = "force-dynamic"

// The admin's Getting started steps, fetched by the portal shell on every page change.
export async function GET() {
  const session = await getSessionWithRole()
  if (!session) return NextResponse.json({ steps: null }, { status: 401 })
  const context = await getCurrentInstitutionForUser(session.session.user.id)
  if (!context) return NextResponse.json({ steps: null })
  const steps = await getGettingStarted(context)
  return NextResponse.json({ steps, institutionId: context.institution.id }, { headers: { "cache-control": "private, no-store" } })
}
