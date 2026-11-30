import { ALL_TRACKS, type Difficulty, type Track, type TrackUnit, type UnitType } from "./tracks"

// ─── Competencies ─────────────────────────────────────────────────────────────
// A small, fixed framework that every unit maps onto. Reports aggregate on these.

export const COMPETENCIES = [
  {
    id: "data-interpretation",
    label: "Data interpretation",
    description: "Reads ECGs, radiographs and clinical data systematically and accurately.",
  },
  {
    id: "differential-diagnosis",
    label: "Differential diagnosis",
    description: "Builds and prioritises a differential from the findings in front of them.",
  },
  {
    id: "diagnostic-decision",
    label: "Diagnostic decision-making",
    description: "Commits to a working diagnosis and justifies it from the evidence.",
  },
  {
    id: "urgency-recognition",
    label: "Recognising urgency",
    description: "Identifies time-critical findings that need immediate escalation.",
  },
  {
    id: "management-planning",
    label: "Management planning",
    description: "Proposes appropriate next steps, investigations and initial management.",
  },
] as const

export type CompetencyId = (typeof COMPETENCIES)[number]["id"]

export const COMPETENCY_MAP: Record<CompetencyId, (typeof COMPETENCIES)[number]> = Object.fromEntries(
  COMPETENCIES.map((competency) => [competency.id, competency])
) as Record<CompetencyId, (typeof COMPETENCIES)[number]>

export type CurriculumSystem = "Cardiovascular" | "Respiratory"
export type RecommendedYear = "Pre-clinical" | "Clinical"
export type UnitStatus = "live" | "coming-soon"

export type UnitCurriculum = {
  objectives: string[]
  system: CurriculumSystem
  recommendedYear: RecommendedYear
  competencies: CompetencyId[]
  status: UnitStatus
}

// ─── Per-unit curriculum metadata ─────────────────────────────────────────────

