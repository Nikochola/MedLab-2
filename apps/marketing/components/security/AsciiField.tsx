"use client"

// A quiet field of ASCII characters behind the Security hero. Slow interfering waves, with a faint
// ripple from the centre once a second, like a pulse. Light enough to read text over; it pauses when
// off screen or in a background tab, and stays still for people who prefer reduced motion.

import { useEffect, useRef } from "react"

const RAMP = " .,:;-=+*#"
const CELL_W = 11
const CELL_H = 18
const FPS = 20

export function AsciiField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let visible = true

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      if (width <= 0 || height <= 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = "13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      ctx.textBaseline = "top"
    }

    const draw = (time: number) => {
      if (width <= 0 || height <= 0) return
      const t = time / 1000
      ctx.clearRect(0, 0, width, height)
      const cols = Math.ceil(width / CELL_W)
      const rows = Math.ceil(height / CELL_H)
      const cx = cols / 2
      const cy = rows / 2
      // The ripple: a ring that travels outward once per beat and fades as it goes.
      const beat = (t % 1.1) / 1.1
      const ring = beat * Math.max(cols, rows) * 0.75
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const dx = (x - cx) * 0.55
          const dy = y - cy
          const dist = Math.sqrt(dx * dx + dy * dy)
          let v =
            Math.sin(x * 0.09 + t * 0.6) +
            Math.sin(y * 0.16 - t * 0.45) +
            Math.sin((x * 0.5 + y) * 0.07 + t * 0.3)
          v = (v + 3) / 6 // 0..1
          v += Math.max(0, 1 - Math.abs(dist - ring) / 2.2) * 0.45 * (1 - beat)
          const index = Math.min(RAMP.length - 1, Math.floor(v * v * RAMP.length))
          if (index === 0) continue
          const strong = index >= RAMP.length - 2
          ctx.fillStyle = strong ? "rgba(0, 102, 255, 0.6)" : `rgba(14, 15, 18, ${0.14 + index * 0.045})`
          ctx.fillText(RAMP[index], x * CELL_W, y * CELL_H)
        }
      }
    }

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      if (!visible || document.visibilityState !== "visible") return
      if (time - last < 1000 / FPS) return
      last = time
      draw(time)
    }

    resize()
    const observer = new ResizeObserver(() => {
      resize()
      if (still) draw(4000)
    })
    observer.observe(canvas)
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    io.observe(canvas)

    if (still) draw(4000)
    else frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={`block h-full w-full ${className}`} />
}
