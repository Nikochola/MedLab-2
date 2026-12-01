"use client"

// A lead II rhythm strip on ECG paper, drawn by the real waveform generator. It traces itself in once.

import { useMemo } from "react"
import { generateECGWaveform } from "@/components/ecg/ECGWaveformGenerator"

const W = 600
const H = 150
const SECONDS = 4

export function RhythmStrip() {
  const path = useMemo(() => {
    const points = generateECGWaveform("II", { heartRate: 74, rhythm: "normal", duration: 6, sampleRate: 250, abnormalities: {} })
      .filter((point) => point.x <= SECONDS)
    const mid = H * 0.58
    return points
      .map((point, i) => `${i ? "L" : "M"}${((point.x / SECONDS) * W).toFixed(1)} ${(mid - point.y * 52).toFixed(1)}`)
      .join(" ")
  }, [])

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-full w-full" aria-hidden>
      <defs>
        <pattern id="demo-small" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M6 0H0V6" fill="none" stroke="#F6C9CF" strokeWidth="0.6" />
        </pattern>
        <pattern id="demo-large" width="30" height="30" patternUnits="userSpaceOnUse">
          <rect width="30" height="30" fill="url(#demo-small)" />
          <path d="M30 0H0V30" fill="none" stroke="#EFA3AF" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#FDECEE" />
      <rect width={W} height={H} fill="url(#demo-large)" />
      <path d={path} fill="none" stroke="#1B1B1F" strokeWidth="1.6" strokeLinejoin="round" pathLength={1} className="demo-trace" />
      <text x="10" y="20" fill="#1B1B1F" fontSize="13" fontWeight="600">II</text>
      <style>{`
        .demo-trace { stroke-dasharray: 1; stroke-dashoffset: 1; animation: demo-trace 2.4s cubic-bezier(.45,.05,.35,1) .2s forwards; }
        @keyframes demo-trace { to { stroke-dashoffset: 0; } }
        @media (prefers-reduced-motion: reduce) { .demo-trace { animation: none; stroke-dashoffset: 0; } }
      `}</style>
    </svg>
  )
}