export const UNIT_CURRICULUM: Record<string, UnitCurriculum> = {
  // ECG Fundamentals
  "ecg-u1": {
    objectives: [
      "Describe the orientation of the six limb and six precordial leads",
      "Distinguish bipolar limb leads from augmented leads",
      "Map each lead to the cardiac territory it views",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation"],
    status: "live",
  },
  "ecg-u2": {
    objectives: [
      "State the diagnostic criteria for normal sinus rhythm",
      "Identify normal P-wave morphology across leads",
      "Distinguish NSR from sinus arrhythmia and near-normal variants",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation"],
    status: "live",
  },
  "ecg-u3": {
    objectives: [
      "Calculate heart rate using the 300 and 1500 methods",
      "Estimate rate in irregular rhythms using the 6-second method",
      "Classify rhythms as bradycardic, normal or tachycardic",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation"],
    status: "live",
  },
  "ecg-u4": {
    objectives: [
      "Determine the electrical axis using leads I and aVF",
      "Recognise left and right axis deviation",
      "List common causes of each axis deviation",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation", "differential-diagnosis"],
    status: "live",
  },
  "ecg-u5": {
    objectives: [
      "Measure PR, QRS and QT intervals accurately",
      "Correct the QT interval for heart rate",
      "Identify prolonged and shortened intervals and their significance",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation", "differential-diagnosis"],
    status: "live",
  },
  "ecg-u6": {
    objectives: [
      "Recognise the morphology of LBBB and RBBB",
      "Distinguish complete from incomplete bundle branch block",
      "Explain why new LBBB changes acute management",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation", "differential-diagnosis"],
    status: "live",
  },
  "ecg-u7": {
    objectives: [
      "Work up a patient presenting with symptomatic bradycardia",
      "Differentiate sinus node dysfunction from conduction block",
      "Identify bradycardias that need urgent pacing",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "differential-diagnosis", "urgency-recognition", "management-planning"],
    status: "live",
  },
  "ecg-u8": {
    objectives: [
      "Classify first, second (Mobitz I and II) and third-degree AV block",
      "Recognise high-risk AV block patterns",
      "Plan initial management for each degree of block",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "diagnostic-decision", "urgency-recognition", "management-planning"],
    status: "live",
  },
  "ecg-u9": {
    objectives: [
      "Recognise ST elevation, ST depression and T-wave inversion",
      "Localise ischaemic changes to a coronary territory",
      "Identify reciprocal changes and STEMI equivalents",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "differential-diagnosis", "urgency-recognition"],
    status: "live",
  },
  "ecg-u10": {
    objectives: [
      "Diagnose acute STEMI from history and ECG",
      "Identify the likely culprit artery",
      "Activate the correct reperfusion pathway without delay",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "diagnostic-decision", "urgency-recognition", "management-planning"],
    status: "live",
  },
  "ecg-u11": {
    objectives: [
      "Differentiate narrow- and broad-complex tachycardias",
      "Distinguish SVT, AF, flutter, VT and pre-excitation",
      "Choose initial management for stable and unstable tachycardia",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "differential-diagnosis", "urgency-recognition", "management-planning"],
    status: "live",
  },
  "ecg-u12": {
    objectives: [
      "Recognise ECG signs of hyper- and hypokalaemia",
      "Identify calcium-related QT changes",
      "Prioritise emergency treatment of life-threatening hyperkalaemia",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "diagnostic-decision", "urgency-recognition", "management-planning"],
    status: "live",
  },

  // Chest X-Ray Interpretation
  "xray-u1": {
    objectives: [
      "Distinguish PA from AP projections",
      "Assess rotation, inspiration and penetration",
      "Decide whether a film is adequate to interpret",
    ],
    system: "Respiratory",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation"],
    status: "live",
  },
  "xray-u2": {
    objectives: [
      "Apply the ABCDE approach to every chest radiograph",
      "Review the commonly missed areas",
      "Present findings in a structured way",
    ],
    system: "Respiratory",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation"],
    status: "live",
  },
  "xray-u3": {
    objectives: [
      "Identify lung zones, fissures and hila",
      "Describe opacity and lucency in standard terms",
      "Localise abnormalities using silhouette signs",
    ],
    system: "Respiratory",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation"],
    status: "coming-soon",
  },
  "xray-u4": {
    objectives: [
      "Measure the cardiothoracic ratio",
      "Identify the cardiac borders and the chambers that form them",
      "Recognise cardiomegaly and its limitations on AP films",
    ],
    system: "Cardiovascular",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation", "differential-diagnosis"],
    status: "live",
  },
  "xray-u5": {
    objectives: [
      "Recognise pleural effusion and blunted costophrenic angles",
      "Identify pneumothorax and the visceral pleural line",
      "Estimate effusion size and consider likely causes",
    ],
    system: "Respiratory",
    recommendedYear: "Pre-clinical",
    competencies: ["data-interpretation", "differential-diagnosis"],
    status: "live",
  },
  "xray-u6": {
    objectives: [
      "Assess mediastinal width and tracheal position",
      "Recognise aortic and hilar abnormalities",
      "Know when mediastinal widening needs urgent imaging",
    ],
    system: "Respiratory",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "differential-diagnosis", "urgency-recognition"],
    status: "coming-soon",
  },
  "xray-u7": {
    objectives: [
      "Recognise lobar consolidation and air bronchograms",
      "Localise pneumonia by lobe",
      "Combine radiographic and clinical findings to guide treatment",
    ],
    system: "Respiratory",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "diagnostic-decision", "management-planning"],
    status: "coming-soon",
  },
  "xray-u8": {
    objectives: [
      "Differentiate simple from tension pneumothorax",
      "Recognise mediastinal shift and tracheal deviation",
      "Act on tension pneumothorax as a clinical emergency",
    ],
    system: "Respiratory",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "diagnostic-decision", "urgency-recognition", "management-planning"],
    status: "coming-soon",
  },
  "xray-u9": {
    objectives: [
      "Describe reticular, nodular and ground-glass patterns",
      "Build a differential for interstitial disease",
      "Recognise when CT is needed for further characterisation",
    ],
    system: "Respiratory",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "differential-diagnosis"],
    status: "live",
  },
  "xray-u10": {
    objectives: [
      "Recognise upper lobe diversion, Kerley B lines and bat-wing oedema",
      "Distinguish cardiogenic from non-cardiogenic oedema",
      "Plan initial management of acute pulmonary oedema",
    ],
    system: "Cardiovascular",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "diagnostic-decision", "urgency-recognition", "management-planning"],
    status: "coming-soon",
  },
  "xray-u11": {
    objectives: [
      "Characterise a solitary pulmonary nodule",
      "Identify features that suggest malignancy",
      "Apply follow-up guidance appropriately",
    ],
    system: "Respiratory",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "differential-diagnosis", "management-planning"],
    status: "coming-soon",
  },
  "xray-u12": {
    objectives: [
      "Confirm correct ETT, central line and chest drain position",
      "Recognise malpositions that need urgent correction",
      "Communicate post-procedure findings clearly",
    ],
    system: "Respiratory",
    recommendedYear: "Clinical",
    competencies: ["data-interpretation", "urgency-recognition", "management-planning"],
    status: "coming-soon",
  },
}

// ─── Flattened catalog ────────────────────────────────────────────────────────

export type CatalogUnit = UnitCurriculum & {
  id: string
  number: number
  title: string
  description: string
  type: UnitType
  difficulty: Difficulty
  durationMin: number
  trackId: string
  trackTitle: string
  modality: Track["modality"]
}

