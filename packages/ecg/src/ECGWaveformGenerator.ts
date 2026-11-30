// MedLab ECG waveform model.
//
// Builds a 12-lead ECG in absolute time (seconds, ~mV), so clinical intervals are real:
// the PR interval, QRS duration and QT interval passed in params are what appears on the
// paper. Rhythm, AV conduction, axis and ST/Q/T abnormalities are all modelled per lead.

export type AVBlock = "first" | "mobitz1" | "mobitz2" | "complete"

export interface ECGWaveformParams {
  heartRate?: number // ventricular rate, bpm
  rhythm?: "normal" | "afib" | "bradycardia" | "tachycardia"
  duration?: number // seconds
  sampleRate?: number // samples per second
  /** PR interval in ms (P onset → QRS onset). Default 160 (280 for first-degree block). */
  prInterval?: number
  /** QRS duration in ms. Default 90 (140 for a complete-block escape rhythm). */
  qrsDuration?: number
  /** QT interval in ms (QRS onset → T end). Default: QTc 410 ms corrected for rate (Bazett). */
  qtInterval?: number
  /** AV conduction disturbance. */
  avBlock?: AVBlock
  abnormalities?: {
    stElevation?: boolean
    stDepression?: boolean
    qWaves?: boolean
    tWaveInversion?: boolean
    leftAxis?: boolean
    rightAxis?: boolean
  }
}

export interface WaveformPoint {
  x: number // time in seconds
  y: number // amplitude, ~mV
}

export type LeadName = "I" | "II" | "III" | "aVR" | "aVL" | "aVF" | "V1" | "V2" | "V3" | "V4" | "V5" | "V6"

const LEADS: LeadName[] = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"]

/* ---------- 1. Resolved intervals ---------- */

export interface ResolvedIntervals {
  heartRate: number
  prMs: number
  qrsMs: number
  qtMs: number
  qtcMs: number
}

/** The intervals the generator will actually draw for these params. */
export function resolveIntervals(params: ECGWaveformParams = {}): ResolvedIntervals {
  const heartRate = clamp(params.heartRate ?? 75, 20, 250)
  const rr = 60 / heartRate
  const complete = params.avBlock === "complete"
  const prMs = clamp(params.prInterval ?? (params.avBlock === "first" ? 280 : 160), 80, 400)
  const qrsMs = clamp(params.qrsDuration ?? (complete ? 140 : 90), 60, 200)
  const defaultQt = 410 * Math.sqrt(rr)
  // The QT cannot run into the next beat.
  const qtMs = clamp(params.qtInterval ?? defaultQt, qrsMs + 120, Math.max(qrsMs + 140, rr * 1000 * 0.92))
  const qtcMs = qtMs / Math.sqrt(rr)
  return { heartRate, prMs: Math.round(prMs), qrsMs: Math.round(qrsMs), qtMs: Math.round(qtMs), qtcMs: Math.round(qtcMs) }
}

