import { NextRequest, NextResponse } from "next/server"

import { createSupabaseServerClient } from "@/lib/supabaseServer"
import { DEMO_ADMIN_EMAIL, demoAccessKey, demoAccountEmail, demoPassword, ensureDemoWorkspace, isValidDemoKey } from "@/server/demo/demoWorkspace"

export const dynamic = "force-dynamic"
export const fetchCache = "force-no-store"
export const revalidate = 0
export const maxDuration = 60

/**
 * One-click entry into the demo institution as its administrator.
 *   /api/demo/enter?key=<DEMO_ACCESS_KEY>            → sign in (seeds the demo on first use)
 *   /api/demo/enter?key=<DEMO_ACCESS_KEY>&reset=1    → rebuild demo data, then sign in
 *   /api/demo/enter?key=<DEMO_ACCESS_KEY>&as=educator → sign in as a demo educator (or as=student)
 * Disabled (404) unless DEMO_ACCESS_KEY is set. In local development on localhost the key may be omitted.
 */
export async function GET(request: NextRequest) {
  if (!demoAccessKey()) return NextResponse.json({ error: "Not found" }, { status: 404 })
  // Locally (next dev on localhost) the key is optional, so the demo is one click away.
  const localDev = process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1"].includes(request.nextUrl.hostname)
  if (!localDev && !isValidDemoKey(request.nextUrl.searchParams.get("key"))) {
    return NextResponse.json({ error: "Invalid demo link" }, { status: 403 })
  }

  try {
    await ensureDemoWorkspace({ reset: request.nextUrl.searchParams.get("reset") === "1" })

    const as = request.nextUrl.searchParams.get("as")
    const email = as === "educator" || as === "student" ? demoAccountEmail(as) : DEMO_ADMIN_EMAIL

    const supabase = createSupabaseServerClient()
    await supabase.auth.signOut()
    const { error } = await supabase.auth.signInWithPassword({ email, password: demoPassword(email) })
    if (error) throw new Error(error.message)

    const next = request.nextUrl.searchParams.get("next")
    const prefix = as === "student" ? "/" : "/institution/"
    const fallback = as === "student" ? "/learn" : "/institution/overview"
    const destination = next && next.startsWith(prefix) && !next.startsWith("//") ? next : fallback
    return NextResponse.redirect(new URL(destination, request.url))
  } catch (error) {
    console.error("[demo] Could not enter the demo workspace:", error)
    return NextResponse.json({ error: "The demo workspace could not be opened. Check the server logs." }, { status: 500 })
  }
}
