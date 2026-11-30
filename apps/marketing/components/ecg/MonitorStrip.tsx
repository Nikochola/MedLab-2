"use client"

// A bedside-monitor style lead II sweep, drawn live by RhythmLab (@medlab/ecg).
// The trace is written left to right with an erase gap ahead of the cursor, and the
// rhythm changes every few seconds. With reduced motion it renders one static strip.

import { useEffect, useRef, useState } from "react"
import { generateECGWaveform, type ECGWaveformParams } from "@medlab/ecg"

type Rhythm = { name: string; params: ECGWaveformParams }

const RHYTHMS: Rhythm[] = [
  { name: "Sinus rhythm", params: { heartRate: 72, rhythm: "normal" } },
  { name: "Atrial fibrillation", params: { heartRate: 118, rhythm: "afib" } },
  { name: "Anterior STEMI", params: { heartRate: 94, abnormalities: { stElevation: true } } },
  { name: "Complete heart block", params: { heartRate: 38, avBlock: "complete" } },
  { name: "First-degree AV block", params: { heartRate: 64, avBlock: "first", prInterval: 300 } },
  { name: "Narrow-complex tachycardia", params: { heartRate: 168, rhythm: "tachycardia" } },
]

const SECONDS_ACROSS = 6
const RHYTHM_SECONDS = 7
const SAMPLE_RATE = 250

function samplesFor(rhythm: Rhythm) {
  return generateECGWaveform("II", { ...rhythm.params, duration: 10, sampleRate: SAMPLE_RATE }).map((point) => point.y)
}

/** `fixed` shows one rhythm (by name) instead of cycling through all of them. */
export function MonitorStrip({ height = 220, fixed }: { height?: number; fixed?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fixedIndex = fixed ? Math.max(0, RHYTHMS.findIndex((rhythm) => rhythm.name === fixed)) : null
  const [label, setLabel] = useState(RHYTHMS[fixedIndex ?? 0])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const cache = new Map<number, number[]>()
    const getSamples = (index: number) => {
      if (!cache.has(index)) cache.set(index, samplesFor(RHYTHMS[index]))
      return cache.get(index)!
    }

    let width = 0
    let dpr = 1
    let ys: Float32Array = new Float32Array(0)
    let cursor = 0
    let rhythmIndex = fixedIndex ?? 0
    let rhythmTime = 0
    let sampleTime = 1 // seconds into the generated strip
    let last = 0
    let frame = 0

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const next = new Float32Array(Math.max(1, Math.ceil(width)))
      next.fill(Number.NaN)
      ys = next
      cursor = 0
      if (reduceMotion) fillStatic()
      draw()
    }

    const toY = (value: number) => height * 0.6 - value * (height * 0.34)

    const fillStatic = () => {
      const samples = getSamples(rhythmIndex)
      const pps = width / SECONDS_ACROSS
      for (let x = 0; x < ys.length; x++) {
        const index = Math.floor((1 + x / pps) * SAMPLE_RATE) % samples.length
        ys[x] = samples[index]
      }
    }

    const drawGrid = () => {
      if (width <= 0) return // a zero-width strip (e.g. mid page change) would make the grid step 0 and loop forever
      ctx.fillStyle = "#FDE8EB"
      ctx.fillRect(0, 0, width, height)
      const small = width / SECONDS_ACROSS / 25 // 1 mm at 25 mm/s
      ctx.lineWidth = 0.5
      ctx.strokeStyle = "#F8CFD6"
      ctx.beginPath()
      for (let x = 0; x < width; x += small) { ctx.moveTo(x, 0); ctx.lineTo(x, height) }
      for (let y = height; y > 0; y -= small) { ctx.moveTo(0, y); ctx.lineTo(width, y) }
      ctx.stroke()
      ctx.lineWidth = 1
      ctx.strokeStyle = "#F2B0BC"
      ctx.beginPath()
      for (let x = 0; x < width; x += small * 5) { ctx.moveTo(x, 0); ctx.lineTo(x, height) }
      for (let y = height; y > 0; y -= small * 5) { ctx.moveTo(0, y); ctx.lineTo(width, y) }
      ctx.stroke()
    }

    const draw = () => {
      if (width <= 0) return
      drawGrid()
      ctx.lineWidth = 1.8
      ctx.lineJoin = "round"
      ctx.strokeStyle = "#16181D"
      ctx.beginPath()
      let pen = false
      const gapStart = cursor
      const gapEnd = cursor + 28
      for (let x = 0; x < ys.length; x++) {
        const inGap = !reduceMotion && x >= gapStart && x < gapEnd
        const value = ys[x]
        if (inGap || Number.isNaN(value)) { pen = false; continue }
        const y = toY(value)
        if (pen) ctx.lineTo(x, y)
        else { ctx.moveTo(x, y); pen = true }
      }
      ctx.stroke()
      if (!reduceMotion) {
        const head = ys[Math.max(0, cursor - 1)]
        if (!Number.isNaN(head)) {
          ctx.fillStyle = "#0066FF"
          ctx.beginPath()
          ctx.arc(Math.max(0, cursor - 1), toY(head), 3.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const tick = (now: number) => {
      if (width <= 0) { frame = requestAnimationFrame(tick); return }
      if (!last) last = now
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const pps = width / SECONDS_ACROSS
      const samples = getSamples(rhythmIndex)
      const steps = Math.max(1, Math.round(dt * pps))
      for (let i = 0; i < steps; i++) {
        sampleTime += 1 / pps
        if (sampleTime > 9.5) sampleTime = 1
        ys[cursor] = samples[Math.floor(sampleTime * SAMPLE_RATE) % samples.length]
        cursor = (cursor + 1) % ys.length
      }
      rhythmTime += dt
      if (fixedIndex === null && rhythmTime > RHYTHM_SECONDS) {
        rhythmTime = 0
        rhythmIndex = (rhythmIndex + 1) % RHYTHMS.length
        setLabel(RHYTHMS[rhythmIndex])
      }
      draw()
      frame = requestAnimationFrame(tick)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    // Only animate while visible.
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting && !reduceMotion) { last = 0; frame = requestAnimationFrame(tick) }
    })
    visibility.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      visibility.disconnect()
    }
  }, [height, fixedIndex])

  return (
    <figure className="relative m-0" aria-label="RhythmLab drawing a live lead II rhythm strip">
      <canvas ref={canvasRef} className="block w-full" style={{ height }} />
      <figcaption className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-[8px] bg-[#FDE8EB]/90 px-3 py-1.5 sm:left-5 sm:top-4">
        <span className="text-[13px] font-bold text-[#16181D]">II</span>
        <span className="text-[15px] font-semibold text-[#16181D]" aria-live="polite">{label.name}</span>
        <span className="text-[13px] font-medium tabular-nums text-[#6B4A52]">{label.params.heartRate} bpm</span>
      </figcaption>
    </figure>
  )
}
