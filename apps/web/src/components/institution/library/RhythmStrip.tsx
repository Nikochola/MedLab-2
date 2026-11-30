// Server-rendered lead II rhythm strip for a curriculum unit, drawn with the same
// waveform engine students practise on. Output is a small static SVG (no client JS).

import { generateECGWaveform, type ECGWaveformParams } from "@medlab/ecg"

const WIDTH = 240
const HEIGHT = 64
const SECONDS = 3.2

function stripPath(params: ECGWaveformParams) {
  const points = generateECGWaveform("II", { ...params, duration: 10, sampleRate: 250 })
  const start = 1 // skip the first second so the strip starts mid-rhythm
  const visible = points.filter((point) => point.x >= start && point.x < start + SECONDS)
  const step = Math.max(1, Math.floor(visible.length / 320))
  let d = ""
  for (let i = 0; i < visible.length; i += step) {
    const x = ((visible[i].x - start) / SECONDS) * WIDTH
    const y = HEIGHT * 0.58 - visible[i].y * 26
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${Math.min(HEIGHT - 2, Math.max(2, y)).toFixed(1)}`
  }
  return d
}

export function RhythmStrip({ params, label }: { params: ECGWaveformParams; label: string }) {
  const minor = Array.from({ length: Math.ceil(WIDTH / 6) }, (_, i) => i * 6)
  const major = Array.from({ length: Math.ceil(WIDTH / 30) }, (_, i) => i * 30)
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-full w-full" role="img" aria-label={label} preserveAspectRatio="none">
      <rect width={WIDTH} height={HEIGHT} fill="#FDE8EB" />
      {minor.map((x) => <line key={`v${x}`} x1={x} x2={x} y1={0} y2={HEIGHT} stroke="#F7CCD3" strokeWidth={0.4} />)}
      {[6, 12, 18, 24, 30, 36, 42, 48, 54, 60].map((y) => <line key={`h${y}`} x1={0} x2={WIDTH} y1={y} y2={y} stroke="#F7CCD3" strokeWidth={0.4} />)}
      {major.map((x) => <line key={`V${x}`} x1={x} x2={x} y1={0} y2={HEIGHT} stroke="#F2A9B6" strokeWidth={0.7} />)}
      {[30, 60].map((y) => <line key={`H${y}`} x1={0} x2={WIDTH} y1={y} y2={y} stroke="#F2A9B6" strokeWidth={0.7} />)}
      <path d={stripPath(params)} fill="none" stroke="#1A1A1A" strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
