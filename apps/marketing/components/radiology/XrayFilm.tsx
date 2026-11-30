// A chest radiograph on a dark viewing background. Until the real (clinician-reviewed) images are
// in, it renders a neutral placeholder; pass `src` to show the actual film.

type Marker = { x: number; y: number } // share of width and height, 0 to 1

export function XrayFilm({
  src,
  alt = "",
  label = "Chest X-ray, PA",
  marker,
  className = "",
}: {
  src?: string
  alt?: string
  label?: string
  marker?: Marker
  className?: string
}) {
  return (
    <div className={`relative overflow-hidden bg-[#0B0C0E] ${className}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div
          role="img"
          aria-label={`${label} (image placeholder)`}
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 50% 52%, rgba(255,255,255,0.10), transparent 70%), radial-gradient(120% 90% at 50% 110%, rgba(255,255,255,0.08), transparent 60%), #111317",
          }}
        >
          <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[12px] font-medium text-white/35">{label}</span>
        </div>
      )}
      {marker ? (
        <span
          aria-hidden="true"
          className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[#FFD400]"
          style={{ left: `${marker.x * 100}%`, top: `${marker.y * 100}%` }}
        />
      ) : null}
      {src ? null : <span className="absolute left-3 top-3 text-[11px] font-bold text-white/70">R</span>}
    </div>
  )
}
