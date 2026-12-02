// Device mockups of real MedLab screens (laptop, tablet and iMac). The images carry their own
// frame and a transparent background, so they sit straight on the page with no added shadow.

type Shot = { src: string; alt: string; priority?: boolean; className?: string }

function Mockup({ src, alt, width, height, priority = false, className = "" }: Shot & { width: number; height: number }) {
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`mx-auto block h-auto w-full ${className}`}
    />
  )
}

export function Laptop(props: Shot) {
  return <Mockup {...props} width={2000} height={1212} className={`max-w-[1080px] ${props.className || ""}`} />
}

export function Tablet(props: Shot) {
  return <Mockup {...props} width={1600} height={1183} className={`max-w-[620px] ${props.className || ""}`} />
}

export function Desktop(props: Shot) {
  return <Mockup {...props} width={2000} height={1703} className={`max-w-[1000px] ${props.className || ""}`} />
}
