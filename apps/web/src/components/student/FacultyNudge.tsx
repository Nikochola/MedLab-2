"use client"

// Shown to independent students only (no institution membership): a light prompt to
// share MedLab with their faculty. Dismissal is remembered on this device.

import { useEffect, useState } from "react"
import { GraduationCap, X } from "lucide-react"

import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/lib/supabase"
import { buildMarketingUrl } from "@/lib/runtimeUrls"

const DISMISS_KEY = "medlab:faculty-nudge-dismissed"

export function FacultyNudge() {
  const { user } = useAuth()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!user?.id || user.role !== "student") return
    try {
      if (window.localStorage.getItem(DISMISS_KEY)) return
    } catch {
      // Storage unavailable: still show the prompt.
    }
    let cancelled = false
    supabase
      .from("institution_memberships")
      .select("id", { head: true, count: "exact" })
      .eq("user_id", user.id)
      .eq("status", "ACTIVE")
      .then(({ count, error }) => {
        if (!cancelled && !error && (count || 0) === 0) setVisible(true)
      })
    return () => { cancelled = true }
  }, [user?.id, user?.role])

  if (!visible) return null

  const siteUrl = buildMarketingUrl("/")
  const subject = "MedLab for our course"
  const body = `Hi,\n\nI've been practising ECGs and clinical cases on MedLab and thought it could work for our whole class. Medical schools can run it across a course, with assignments and faculty analytics:\n\n${siteUrl}\n\nThanks!`
  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  function dismiss() {
    setVisible(false)
    try { window.localStorage.setItem(DISMISS_KEY, "1") } catch { /* ignore */ }
  }

  return (
    <div className="mt-10 flex items-start gap-4 rounded-2xl px-5 py-4" style={{ border: "1px solid #E8E6DF" }}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: "#EEF3FF" }}>
        <GraduationCap className="h-5 w-5" style={{ color: "#0066FF" }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold" style={{ color: "#0E0F12" }}>Want MedLab for your whole class?</p>
        <p className="mt-0.5 text-sm leading-snug" style={{ color: "#6B6A65" }}>Medical schools run MedLab across a course, and every student gets full access.</p>
        <a href={mailto} className="mt-2 inline-block text-sm font-semibold" style={{ color: "#0066FF" }}>Tell your faculty</a>
      </div>
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="rounded-lg p-1.5 transition-colors hover:bg-[#F5F5F3]">
        <X className="h-4 w-4" style={{ color: "#9B9A94" }} />
      </button>
    </div>
  )
}
