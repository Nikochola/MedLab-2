"use client"

// The RhythmLab hero: the clinical monitor mockup with a live 12-lead drawn onto its screen by the
// real engine (@medlab/ecg). It cycles through patterns on its own, crossfading between tracings,
// with a caption below naming what is on screen. Each tracing is generated fresh on the client.
// Until the first one is ready, the mockup's own printed tracing shows.
//
// Two canvases are reused for the whole visit: the next tracing is drawn into the hidden one, which
// then fades in on top. Creating a new full-size canvas for every tracing exhausted graphics memory.

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ECGDisplay, type ECGWaveformParams } from "@medlab/ecg"
import { PATTERNS, buildPattern, type Pattern } from "./EcgShowcase"

// Where the screen sits inside the mockup image (1971 x 1098), as a share of the image.
const SCREEN = { left: 104 / 1971, top: 92 / 1098, width: 1558 / 1971, height: 878 / 1098 }
// The engine draws a 12-lead at 1200 px wide; we render it at that size and scale it onto the screen.
const RENDER_W = 1200
const RENDER_H = Math.round(RENDER_W / ((SCREEN.width * 1971) / (SCREEN.height * 1098)))

const HOLD_MS = 5500 // time each tracing stays on screen
const FADE_MS = 700

// Normal first, then the rest in a sequence that alternates calm and dramatic tracings.
const ORDER = ["nsr", "stemi", "af", "brady", "svt", "old-mi", "lad", "rad"]
const SEQUENCE = ORDER.map((id) => PATTERNS.find((pattern) => pattern.id === id)!).filter(Boolean)

const PAPER = {
  backgroundColor: "#fde2e4",
  backgroundImage:
    "linear-gradient(#f4a4b4 1px, transparent 1px), linear-gradient(90deg, #f4a4b4 1px, transparent 1px), linear-gradient(#f8cdd2 0.5px, transparent 0.5px), linear-gradient(90deg, #f8cdd2 0.5px, transparent 0.5px)",
  backgroundSize: "25px 25px, 25px 25px, 5px 5px, 5px 5px",
}

type State = {
  layers: [ECGWaveformParams | null, ECGWaveformParams | null]
  top: 0 | 1 // the layer currently shown on top
  step: number // increments on every new tracing; restarts the fade
  pattern: Pattern | null
}

export function RhythmLabMonitor() {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const screenRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(0)
  const [pixelRatio, setPixelRatio] = useState(1)
  const [state, setState] = useState<State>({ layers: [null, null], top: 1, step: 0, pattern: null })

  // Measure the screen. Re-measure on resize, and retry on the next frame if layout is not ready yet
  // (after a client-side page change the element can briefly report zero width).
  useLayoutEffect(() => {
    const screen = screenRef.current
    if (!screen) return
    let frame = 0
    const measure = () => {
      const width = screen.getBoundingClientRect().width
      if (!width) { frame = requestAnimationFrame(measure); return }
      const next = width / RENDER_W
      setScale(next)
      // Draw at the resolution the scaled-down screen actually needs, not at full retina size.
      setPixelRatio(Math.min(2, Math.max(1, Math.ceil(next * (window.devicePixelRatio || 1) * 4) / 4)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(screen)
    window.addEventListener("resize", measure)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  useEffect(() => {
    let index = 0
    let onScreen = true
    const show = () => {
      const pattern = SEQUENCE[index % SEQUENCE.length]
      index++
      setState((current) => {
        const target = current.top === 0 ? 1 : 0 // draw into the hidden layer, then bring it to the top
        const layers = [...current.layers] as State["layers"]
        layers[target] = buildPattern(pattern)
        return { layers, top: target, step: current.step + 1, pattern }
      })
    }
    show()

    const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting })
    if (rootRef.current) visibility.observe(rootRef.current)
    const timer = setInterval(() => {
      if (onScreen && document.visibilityState === "visible") show()
    }, HOLD_MS)
    return () => {
      clearInterval(timer)
      visibility.disconnect()
    }
  }, [])

  // Alternating between two identical keyframes restarts the fade without remounting the canvas.
  const fade = `${state.step % 2 ? "rl-fade-a" : "rl-fade-b"} ${FADE_MS}ms ease both`

  return (
    <div ref={rootRef}>
      <style>{`
        @keyframes rl-fade-a { from { opacity: 0 } to { opacity: 1 } }
        @keyframes rl-fade-b { from { opacity: 0 } to { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .rl-layer, .rl-caption { animation: none !important } }
      `}</style>

      <div className="relative mx-auto w-full max-w-[1100px]">
        <img
          src="/images/product/rhythmlab-monitor.webp"
          alt="A RhythmLab 12-lead ECG shown on a clinical monitor"
          width={1971}
          height={1098}
          className="block h-auto w-full"
        />
        <div
          ref={screenRef}
          className="absolute overflow-hidden"
          style={{ left: `${SCREEN.left * 100}%`, top: `${SCREEN.top * 100}%`, width: `${SCREEN.width * 100}%`, height: `${SCREEN.height * 100}%` }}
        >
          {scale
            ? state.layers.map((params, layer) =>
                params ? (
                  <div
                    key={layer}
                    className="rl-layer absolute left-0 top-0 origin-top-left"
                    style={{
                      width: RENDER_W,
                      height: RENDER_H,
                      transform: `scale(${scale})`,
                      zIndex: layer === state.top ? 2 : 1,
                      animation: layer === state.top ? fade : "none",
                      ...PAPER,
                    }}
                  >
                    <div className="-mt-4"><ECGDisplay params={params} fitToContainer maxPixelRatio={pixelRatio} /></div>
                  </div>
                ) : null,
              )
            : null}
        </div>
      </div>

      <div className="mx-auto mt-10 min-h-[120px] max-w-[640px] px-2 text-center md:mt-12" aria-live="polite">
        {state.pattern ? (
          <div className="rl-caption" style={{ animation: fade }}>
            <p className="m-0 text-[clamp(22px,2.4vw,28px)] font-bold tracking-[-0.03em]">{state.pattern.label}</p>
            <p className="m-0 mt-2 text-[17px] leading-[1.55] text-[#6B6A65] md:text-[18px]">{state.pattern.findings}</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
