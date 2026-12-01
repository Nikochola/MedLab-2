"use client"

import { useState } from "react"
import { Check, Copy } from "@phosphor-icons/react"

import { updateJoinCodeAction } from "@/server/actions/classStudents"

// One quiet line on the class's Students tab: the join code, a copy button, and on/off.
export function JoinCodeLine({ courseId, code, enabled, joinUrl }: { courseId: string; code: string | null; enabled: boolean; joinUrl: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(joinUrl); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* clipboard blocked */ }
  }
  return (
    <form action={updateJoinCodeAction} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] bg-[#F4F6FA] px-4 py-3 text-sm">
      <input type="hidden" name="course_id" value={courseId} />
      {enabled && code ? (
        <>
          <span className="text-[#6B6A65]">Join code</span>
          <span className="font-semibold tracking-[0.12em] text-[#0E0F12]">{code}</span>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[13px] font-medium text-[#0066FF] hover:bg-white">
            {copied ? <Check size={14} weight="bold" /> : <Copy size={14} />} {copied ? "Link copied" : "Copy link"}
          </button>
          <span className="flex-1" />
          <button name="join_action" value="regenerate" className="rounded-[7px] px-2 py-1 text-[13px] text-[#6B6A65] hover:bg-white hover:text-[#0E0F12]">New code</button>
          <button name="join_action" value="disable" className="rounded-[7px] px-2 py-1 text-[13px] text-[#6B6A65] hover:bg-white hover:text-[#0E0F12]">Turn off</button>
        </>
      ) : (
        <>
          <span className="text-[#6B6A65]">Students missing? A join code lets them add themselves to this class.</span>
          <span className="flex-1" />
          <button name="join_action" value="enable" className="rounded-[7px] px-2 py-1 text-[13px] font-semibold text-[#0066FF] hover:bg-white">Turn on join code</button>
        </>
      )}
    </form>
  )
}
