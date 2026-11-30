"use client"

// Drag the PR, QRS and QT intervals and watch the lead II strip redraw. The tracing comes from the
// real engine (@medlab/ecg), and the brackets mark one beat's intervals exactly where the engine put them.

import { useEffect, useMemo, useRef, useState } from "react"
import { generateECGWaveform, resolveIntervals, type ECGWaveformParams } from "@medlab/ecg"

const HEART_RATE = 60 // at 60 bpm the QTc equals the QT, which keeps the readout simple
const SAMPLE_RATE = 500
const WINDOW = [2.2, 5.4] as const // seconds of the 10 s strip shown
const HEIGHT = 240

type Key = "prInterval" | "qrsDuration" | "qtInterval"

const SLIDERS: { key: Key; label: string; min: number; max: number; normal: [number, number]; normalText: string; flag: string }[] = [
  { key: "prInterval", label: "PR interval", min: 100, max: 360, normal: [120, 200], normalText: "Normal 120–200 ms", flag: "First-degree AV block" },
  { key: "qrsDuration", label: "QRS duration", min: 70, max: 180, normal: [70, 119], normalText: "Normal under 120 ms", flag: "Wide QRS" },
  { key: "qtInterval", label: "QT interval", min: 320, max: 600, normal: [320, 460], normalText: "Normal up to 460 ms at this rate", flag: "Long QT" },
]

