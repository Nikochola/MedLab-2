import { notFound } from "next/navigation"
import EcgGenerator from "./EcgGenerator"

// Internal ECG generator tool: available in development only.
export default function EcgGeneratorPage() {
  if (process.env.NODE_ENV === "production") {
    notFound()
  }
  return <EcgGenerator />
}
