"use client"

// Runs a real workbench in demo mode. It mounts after hydration because each session starts from a
// random tracing or film, and "Try another" remounts it with a fresh one.

import { useCallback, useEffect, useState } from "react"

import { ECGWorkbench } from "@/components/ecg/ECGWorkbench"
import { XRayWorkbench } from "@/components/xray/XRayWorkbench"
import { DemoModeProvider } from "@/contexts/DemoModeContext"

export function DemoSession({ modality, mode }: { modality: "ecg" | "xray"; mode: "case" | "simulation" }) {
  const [round, setRound] = useState(0)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const restart = useCallback(() => setRound((value) => value + 1), [])
  const initialMode = mode === "case" ? "case-based" : "simulation"

  return (
    <div className="h-[100dvh]">
      {ready ? (
        <DemoModeProvider restart={restart}>
          {modality === "ecg"
            ? <ECGWorkbench key={round} initialMode={initialMode} />
            : <XRayWorkbench key={round} initialMode={initialMode} modality="XRAY" />}
        </DemoModeProvider>
      ) : (
        <div className="flex h-full items-center justify-center">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#E8E6DF] border-t-[#0066FF]" aria-label="Loading" />
        </div>
      )}
    </div>
  )
}