export function IntervalLab() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [values, setValues] = useState<Record<Key, number>>({ prInterval: 160, qrsDuration: 90, qtInterval: 400 })

  const params: ECGWaveformParams = useMemo(
    () => ({ heartRate: HEART_RATE, rhythm: "normal", ...values, duration: 10, sampleRate: SAMPLE_RATE }),
    [values],
  )
  const intervals = resolveIntervals(params)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const draw = () => {
      const width = canvas.clientWidth
      if (width <= 0) return // a zero-width canvas (e.g. mid page change) would make the grid step 0 and loop forever
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(HEIGHT * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const [from, to] = WINDOW
      const pxPerSec = width / (to - from)
      const toX = (t: number) => (t - from) * pxPerSec
      const baseline = HEIGHT * 0.5
      const toY = (v: number) => baseline - v * HEIGHT * 0.32

      // ECG paper, 25 mm/s: one small square is 40 ms.
      const small = pxPerSec * 0.04
      ctx.fillStyle = "#FDE8EB"
      ctx.fillRect(0, 0, width, HEIGHT)
      for (const [step, color, line] of [[small, "#F8CFD6", 0.5], [small * 5, "#F2B0BC", 1]] as const) {
        ctx.strokeStyle = color
        ctx.lineWidth = line
        ctx.beginPath()
        for (let x = 0; x < width; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT) }
        for (let y = HEIGHT; y > 0; y -= step) { ctx.moveTo(0, y); ctx.lineTo(width, y) }
        ctx.stroke()
      }

      const points = generateECGWaveform("II", params).filter((p) => p.x >= from && p.x <= to)
      ctx.strokeStyle = "#16181D"
      ctx.lineWidth = 1.8
      ctx.lineJoin = "round"
      ctx.beginPath()
      points.forEach((p, i) => (i ? ctx.lineTo(toX(p.x), toY(p.y)) : ctx.moveTo(toX(p.x), toY(p.y))))
      ctx.stroke()

      // Find the R peak nearest the middle of the window, then place that beat's intervals.
      const mid = (from + to) / 2
      let peak = points[0]
      for (const p of points) if (Math.abs(p.x - mid) < 0.55 && p.y > peak.y) peak = p
      const qrs = intervals.qrsMs / 1000
      const onset = peak.x - qrs * (intervals.qrsMs >= 120 ? 0.4 : 0.42)
      const brackets: { label: string; start: number; end: number; row: number }[] = [
        { label: "PR", start: onset - intervals.prMs / 1000, end: onset, row: 0 },
        { label: "QRS", start: onset, end: onset + qrs, row: 1 },
        { label: "QT", start: onset, end: onset + intervals.qtMs / 1000, row: 2 },
      ]
      ctx.font = "600 12px 'Instrument Sans', system-ui, sans-serif"
      ctx.textBaseline = "middle"
      for (const b of brackets) {
        const y = HEIGHT * 0.73 + b.row * 20
        const x1 = toX(b.start)
        const x2 = toX(b.end)
        ctx.strokeStyle = "#0066FF"
        ctx.fillStyle = "#0066FF"
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(x1, y - 5); ctx.lineTo(x1, y + 5)
        ctx.moveTo(x2, y - 5); ctx.lineTo(x2, y + 5)
        ctx.moveTo(x1, y); ctx.lineTo(x2, y)
        ctx.stroke()
        ctx.fillText(b.label, x2 + 8, y)
      }
    }

    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [params, intervals.prMs, intervals.qrsMs, intervals.qtMs])

  const shown: Record<Key, number> = { prInterval: intervals.prMs, qrsDuration: intervals.qrsMs, qtInterval: intervals.qtMs }

  return (
    <div>
      <div className="overflow-hidden rounded-[20px]">
        <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label={`Lead II at ${HEART_RATE} bpm. PR ${intervals.prMs} ms, QRS ${intervals.qrsMs} ms, QT ${intervals.qtMs} ms.`} role="img" />
      </div>
      <style>{`
        .interval-range { -webkit-appearance: none; appearance: none; background: transparent; height: 28px; margin: 0; cursor: pointer; }
        .interval-range:focus { outline: none; }
        .interval-range::-webkit-slider-runnable-track { height: 6px; border-radius: 999px; background: var(--track); }
        .interval-range::-moz-range-track { height: 6px; border-radius: 999px; background: var(--track); }
        .interval-range::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; margin-top: -8px; border-radius: 999px; background: #fff; border: 2px solid var(--thumb); box-shadow: 0 1px 3px rgba(14,15,18,0.18); transition: transform 0.15s ease, border-color 0.2s ease; }
        .interval-range::-moz-range-thumb { width: 18px; height: 18px; border-radius: 999px; background: #fff; border: 2px solid var(--thumb); box-shadow: 0 1px 3px rgba(14,15,18,0.18); }
        .interval-range:active::-webkit-slider-thumb { transform: scale(1.12); }
        .interval-range:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 4px rgba(0,102,255,0.25); }
        .interval-range:focus-visible::-moz-range-thumb { box-shadow: 0 0 0 4px rgba(0,102,255,0.25); }
      `}</style>
      <div className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-12">
        {SLIDERS.map((slider) => {
          const value = shown[slider.key]
          const abnormal = value < slider.normal[0] || value > slider.normal[1]
          const pct = (n: number) => ((Math.min(Math.max(n, slider.min), slider.max) - slider.min) / (slider.max - slider.min)) * 100
          const lo = pct(slider.normal[0])
          const hi = pct(slider.normal[1] + (slider.key === "qrsDuration" ? 1 : 0))
          // Grey track with the normal range shaded in blue.
          const track = `linear-gradient(90deg, #E9ECF1 ${lo}%, #CFE0FF ${lo}%, #CFE0FF ${hi}%, #E9ECF1 ${hi}%)`
          return (
            <label key={slider.key} className="block">
              <span className="block text-[14px] font-medium text-[#6B6A65]">{slider.label}</span>
              <span className={`mt-1 block text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums transition-colors ${abnormal ? "text-[#C2264B]" : "text-[#0E0F12]"}`}>
                {value}<span className="ml-1 text-[16px] font-semibold tracking-normal text-[#6B6A65]">ms</span>
              </span>
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={10}
                value={values[slider.key]}
                onChange={(event) => setValues((current) => ({ ...current, [slider.key]: Number(event.target.value) }))}
                className="interval-range mt-4 block w-full"
                style={{ ["--track" as string]: track, ["--thumb" as string]: abnormal ? "#C2264B" : "#0066FF" }}
              />
              <span className={`mt-2 block text-[14px] ${abnormal ? "font-semibold text-[#C2264B]" : "text-[#6B6A65]"}`}>
                {abnormal ? (value < slider.normal[0] ? "Short PR" : slider.flag) : slider.normalText}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
