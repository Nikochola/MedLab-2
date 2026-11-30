"use client"

// Live demo of MedLab's ECG engine: the exact renderer and waveform model used in the app
// (@medlab/ecg), generating a new 12-lead tracing on every click.

import { useCallback, useEffect, useState } from "react"
import { ECGDisplay, type ECGWaveformParams } from "@medlab/ecg"

export type Pattern = {
  id: string
  label: string
  rate: [number, number]
  params: Omit<ECGWaveformParams, "heartRate">
  findings: string
}

export const PATTERNS: Pattern[] = [
  { id: "nsr", label: "Normal sinus rhythm", rate: [62, 92], params: { rhythm: "normal", abnormalities: {} }, findings: "Regular rhythm, normal axis, normal intervals, no ST changes." },
  { id: "stemi", label: "Acute STEMI", rate: [84, 108], params: { rhythm: "normal", abnormalities: { stElevation: true } }, findings: "ST elevation with reciprocal change. Activate the reperfusion pathway." },
  { id: "af", label: "Atrial fibrillation", rate: [104, 146], params: { rhythm: "afib", abnormalities: { stDepression: true } }, findings: "Irregularly irregular rhythm with no discernible P waves." },
  { id: "brady", label: "Sinus bradycardia", rate: [38, 54], params: { rhythm: "bradycardia", abnormalities: {} }, findings: "Regular rhythm under 60 bpm. Assess for symptoms and conduction block." },
  { id: "svt", label: "Narrow-complex tachycardia", rate: [150, 186], params: { rhythm: "tachycardia", abnormalities: {} }, findings: "Fast regular narrow-complex rhythm. Consider SVT and vagal manoeuvres." },
  { id: "old-mi", label: "Prior myocardial infarction", rate: [70, 96], params: { rhythm: "normal", abnormalities: { qWaves: true, tWaveInversion: true } }, findings: "Pathological Q waves with T-wave inversion in the affected territory." },
  { id: "lad", label: "Left axis deviation", rate: [68, 90], params: { rhythm: "normal", abnormalities: { leftAxis: true, stDepression: true } }, findings: "Positive lead I, negative aVF. Look for LVH or a left anterior fascicular block." },
  { id: "rad", label: "Right axis deviation", rate: [72, 98], params: { rhythm: "normal", abnormalities: { rightAxis: true, stDepression: true } }, findings: "Negative lead I, positive aVF. Consider right heart strain." },
]

function randomBetween([min, max]: [number, number]) {
  return Math.round(min + Math.random() * (max - min))
}

export function buildPattern(pattern: Pattern): ECGWaveformParams {
  return { ...pattern.params, heartRate: randomBetween(pattern.rate), duration: 10, sampleRate: 500 }
}

export function EcgShowcase({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  const [pattern, setPattern] = useState<Pattern>(PATTERNS[1])
  const [params, setParams] = useState<ECGWaveformParams | null>(null)
  const [count, setCount] = useState(1)
  const [revealed, setRevealed] = useState(false)

  // Generate on the client only (the engine adds tiny random noise, which must not differ between server and client).
  useEffect(() => { setParams(buildPattern(PATTERNS[1])) }, [])

  const generate = useCallback((next?: Pattern) => {
    const chosen = next || PATTERNS[Math.floor(Math.random() * PATTERNS.length)]
    setPattern(chosen)
    setParams(buildPattern(chosen))
    setCount((value) => value + 1)
    setRevealed(Boolean(next))
  }, [])

  const text = dark ? "#fff" : "#0E0F12"
  const muted = dark ? "rgba(255,255,255,0.55)" : "#6B6A65"
  const chipBorder = dark ? "rgba(255,255,255,0.14)" : "#E6E8EC"

  return (
    <div>
      <div className={compact ? "hidden" : "flex flex-wrap items-center justify-between gap-3"} style={{ marginBottom: 14 }}>
        <div className="flex flex-wrap gap-2">
          {PATTERNS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => generate(item)}
              aria-pressed={revealed && pattern.id === item.id}
              className="rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition"
              style={{
                border: `1.5px solid ${revealed && pattern.id === item.id ? "#0066FF" : chipBorder}`,
                background: revealed && pattern.id === item.id ? "#0066FF" : "transparent",
                color: revealed && pattern.id === item.id ? "#fff" : muted,
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ borderRadius: 20, overflow: "hidden", background: "#fde2e4" }}>
        <div style={{ minHeight: 300, marginTop: -8 }}>
          {params ? <ECGDisplay params={params} fitToContainer /> : null}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" style={{ marginTop: 18 }}>
        <div style={{ minHeight: 44 }}>
          {revealed ? (
            <p style={{ margin: 0, fontSize: 15, color: text }}>
              <strong>{pattern.label}.</strong> <span style={{ color: muted }}>{pattern.findings}</span>
            </p>
          ) : compact ? null : (
            <p style={{ margin: 0, fontSize: 15, color: muted }}>What&apos;s your interpretation? Every tracing is generated fresh, so no two students see the same ECG.</p>
          )}
        </div>
        <div className="flex gap-2" style={{ flexShrink: 0 }}>
          {!revealed ? (
            <button type="button" onClick={() => setRevealed(true)} className="rounded-[9px] px-5 py-3 text-sm font-semibold transition" style={{ border: `1.5px solid ${dark ? "rgba(255,255,255,0.18)" : "#D8D5CC"}`, color: text, background: "transparent" }}>
              Reveal answer
            </button>
          ) : null}
          <button type="button" onClick={() => generate()} className="rounded-[9px] border-[1.5px] border-[#0047CC] bg-[#0066FF] px-5 py-3 text-sm font-semibold text-white shadow-[0_3px_0_#0047CC] transition hover:brightness-110 active:translate-y-[3px] active:shadow-none">
            {compact ? "New ECG" : "Generate a new ECG"}
          </button>
        </div>
      </div>
    </div>
  )
}