/* ---------- 2. Helpers ---------- */

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function gauss(t: number, center: number, sigma: number) {
  const z = (t - center) / sigma
  return Math.exp(-z * z)
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

// Small deterministic PRNG so every lead of one ECG shares the same beats (and server/client agree).
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(text: string) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/* ---------- 3. Beat timeline ---------- */

type Beat = {
  pOnset: number | null // seconds, null when there is no P wave
  qrsOnset: number | null // seconds, null when the P wave is not conducted
}

function buildTimeline(params: ECGWaveformParams, intervals: ResolvedIntervals, duration: number, rand: () => number): Beat[] {
  const beats: Beat[] = []
  const rr = 60 / intervals.heartRate
  const pr = intervals.prMs / 1000
  const start = -1.5 // begin before t=0 so the strip starts mid-rhythm

  if (params.rhythm === "afib") {
    let t = start
    while (t < duration + 1) {
      beats.push({ pOnset: null, qrsOnset: t })
      t += rr * (0.62 + rand() * 0.76) // irregularly irregular
    }
    return beats
  }

  if (params.avBlock === "complete") {
    // Atria and ventricles beat independently.
    const atrialRr = 60 / 78
    for (let t = start + rand() * atrialRr; t < duration + 1; t += atrialRr) beats.push({ pOnset: t, qrsOnset: null })
    for (let t = start + rand() * rr; t < duration + 1; t += rr) beats.push({ pOnset: null, qrsOnset: t })
    return beats
  }

  if (params.avBlock === "mobitz1") {
    // PR lengthens over a 4:3 cycle, then a P wave is dropped. Atrial rate is fixed.
    const atrialRr = (rr * 3) / 4
    let index = 0
    for (let t = start; t < duration + 1; t += atrialRr, index++) {
      const position = index % 4
      if (position === 3) beats.push({ pOnset: t, qrsOnset: null })
      else beats.push({ pOnset: t, qrsOnset: t + pr + position * 0.08 })
    }
    return beats
  }

  if (params.avBlock === "mobitz2") {
    // Constant PR; every third P wave is not conducted.
    const atrialRr = (rr * 2) / 3
    let index = 0
    for (let t = start; t < duration + 1; t += atrialRr, index++) {
      beats.push({ pOnset: t, qrsOnset: index % 3 === 2 ? null : t + pr })
    }
    return beats
  }

  for (let t = start; t < duration + 1; t += rr * (1 + (rand() - 0.5) * 0.03)) {
    beats.push({ pOnset: t, qrsOnset: t + pr })
  }
  return beats
}

/* ---------- 4. Per-lead morphology ---------- */

const LIMB_ANGLE: Partial<Record<LeadName, number>> = { I: 0, II: 60, III: 120, aVR: -150, aVL: -30, aVF: 90 }

// Precordial R and S amplitudes (mV): normal R-wave progression.
const PRECORDIAL: Partial<Record<LeadName, { r: number; s: number; t: number; p: number }>> = {
  V1: { r: 0.25, s: 1.05, t: 0.08, p: 0.08 },
  V2: { r: 0.45, s: 1.25, t: 0.35, p: 0.1 },
  V3: { r: 0.8, s: 0.8, t: 0.42, p: 0.1 },
  V4: { r: 1.25, s: 0.45, t: 0.4, p: 0.1 },
  V5: { r: 1.3, s: 0.22, t: 0.34, p: 0.1 },
  V6: { r: 1.05, s: 0.12, t: 0.28, p: 0.1 },
}

type LeadMorphology = {
  p: number // P amplitude
  q: number // Q depth (positive = downward)
  r: number // R height
  s: number // S depth
  t: number // T amplitude (negative = inverted)
  st: number // ST shift (mV)
}

function leadMorphology(lead: LeadName, params: ECGWaveformParams): LeadMorphology {
  const a = params.abnormalities || {}
  const axis = a.leftAxis ? -45 : a.rightAxis ? 120 : 55
  let m: LeadMorphology

  const angle = LIMB_ANGLE[lead]
  if (angle !== undefined) {
    const projection = Math.cos(((axis - angle) * Math.PI) / 180)
    const pProjection = Math.cos(((60 - angle) * Math.PI) / 180)
    const tProjection = Math.cos(((45 - angle) * Math.PI) / 180)
    m = {
      p: 0.15 * pProjection,
      q: projection > 0.4 ? 0.06 : 0,
      r: 0.12 + 1.15 * Math.max(projection, 0),
      s: 0.1 + 1.0 * Math.max(-projection, 0),
      t: 0.3 * tProjection,
      st: 0,
    }
  } else {
    const p = PRECORDIAL[lead]!
    m = { p: p.p, q: lead === "V5" || lead === "V6" ? 0.08 : 0, r: p.r, s: p.s, t: p.t, st: 0 }
    // Axis deviation hints at ventricular hypertrophy patterns in the chest leads.
    if (a.rightAxis && (lead === "V1" || lead === "V2")) { m.r += 0.6; m.s *= 0.5 }
    if (a.leftAxis && (lead === "V5" || lead === "V6")) m.r += 0.5
  }

  // Inferior territory: pathological Q waves and T-wave inversion (prior inferior MI).
  const inferior = lead === "II" || lead === "III" || lead === "aVF"
  if (a.qWaves && inferior) { m.q = 0.4; m.r *= 0.55 }
  if (a.tWaveInversion && (inferior || lead === "V1" || lead === "V2" || lead === "V3")) m.t = -Math.max(Math.abs(m.t), 0.2)

  // Anterolateral STEMI with reciprocal inferior depression.
  if (a.stElevation) {
    const elevation: Partial<Record<LeadName, number>> = { V1: 0.15, V2: 0.35, V3: 0.38, V4: 0.3, V5: 0.15, I: 0.12, aVL: 0.15 }
    const reciprocal: Partial<Record<LeadName, number>> = { II: -0.08, III: -0.15, aVF: -0.12 }
    const shift = elevation[lead] ?? reciprocal[lead] ?? 0
    m.st += shift
    if (shift > 0.2) m.t = Math.max(m.t, 0.2) + shift * 0.9 // hyperacute T waves
  }

  // Subendocardial ischaemia pattern: lateral and inferior depression, aVR elevation.
  if (a.stDepression) {
    const depression: Partial<Record<LeadName, number>> = { V4: -0.12, V5: -0.15, V6: -0.12, I: -0.08, II: -0.1, aVF: -0.08, aVR: 0.08 }
    m.st += depression[lead] ?? 0
  }

  return m
}

/* ---------- 5. Signal synthesis ---------- */

type LeadMap = Record<LeadName, Float32Array>

function synthesize(params: ECGWaveformParams, duration: number, sampleRate: number): LeadMap {
  const intervals = resolveIntervals(params)
  const seed = hashString(JSON.stringify({ ...params, duration, sampleRate }))
  const rand = mulberry32(seed)
  const beats = buildTimeline(params, intervals, duration, rand)

  const qrs = intervals.qrsMs / 1000
  const qt = intervals.qtMs / 1000
  const wide = intervals.qrsMs >= 120
  const n = Math.floor(duration * sampleRate)
  const noise = mulberry32(seed ^ 0x9e3779b9)
  const fibrillationPhase = rand() * Math.PI * 2
  const leads = {} as LeadMap

  for (const lead of LEADS) {
    const m = leadMorphology(lead, params)
    const signal = new Float32Array(n)
    const beatAmplitude = beats.map((_, index) => 1 + (mulberry32(seed + index)() - 0.5) * 0.06)

    for (let i = 0; i < n; i++) {
      const t = i / sampleRate
      let v = 0

      for (let b = 0; b < beats.length; b++) {
        const beat = beats[b]
        if (beat.pOnset !== null && t > beat.pOnset - 0.05 && t < beat.pOnset + 0.16) {
          v += m.p * gauss(t, beat.pOnset + 0.05, 0.024)
        }
        const o = beat.qrsOnset
        if (o === null || t < o - 0.05 || t > o + qt + 0.1) continue
        const k = beatAmplitude[b]
        // QRS: Q, R and S deflections whose spacing follows the QRS duration.
        const rSigma = wide ? qrs * 0.2 : qrs * 0.11
        v -= k * m.q * gauss(t, o + qrs * 0.14, qrs * 0.07)
        v += k * m.r * gauss(t, o + qrs * (wide ? 0.4 : 0.42), rSigma)
        v -= k * m.s * gauss(t, o + qrs * (wide ? 0.78 : 0.7), qrs * (wide ? 0.16 : 0.1))
        // Wide complexes get a second, slurred deflection (bundle-branch-like notch).
        if (wide) v += k * 0.35 * Math.max(m.r, m.s * 0.5) * gauss(t, o + qrs * 0.62, qrs * 0.12)
        // ST segment: flat shift from the J point to the start of the T wave.
        if (m.st !== 0) v += m.st * smoothstep(o + qrs - 0.01, o + qrs + 0.02, t) * (1 - smoothstep(o + qt - 0.1, o + qt, t))
        // T wave ends at QRS onset + QT.
        const tCenter = o + qt - Math.min(0.11, qt * 0.27)
        v += k * m.t * gauss(t, tCenter, Math.min(0.07, qt * 0.15))
      }

      if (params.rhythm === "afib") {
        v += 0.035 * Math.sin(2 * Math.PI * 6.3 * t + fibrillationPhase) + 0.02 * Math.sin(2 * Math.PI * 8.7 * t + fibrillationPhase * 1.7)
      }
      v += 0.025 * Math.sin(2 * Math.PI * 0.28 * t) // respiratory baseline wander
      v += (noise() - 0.5) * 0.01
      signal[i] = v
    }
    leads[lead] = signal
  }

  return leads
}

/* ---------- 6. Cache so all 12 leads share the same rhythm ---------- */

let cachedKey: string | null = null
let cachedLeads: LeadMap | null = null

function getLeads(params: ECGWaveformParams, duration: number, sampleRate: number): LeadMap {
  const key = JSON.stringify({ ...params, duration, sampleRate })
  if (!cachedLeads || key !== cachedKey) {
    cachedLeads = synthesize(params, duration, sampleRate)
    cachedKey = key
  }
  return cachedLeads
}

/* ---------- 7. Public API ---------- */

export function generateECGWaveform(lead: string, params: ECGWaveformParams = {}): WaveformPoint[] {
  const validLead: LeadName = (LEADS as string[]).includes(lead) ? (lead as LeadName) : "II"
  const duration = params.duration ?? 10
  const sampleRate = params.sampleRate ?? 500
  const samples = getLeads(params, duration, sampleRate)[validLead]
  const points: WaveformPoint[] = new Array(samples.length)
  for (let i = 0; i < samples.length; i++) points[i] = { x: i / sampleRate, y: samples[i] }
  return points
}

export function generateRandomECGParams(): ECGWaveformParams {
  const variants: ECGWaveformParams[] = [
    { heartRate: 75, rhythm: "normal", abnormalities: {} }, // Normal ECG
    { heartRate: 62, rhythm: "normal", avBlock: "first", prInterval: 280, abnormalities: {} }, // First-degree AV block
    { heartRate: 54, rhythm: "bradycardia", avBlock: "mobitz1", abnormalities: {} }, // Mobitz I (Wenckebach)
    { heartRate: 48, rhythm: "bradycardia", avBlock: "mobitz2", qrsDuration: 130, abnormalities: {} }, // Mobitz II
    { heartRate: 36, rhythm: "bradycardia", avBlock: "complete", abnormalities: {} }, // Complete heart block
    { heartRate: 165, rhythm: "tachycardia", abnormalities: {} }, // SVT
    { heartRate: 150, rhythm: "tachycardia", qrsDuration: 160, abnormalities: { rightAxis: true } }, // VT
    { heartRate: 95, rhythm: "normal", abnormalities: { stElevation: true } }, // STEMI
    { heartRate: 88, rhythm: "normal", abnormalities: { qWaves: true, tWaveInversion: true } }, // Prior MI
    { heartRate: 82, rhythm: "normal", qrsDuration: 140, abnormalities: { leftAxis: true, stDepression: true } }, // LBBB/LVH pattern
    { heartRate: 88, rhythm: "normal", abnormalities: { rightAxis: true, stDepression: true } }, // RV strain
    { heartRate: 120, rhythm: "afib", abnormalities: { stDepression: true } }, // AF
    { heartRate: 72, rhythm: "normal", qtInterval: 540, abnormalities: {} }, // Long QT
    { heartRate: 110, rhythm: "normal", prInterval: 100, qrsDuration: 120, abnormalities: {} }, // Short PR, wide QRS (pre-excitation surrogate)
  ]
  const choice = variants[Math.floor(Math.random() * variants.length)]
  return { ...choice, duration: 10, sampleRate: 500 }
}
