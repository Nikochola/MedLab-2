"use client"

// A notice that drops down over the page instead of pushing content around.
// It hides itself after a few seconds and removes its query parameter, so a reload doesn't show it again.

import { useEffect, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { CheckCircle, WarningCircle, X } from "@phosphor-icons/react"

export function ToastNotice({ message, tone = "success", param = "status" }: { message: string; tone?: "success" | "error"; param?: string | string[] }) {
  const [visible, setVisible] = useState(true)
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    setVisible(true)
    const timer = window.setTimeout(() => setVisible(false), tone === "error" ? 8000 : 4000)
    const params = new URLSearchParams(searchParams?.toString())
    for (const key of Array.isArray(param) ? param : [param]) params.delete(key)
    const query = params.toString()
    // Change the address without a router navigation: a navigation re-renders the page without the
    // parameter, which removed this notice almost as soon as it appeared.
    window.history.replaceState(window.history.state, "", `${pathname}${query ? `?${query}` : ""}`)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message])

  const Icon = tone === "error" ? WarningCircle : CheckCircle
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`fixed left-1/2 top-5 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-[#0E0F12] py-2.5 pl-4 pr-2 text-sm text-white transition-all duration-300 ${visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-4 opacity-0"}`}
    >
      <Icon size={18} weight="fill" className={tone === "error" ? "text-[#F87171]" : "text-[#4ADE80]"} />
      <span>{message}</span>
      <button type="button" onClick={() => setVisible(false)} aria-label="Dismiss" className="rounded-full p-1 text-white/50 hover:text-white"><X size={13} weight="bold" /></button>
    </div>
  )
}
