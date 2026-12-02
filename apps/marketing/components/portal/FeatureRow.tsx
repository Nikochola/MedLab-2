import type { ReactNode } from "react"

// A screen and the words that explain it, side by side on wide screens. Alternate rows flip sides.

export function FeatureRow({ title, body, points, flip = false, children }: { title: string; body: string; points: string[]; flip?: boolean; children: ReactNode }) {
  return (
    <article className={`grid items-center gap-10 lg:gap-14 ${flip ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]" : "lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)]"}`}>
      <div className={flip ? "lg:order-2" : ""}>
        <h3 className="m-0 max-w-[18ch] text-[clamp(24px,2.4vw,32px)] font-bold leading-[1.12] tracking-[-0.03em] text-[#0E0F12]">{title}</h3>
        <p className="m-0 mt-4 max-w-[46ch] text-[16px] leading-[1.65] text-[#4A4A48]">{body}</p>
        <ul className="m-0 mt-6 list-none space-y-2.5 p-0">
          {points.map((point) => (
            <li key={point} className="flex gap-3 text-[15px] leading-snug text-[#0E0F12]">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0066FF]" aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className={flip ? "lg:order-1" : ""}>{children}</div>
    </article>
  )
}
