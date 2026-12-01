import Link from "next/link"
import type { ReactNode } from "react"

import { getServerSession } from "@/server/auth/session"
import { getStudentPracticeScope } from "@/server/institution/classWork"

// When a student's class has free practice turned off, they can open only their curriculum and assignments.
export default async function UnitAccessLayout({ children, params }: { children: ReactNode; params: { unitId: string } }) {
  const session = await getServerSession()
  if (!session?.user?.id) return <>{children}</>
  const scope = await getStudentPracticeScope(session.user.id)
  if (!scope.restricted || scope.unitIds.has(params.unitId)) return <>{children}</>
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-semibold text-[#0E0F12]">This unit isn&apos;t part of your course</h1>
        <p className="mt-2 text-sm leading-6 text-[#6B6A65]">Your class practises its own curriculum. Ask your educator if you&apos;d like to try this unit.</p>
        <Link href="/learn" className="mt-6 inline-flex h-10 items-center rounded-[9px] bg-[#0066FF] px-4 text-sm font-semibold text-white">Back to your units</Link>
      </div>
    </main>
  )
}
