// The reviewed chest X-ray library: real adult radiographs from NIH ChestX-ray14, each one checked in
// MedLab's review workflow before it is used. Units draw cases from this pool, so every attempt can show
// a different film. Images are credited to the NIH Clinical Center under the dataset's terms.

import rawLibrary from "./library.json"
import type { XRayPathologyType, XRaySeverity, XRayView } from "./types"
import type { XRayCase } from "@/components/xray/XRayWorkbench"

export type LibraryFilm = {
  id: string
  url: string
  bucket: string
  finding: string
  location: string
  severity: string
  quality: string
  marker: [number, number] | null
  view: string
  sex: string
  ageBand: string
  unitIds: string[]
  notes: string
}

export const XRAY_LIBRARY = rawLibrary as LibraryFilm[]
export const XRAY_CREDIT = "Image: NIH Clinical Center, ChestX-ray14"

export function filmsForUnit(unitId?: string) {
  return unitId ? XRAY_LIBRARY.filter((film) => film.unitIds.includes(unitId)) : XRAY_LIBRARY
}

export function unitHasFilms(unitId: string) {
  return filmsForUnit(unitId).length > 0
}

/** Picks a film for the unit. Units that teach one finding show it about 70% of the time, normals otherwise. */
export function pickFilm(unitId?: string, excludeId?: string): LibraryFilm | null {
  const pool = filmsForUnit(unitId).filter((film) => film.id !== excludeId)
  if (!pool.length) return null
  const abnormal = pool.filter((film) => film.finding !== "normal")
  const normal = pool.filter((film) => film.finding === "normal")
  const focused = unitId === "xray-u4" || unitId === "xray-u5"
  const from = focused && abnormal.length && normal.length ? (Math.random() < 0.7 ? abnormal : normal) : pool
  return from[Math.floor(Math.random() * from.length)]
}

/** For the public demo: mostly films with a finding, from any unit, so a visitor sees something to read. */
export function pickDemoFilm(excludeId?: string): LibraryFilm | null {
  const pool = XRAY_LIBRARY.filter((film) => film.id !== excludeId && film.finding !== "pacemaker" && film.bucket !== "film_quality")
  const abnormal = pool.filter((film) => film.finding !== "normal")
  const from = abnormal.length && Math.random() < 0.8 ? abnormal : pool
  return from[Math.floor(Math.random() * from.length)] ?? null
}

function side(location: string) {
  const word = location.split(" ")[0]?.toLowerCase()
  if (word === "right" || word === "left") return word[0].toUpperCase() + word.slice(1)
  if (word === "bilateral") return "Bilateral"
  return ""
}

function capitalise(text: string) {
  return text ? text[0].toUpperCase() + text.slice(1) : text
}

const LABELS: Record<string, (film: LibraryFilm) => string> = {
  normal: (film) => (film.bucket === "film_quality" && film.quality ? `Technically limited film: ${film.quality}` : "Normal chest radiograph"),
  cardiomegaly: () => "Cardiomegaly",
  pleural_effusion: (film) => `${side(film.location) || "Unilateral"} pleural effusion`.replace("Bilateral pleural effusion", "Bilateral pleural effusions"),
  consolidation: (film) => `${capitalise(film.location) || "Lobar"} consolidation`,
  interstitial_reticular: () => "Bilateral reticular interstitial pattern",
  pulmonary_oedema: () => "Pulmonary oedema",
  mass: (film) => `${capitalise(film.location) || "Pulmonary"} mass`,
  pacemaker: () => "Cardiac pacemaker in situ",
}

const PATHOLOGY: Record<string, XRayPathologyType> = {
  normal: "normal",
  cardiomegaly: "cardiomegaly",
  pleural_effusion: "pleural_effusion",
  consolidation: "pneumonia",
  interstitial_reticular: "interstitial",
  pulmonary_oedema: "pulmonary_oedema",
  mass: "mass",
  pacemaker: "normal",
}

