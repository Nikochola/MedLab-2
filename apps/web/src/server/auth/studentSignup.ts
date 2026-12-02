// Individual student accounts are paused: students join through their institution, either from an
// invitation (no password needed) or with a class join code. Set NEXT_PUBLIC_STUDENT_SELF_SIGNUP=open to reopen.

import { isOpenJoinCode } from "@/server/institution/joinCodes"

export const STUDENT_SIGNUP_PAUSED_MESSAGE =
  "MedLab accounts are created through your medical school. Use the invitation from your school, or the class code your educator gave you."

export function selfSignupOpen() {
  return process.env.STUDENT_SELF_SIGNUP === "open" || process.env.NEXT_PUBLIC_STUDENT_SELF_SIGNUP === "open"
}

/** Null when this sign-up may go ahead, otherwise the reason it can't. */
export async function studentSignupBlocked(joinCode: string | null | undefined) {
  if (selfSignupOpen()) return null
  if (joinCode && (await isOpenJoinCode(joinCode))) return null
  return STUDENT_SIGNUP_PAUSED_MESSAGE
}
