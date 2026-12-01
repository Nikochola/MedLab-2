import { notFound } from "next/navigation"

import { DemoSession } from "@/components/demo/DemoSession"

const MODALITIES = ["ecg", "xray"] as const
const MODES = ["case", "simulation"] as const

export function generateStaticParams() {
  return MODALITIES.flatMap((modality) => MODES.map((mode) => ({ modality, mode })))
}

export function generateMetadata({ params }: { params: { modality: string; mode: string } }) {
  const what = params.modality === "ecg" ? "ECG" : "Chest X-ray"
  return { title: `${what} ${params.mode === "case" ? "case" : "simulation"}: MedLab demo` }
}

export default function DemoSessionPage({ params }: { params: { modality: string; mode: string } }) {
  const modality = MODALITIES.find((value) => value === params.modality)
  const mode = MODES.find((value) => value === params.mode)
  if (!modality || !mode) notFound()
  return <DemoSession modality={modality} mode={mode} />
}