const HISTORY: Record<string, { history: string; indication: string; pearl: string }> = {
  normal: { history: "Routine chest radiograph. No acute symptoms reported.", indication: "Baseline chest assessment", pearl: "Call a film normal only after a complete systematic read: airway, breathing, circulation, diaphragm and everything else." },
  film_quality: { history: "Chest radiograph taken on the ward.", indication: "Assess the film before interpreting it", pearl: "Check projection, rotation, inspiration and penetration before you read any pathology. A limited film can mimic or hide disease." },
  cardiomegaly: { history: "Increasing breathlessness on exertion and ankle swelling.", indication: "Assess heart size and lung fields", pearl: "A cardiothoracic ratio over 0.5 on a PA film suggests cardiomegaly. AP films magnify the heart, so be cautious calling it on them." },
  pleural_effusion: { history: "Progressive breathlessness over two weeks.", indication: "Assess the pleural spaces", pearl: "Blunted costophrenic angles and a meniscus are the classic signs of pleural fluid. Large effusions can push the mediastinum away." },
  consolidation: { history: "Fever, productive cough and pleuritic chest pain for three days.", indication: "Evaluate for infection", pearl: "Consolidation is airspace opacity, often with air bronchograms. Use silhouette signs to place it in a lobe." },
  interstitial_reticular: { history: "Gradually worsening breathlessness and a dry cough over months.", indication: "Assess the lung parenchyma", pearl: "Fine lines throughout both lungs suggest interstitial disease. Basal predominance points towards fibrosis; CT characterises it." },
  pulmonary_oedema: { history: "Acute breathlessness, worse lying flat.", indication: "Assess for fluid overload", pearl: "Look for upper lobe diversion, Kerley B lines, perihilar bat-wing opacity and effusions. A large heart supports a cardiogenic cause." },
  mass: { history: "Weight loss and a persistent cough in a long-term smoker.", indication: "Evaluate a lung lesion", pearl: "A mass is a lesion over 3 cm. Describe its location, edges and any associated collapse or hilar enlargement." },
  pacemaker: { history: "Known heart rhythm disorder.", indication: "Check device position", pearl: "Identify every device on the film and trace each lead to its tip." },
}

const DISTRACTORS = [
  "Normal chest radiograph",
  "Cardiomegaly",
  "Right pleural effusion",
  "Left pleural effusion",
  "Right lower zone consolidation",
  "Pulmonary oedema",
  "Bilateral reticular interstitial pattern",
  "Right upper zone mass",
  "Left pneumothorax",
]

function stableShuffle<T>(items: T[], key: string) {
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return [...items].sort((a, b) => ((hash ^ String(a).length * 7919) % 5) - ((hash ^ String(b).length * 7919) % 5))
}

/** Turns a reviewed film into a case: the answer key comes from the film's reviewed label. */
export function caseFromFilm(film: LibraryFilm): XRayCase {
  const label = (LABELS[film.finding] ?? (() => capitalise(film.finding.replace(/_/g, " "))))(film)
  const story = HISTORY[film.bucket === "film_quality" ? "film_quality" : film.finding] ?? HISTORY.normal
  const age = film.ageBand === "80+" ? "over 80" : film.ageBand.replace("-", "–")
  const sex = film.sex === "unknown" ? "adult" : film.sex
  const distractors = stableShuffle(DISTRACTORS.filter((item) => item.toLowerCase() !== label.toLowerCase()), film.id).slice(0, 3)
  const findings = [
    film.location ? `${capitalise(film.location)}: ${label.toLowerCase()}` : label,
    film.quality ? `Film quality: ${film.quality}` : "Film quality adequate for interpretation",
  ]
  return {
    id: film.id,
    diagnosis: label,
    patient: `${capitalise(sex)}, aged ${age}`,
    history: story.history,
    indication: story.indication,
    technicalQuality: `${film.view}${film.quality ? `, ${film.quality}` : ", adequate"}`,
    findings,
    impressionOptions: stableShuffle([label, ...distractors], `${film.id}-o`),
    correctImpression: label,
    teachingPearl: story.pearl,
    pathology: PATHOLOGY[film.finding] ?? "normal",
    severity: (["mild", "moderate", "severe"].includes(film.severity) ? film.severity : "moderate") as XRaySeverity,
    view: (film.view === "AP" ? "AP" : "PA") as XRayView,
  }
}
