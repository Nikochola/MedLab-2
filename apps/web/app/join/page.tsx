import Link from "next/link"
import { redirect } from "next/navigation"

import { getServerSession } from "@/server/auth/session"
import { JoinCodeSetupError, joinCourseWithCode, normaliseJoinCode } from "@/server/institution/joinCodes"

export const dynamic = "force-dynamic"

// Students who weren't on the invite sheet join a class here with the code their educator gives them.
export default async function JoinClassPage({ searchParams }: { searchParams?: { code?: string; error?: string; joined?: string; class?: string; school?: string } }) {
  const session = await getServerSession()
  const prefill = searchParams?.code ? normaliseJoinCode(searchParams.code) : ""

  async function joinAction(formData: FormData) {
    "use server"
    const code = String(formData.get("code") || "")
    const current = await getServerSession()
    if (!current?.user?.id || !current.user.email) {
      redirect(`/student/signup?next=${encodeURIComponent(`/join?code=${normaliseJoinCode(code)}`)}`)
    }
    let target: string
    try {
      const result = await joinCourseWithCode({ code, userId: current.user.id, email: current.user.email, name: current.user.name })
      target = `/join?joined=${result.alreadyMember ? "already" : "yes"}&class=${encodeURIComponent(result.courseName)}&school=${encodeURIComponent(result.institutionName)}`
    } catch (error) {
      const message = error instanceof JoinCodeSetupError || error instanceof Error ? error.message : "Something went wrong. Try again."
      target = `/join?code=${encodeURIComponent(normaliseJoinCode(code))}&error=${encodeURIComponent(message)}`
    }
    redirect(target)
  }

  if (searchParams?.joined) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0e0f12]">
          {searchParams.joined === "already" ? "You're already in this class" : "You've joined the class"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#4a4a48]">
          {searchParams.class}{searchParams.school ? `, ${searchParams.school}` : ""}. Your assignments will appear on your home page.
        </p>
        <Link href="/learn" className="institution-button-primary mt-6">Go to MedLab</Link>
      </Shell>
    )
  }

  return (
    <Shell>
      <h1 className="text-2xl font-semibold tracking-tight text-[#0e0f12]">Join your class</h1>
      <p className="mt-3 text-sm leading-6 text-[#4a4a48]">
        Enter the code your educator gave you.{session?.user ? "" : " You'll create your MedLab account first, then join."}
      </p>
      <form action={joinAction} className="mt-6 space-y-3">
        <label className="block text-sm font-medium text-[#252521]" htmlFor="code">Join code</label>
        <input
          id="code"
          name="code"
          required
          defaultValue={prefill}
          placeholder="K7QM-4XPA"
          autoComplete="off"
          autoCapitalize="characters"
          className="h-12 w-full rounded-[10px] border-[1.5px] border-[#E8E6DF] px-4 text-lg font-semibold tracking-[0.12em] text-[#0e0f12] outline-none focus:border-[#0066FF]"
        />
        {searchParams?.error ? <p className="text-sm text-[#b42318]">{searchParams.error}</p> : null}
        <button className="institution-button-primary w-full justify-center">{session?.user ? "Join class" : "Continue"}</button>
      </form>
      {session?.user ? <p className="mt-4 text-xs text-[#8a8881]">Signed in as {session.user.email}.</p> : (
        <p className="mt-4 text-xs text-[#8a8881]">Already have an account? <Link className="text-[#0066FF] hover:underline" href={`/student/login?next=${encodeURIComponent(`/join${prefill ? `?code=${prefill}` : ""}`)}`}>Sign in</Link></p>
      )}
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-sm">{children}</div>
    </main>
  )
}
