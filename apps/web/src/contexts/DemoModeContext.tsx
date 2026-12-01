"use client"

// The public demo (/demo) runs the real workbenches without an account. Inside this provider they
// save nothing, send the demo header to the AI routes, and offer "another case" instead of XP.

import { createContext, useContext, type ReactNode } from "react"

type DemoMode = {
  demo: boolean
  /** Starts a fresh case or strip in the same session. */
  restart: () => void
  exitHref: string
}

const DemoModeContext = createContext<DemoMode>({ demo: false, restart: () => {}, exitHref: "/learn" })

export function DemoModeProvider({ restart, children }: { restart: () => void; children: ReactNode }) {
  return <DemoModeContext.Provider value={{ demo: true, restart, exitHref: "/demo" }}>{children}</DemoModeContext.Provider>
}

export function useDemoMode() {
  return useContext(DemoModeContext)
}

/** Headers for the AI routes; the demo header lets them answer without a session. */
export function aiHeaders(demo: boolean): Record<string, string> {
  return demo ? { "Content-Type": "application/json", "x-medlab-demo": "1" } : { "Content-Type": "application/json" }
}