const FALLBACK_CURRICULUM: UnitCurriculum = {
  objectives: [],
  system: "Cardiovascular",
  recommendedYear: "Clinical",
  competencies: ["data-interpretation"],
  status: "coming-soon",
}

function toCatalogUnit(track: Track, unit: TrackUnit): CatalogUnit {
  return {
    ...(UNIT_CURRICULUM[unit.id] || FALLBACK_CURRICULUM),
    id: unit.id,
    number: unit.number,
    title: unit.title,
    description: unit.description,
    type: unit.type,
    difficulty: unit.difficulty,
    durationMin: unit.durationMin,
    trackId: track.id,
    trackTitle: track.title,
    modality: track.modality,
  }
}

export const CURRICULUM_CATALOG: CatalogUnit[] = ALL_TRACKS.flatMap((track) =>
  track.units.map((unit) => toCatalogUnit(track, unit))
)

export const CATALOG_BY_ID: Map<string, CatalogUnit> = new Map(CURRICULUM_CATALOG.map((unit) => [unit.id, unit]))

export function competenciesForUnit(unitId: string): CompetencyId[] {
  return CATALOG_BY_ID.get(unitId)?.competencies || []
}

export const CATALOG_STATS = {
  units: CURRICULUM_CATALOG.length,
  liveUnits: CURRICULUM_CATALOG.filter((unit) => unit.status === "live").length,
  cases: CURRICULUM_CATALOG.filter((unit) => unit.type === "case").length,
  simulations: CURRICULUM_CATALOG.filter((unit) => unit.type === "simulation").length,
  tracks: ALL_TRACKS.length,
  learningObjectives: CURRICULUM_CATALOG.reduce((total, unit) => total + unit.objectives.length, 0),
  totalMinutes: CURRICULUM_CATALOG.reduce((total, unit) => total + unit.durationMin, 0),
}

// ─── Semester templates ───────────────────────────────────────────────────────

export type SemesterTemplateWeek = {
  week: number
  title: string
  unitIds: string[]
}

export type SemesterTemplate = {
  id: string
  title: string
  summary: string
  audience: RecommendedYear
  weeks: SemesterTemplateWeek[]
}

export const SEMESTER_TEMPLATES: SemesterTemplate[] = [
  {
    id: "ecg-fundamentals-6wk",
    title: "ECG Fundamentals: 6-week block",
    summary: "From lead orientation to conduction disease. Fits a pre-clinical cardiovascular block.",
    audience: "Pre-clinical",
    weeks: [
      { week: 1, title: "Leads and normal rhythm", unitIds: ["ecg-u1", "ecg-u2"] },
      { week: 2, title: "Rate and axis", unitIds: ["ecg-u3", "ecg-u4"] },
      { week: 3, title: "Intervals", unitIds: ["ecg-u5"] },
      { week: 4, title: "Bundle branch blocks", unitIds: ["ecg-u6"] },
      { week: 5, title: "Bradyarrhythmias", unitIds: ["ecg-u7"] },
      { week: 6, title: "AV block", unitIds: ["ecg-u8"] },
    ],
  },
  {
    id: "ecg-acute-4wk",
    title: "Acute ECG: 4-week clinical block",
    summary: "Time-critical ECG diagnosis for clinical-year students and acute medicine rotations.",
    audience: "Clinical",
    weeks: [
      { week: 1, title: "Ischaemia patterns", unitIds: ["ecg-u9"] },
      { week: 2, title: "Acute STEMI", unitIds: ["ecg-u10"] },
      { week: 3, title: "Tachyarrhythmias", unitIds: ["ecg-u11"] },
      { week: 4, title: "Electrolyte emergencies", unitIds: ["ecg-u12"] },
    ],
  },
  {
    id: "cxr-6wk",
    title: "Chest X-Ray: 6-week block",
    summary: "A systematic approach to the chest radiograph, through to common emergencies.",
    audience: "Pre-clinical",
    weeks: [
      { week: 1, title: "Film quality and the ABCDE approach", unitIds: ["xray-u1", "xray-u2"] },
      { week: 2, title: "Lungs and heart", unitIds: ["xray-u3", "xray-u4"] },
      { week: 3, title: "Pleura and mediastinum", unitIds: ["xray-u5", "xray-u6"] },
      { week: 4, title: "Pneumonia and pneumothorax", unitIds: ["xray-u7", "xray-u8"] },
      { week: 5, title: "Interstitial disease and oedema", unitIds: ["xray-u9", "xray-u10"] },
      { week: 6, title: "Nodules and post-procedure films", unitIds: ["xray-u11", "xray-u12"] },
    ],
  },
]

export function getSemesterTemplate(id: string): SemesterTemplate | undefined {
  return SEMESTER_TEMPLATES.find((template) => template.id === id)
}
