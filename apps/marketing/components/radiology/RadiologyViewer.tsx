import { XrayFilm } from "./XrayFilm"

// The radiology workbench as students see it: the film, their systematic read, and the attending's reply.

const READ = [
  { step: "Airway", text: "Trachea central" },
  { step: "Breathing", text: "Right costophrenic angle blunted, meniscus" },
  { step: "Circulation", text: "Heart size normal on a PA film" },
  { step: "Diaphragm", text: "Right hemidiaphragm obscured" },
  { step: "Everything else", text: "No lines, no fractures" },
]

// Real films from the reviewed library (NIH ChestX-ray14). Markers sit on the reviewed finding.
const STRIP = [
  { label: "Consolidation", src: "/images/xray/nih_00005353_000.webp", marker: { x: 0.28, y: 0.45 } },
  { label: "Lung mass", src: "/images/xray/nih_00018101_012.webp", marker: { x: 0.3, y: 0.3 } },
  { label: "Cardiomegaly", src: "/images/xray/nih_00005532_000.webp", marker: { x: 0.55, y: 0.6 } },
  { label: "Pacemaker", src: "/images/xray/nih_00021481_014.webp", marker: { x: 0.75, y: 0.75 } },
]

export const XRAY_CREDIT = "Images: NIH Clinical Center, ChestX-ray14 (Wang et al., CVPR 2017)."

export function RadiologyViewer() {
  return (
    <div className="rounded-[28px] bg-[#F4F6FA] p-3 md:p-4">
      <div className="grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <XrayFilm src="/images/xray/nih_00021711_016.webp" alt="Chest X-ray, PA, showing a right pleural effusion" label="Chest X-ray, PA" marker={{ x: 0.25, y: 0.68 }} className="aspect-square self-start rounded-[20px]" />

        <div className="flex flex-col gap-3 md:gap-4">
          <div className="rounded-[20px] bg-white p-5 md:p-6">
            <p className="m-0 text-[14px] text-[#6B6A65]">Your systematic read</p>
            <ol className="m-0 mt-3 list-none space-y-2.5 p-0">
              {READ.map((item) => (
                <li key={item.step} className="grid grid-cols-[128px_minmax(0,1fr)] gap-3 text-[15px] leading-snug">
                  <span className="font-semibold text-[#0E0F12]">{item.step}</span>
                  <span className="text-[#4A4A48]">{item.text}</span>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-[#E6E8EC] pt-4">
              <span className="text-[14px] text-[#6B6A65]">Your finding</span>
              <span className="text-[17px] font-bold tracking-[-0.02em] text-[#0E0F12]">Right pleural effusion, moderate</span>
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="m-0 max-w-[90%] self-start rounded-[18px] bg-white px-4 py-3 text-[15px] leading-[1.45] text-[#0E0F12]">
              Good. The meniscus is the giveaway. What would you look for on the film to suggest it is not simple fluid?
            </p>
            <p className="m-0 max-w-[85%] self-end rounded-[18px] bg-[#0066FF] px-4 py-3 text-[15px] leading-[1.45] text-white">
              Loculation, an air-fluid level, or pleural thickening.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:mt-4 md:grid-cols-4 md:gap-4">
        {STRIP.map((film) => (
          <figure key={film.label} className="m-0">
            <XrayFilm src={film.src} alt={`Chest X-ray showing ${film.label.toLowerCase()}`} label="Chest X-ray" marker={film.marker} className="aspect-square rounded-[16px]" />
            <figcaption className="mt-2 px-1 text-[14px] font-medium text-[#0E0F12]">{film.label}</figcaption>
          </figure>
        ))}
      </div>
      <p className="m-0 mt-3 px-1 text-[12.5px] text-[#6B6A65]">{XRAY_CREDIT}</p>
    </div>
  )
}
