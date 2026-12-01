"use client"

import { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from "react"
import { generateECGWaveform, ECGWaveformParams } from "./ECGWaveformGenerator"

interface ECGDisplayProps {
  params: ECGWaveformParams
  zoom?: number
  onZoomChange?: (zoom: number) => void
  fitToContainer?: boolean
  /** Cap on the canvas pixel ratio (default 2). Lower it when the display is shown scaled down. */
  maxPixelRatio?: number
}

export interface ECGDisplayHandle {
  getCanvas: () => HTMLCanvasElement | null
}

const SHEET_WIDTH = 1200
const ROW_HEIGHT = 140
const RHYTHM_HEIGHT = 160
const MARGIN_TOP = 15
const SHEET_HEIGHT = ROW_HEIGHT * 3 + RHYTHM_HEIGHT + MARGIN_TOP * 2 + 20

export const ECGDisplay = forwardRef<ECGDisplayHandle, ECGDisplayProps>(
function ECGDisplay({ params, zoom = 1, onZoomChange, fitToContainer = false, maxPixelRatio = 2 }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
  }))
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [containerWidth, setContainerWidth] = useState<number | null>(null)

  // Pan state
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const isDragging = useRef(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const panStart = useRef({ x: 0, y: 0 })

  // Reset pan when zoom resets to 1
  useEffect(() => {
    if (zoom <= 1) setPan({ x: 0, y: 0 })
  }, [zoom])

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (zoom <= 1) return
    isDragging.current = true
    dragStart.current = { x: e.clientX, y: e.clientY }
    panStart.current = { ...pan }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    e.preventDefault()
  }, [zoom, pan])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y
    setPan({ x: panStart.current.x + dx, y: panStart.current.y + dy })
  }, [])

  const handlePointerUp = useCallback(() => {
    isDragging.current = false
  }, [])

  const RHYTHM_LEAD = "II"

  useEffect(() => {
    if (!fitToContainer || !containerRef.current) return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const nextWidth = Math.floor(entry.contentRect.width)
      if (nextWidth > 0) {
        setContainerWidth(nextWidth)
      }
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [fitToContainer])

  useEffect(() => {
    const GRID = [
      ["I", "aVR", "V1", "V4"],
      ["II", "aVL", "V2", "V5"],
      ["III", "aVF", "V3", "V6"],
    ] as const

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, maxPixelRatio) : 1

    /* ------------------------------
       CANVAS SIZING
    ------------------------------ */
    // The sheet is always drawn at the same size and scaled as a whole when shown,
    // so it never re-flows or squishes when the window or container changes size.
    const totalWidth = SHEET_WIDTH
        const rowHeight = ROW_HEIGHT
    const rhythmHeight = RHYTHM_HEIGHT
    const marginTop = MARGIN_TOP

    const totalHeight = SHEET_HEIGHT

    canvas.width = totalWidth * dpr
    canvas.height = totalHeight * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    /* ------------------------------
       ECG PAPER BACKGROUND
    ------------------------------ */

    // Full pink background
    ctx.fillStyle = "#fde2e4"
    ctx.fillRect(0, 0, totalWidth, totalHeight)

    // 1 mm grid — small lines (5 px)
    ctx.strokeStyle = "#f8cdd2"
    ctx.lineWidth = 0.5
    for (let x = 0; x < totalWidth; x += 5) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, totalHeight)
      ctx.stroke()
    }
    for (let y = 0; y < totalHeight; y += 5) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(totalWidth, y)
      ctx.stroke()
    }

    // 5 mm grid — heavier lines (25 px)
    ctx.strokeStyle = "#f4a4b4"
    ctx.lineWidth = 1
    for (let x = 0; x < totalWidth; x += 25) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, totalHeight)
      ctx.stroke()
    }
    for (let y = 0; y < totalHeight; y += 25) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(totalWidth, y)
      ctx.stroke()
    }

    /* ------------------------------
       DRAW 12 SHORT LEADS (2.5 sec)
    ------------------------------ */

    // One 10-second recording; each column shows the next 2.5 s window of it, like a real 12-lead printout.
    const fullParams = { ...params, duration: 10 }

    // Every row is one continuous trace across the sheet, positioned by real time (2.5 s per column),
    // exactly like a printed 12-lead: no blank space between leads, and a short vertical
    // separator where the next lead starts.
    const pxPerSecond = totalWidth / 10
    GRID.forEach((row, rowIndex) => {
      const y0 = marginTop + rowIndex * rowHeight
      const midY = y0 + rowHeight / 2
      const scaleY = rowHeight * 0.33
      let last: { x: number; y: number } | null = null

      row.forEach((lead, colIndex) => {
        const start = colIndex * 2.5
        const end = start + 2.5
        // Include the sample on the boundary so this segment reaches the next one.
        const waveform = generateECGWaveform(lead, fullParams).filter((point) => point.x >= start && point.x <= end)
        if (!waveform.length) return

        ctx.save()
        ctx.beginPath()
        ctx.rect(0, y0, totalWidth, rowHeight)
        ctx.clip()
        ctx.strokeStyle = "#111"
        ctx.lineWidth = 1.2
        ctx.lineJoin = "round"
        ctx.beginPath()
        waveform.forEach((point, i) => {
          const x = Math.min(point.x, 10) * pxPerSecond
          const y = midY - point.y * scaleY
          // Join the previous lead's last point to this lead's first: the lead-change step.
          if (i === 0) {
            if (last) {
              ctx.moveTo(last.x, last.y)
              ctx.lineTo(x, y)
            } else ctx.moveTo(x, y)
          } else ctx.lineTo(x, y)
        })
        ctx.stroke()

        if (colIndex > 0) {
          const xs = start * pxPerSecond
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.moveTo(xs, midY - 10)
          ctx.lineTo(xs, midY + 10)
          ctx.stroke()
        }
        ctx.restore()

        const tail = waveform[waveform.length - 1]
        last = { x: Math.min(tail.x, 10) * pxPerSecond, y: midY - tail.y * scaleY }

        ctx.fillStyle = "#111"
        ctx.font = "bold 16px monospace"
        ctx.fillText(lead, start * pxPerSecond + 10, y0 + 18)
      })
    })

    /* ------------------------------
       LONG RHYTHM STRIP (10 sec)
    ------------------------------ */

    const longParams = { ...params, duration: 10 }
    const rhythmWaveform = generateECGWaveform(RHYTHM_LEAD, longParams)

    const rhythmY = marginTop + rowHeight * 3 + 20

    drawLeadStrip(
      ctx,
      rhythmWaveform,
      0,
      rhythmY,
      totalWidth,
      rhythmHeight,
      RHYTHM_LEAD
    )

    /* ------------------------------
       MEDLAB WATERMARK
    ------------------------------ */
    const logo = new Image()
    logo.src = "/images/logo_black.svg"
    logo.onload = () => {
      ctx.save()
      ctx.globalAlpha = 0.08
      const logoH = 18
      const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH
      ctx.drawImage(logo, totalWidth - logoW - 12, totalHeight - logoH - 10, logoW, logoH)
      ctx.restore()
    }
  }, [params, maxPixelRatio])

  // Shown width: the container (or window) width, never wider than the sheet; height keeps the sheet's proportions.
  const availableWidth = fitToContainer
    ? containerWidth
    : typeof window !== "undefined" ? window.innerWidth - 60 : SHEET_WIDTH
  const shownWidth = Math.min(SHEET_WIDTH, availableWidth ?? SHEET_WIDTH)
  const shownHeight = (shownWidth / SHEET_WIDTH) * SHEET_HEIGHT

  return (
    <div
      ref={containerRef}
      className="relative mt-4 flex w-full justify-center overflow-hidden"
      style={{ cursor: zoom > 1 ? (isDragging.current ? "grabbing" : "grab") : "default" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: `${shownWidth * zoom}px`,
          height: `${shownHeight * zoom}px`,
          flexShrink: 0,
          visibility: fitToContainer && containerWidth === null ? "hidden" : undefined,
          transform: zoom > 1 ? `translate(${pan.x}px, ${pan.y}px)` : undefined,
          transition: isDragging.current ? "none" : "transform 0.1s ease-out",
        }}
      />
    </div>
  )
})

/* ---------------------------------------------------------------
   DRAW A SINGLE LEAD STRIP IN A RECTANGLE
---------------------------------------------------------------- */

function drawLeadStrip(
  ctx: CanvasRenderingContext2D,
  waveform: { x: number; y: number }[],
  x0: number,
  y0: number,
  width: number,
  height: number,
  label: string
) {
  const midY = y0 + height / 2
  const scaleY = height * 0.33 // waveform amplitude scaling
  const n = waveform.length

  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, width, height)
  ctx.clip()

  ctx.strokeStyle = "#111"
  ctx.lineWidth = 1.2
  ctx.beginPath()

  const startTime = waveform[0].x
  const endTime = waveform[waveform.length - 1].x
  const duration = endTime - startTime

  for (let i = 0; i < n; i++) {
    const t = waveform[i].x - startTime
    const x = x0 + (t / duration) * width
    const y = midY - waveform[i].y * scaleY

    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }

  ctx.stroke()
  ctx.restore()

  // Label for the lead
  ctx.fillStyle = "#111"
  ctx.font = "bold 16px monospace"
  ctx.fillText(label, x0 + 10, y0 + 18)
}
