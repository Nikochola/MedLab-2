"use client"

// The RhythmLab wordmark, animated with Lottie.
//   Segment [0, 90]    reveal: starts from nothing, slanted colour bands write the logo (plays once)
//   Segment [90, 180]  colour pass: the logo stays in ink while the bands sweep through it again
// The colour pass replays every 8-12 s, only while the logo is on screen and the tab is visible.
// With reduced motion, the static logo shows and nothing animates.

import { useEffect, useRef, useState } from "react"

const REVEAL: [number, number] = [0, 90]
const COLOR_PASS: [number, number] = [90, 180]
const MIN_GAP_MS = 8000
const MAX_GAP_MS = 12000

export function RhythmLabLogo({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [staticLogo, setStaticLogo] = useState(false)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStaticLogo(true)
      return
    }

    let destroyed = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let onScreen = true
    let animation: import("lottie-web").AnimationItem | null = null
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting })

    const scheduleColorPass = () => {
      timer = setTimeout(() => {
        if (destroyed || !animation) return
        if (onScreen && document.visibilityState === "visible") animation.playSegments(COLOR_PASS, true)
        else scheduleColorPass() // try again later instead of playing unseen
      }, MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS))
    }

    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (destroyed || !containerRef.current) return
      observer.observe(containerRef.current)
      animation = lottie.loadAnimation({
        container: containerRef.current,
        renderer: "svg",
        loop: false,
        autoplay: false,
        path: "/animations/rhythmlab-wordmark.json",
        rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
      })
      animation.addEventListener("DOMLoaded", () => animation?.playSegments(REVEAL, true))
      // Each time a segment finishes, wait, then run the colour pass again.
      animation.addEventListener("complete", scheduleColorPass)
    })

    return () => {
      destroyed = true
      if (timer) clearTimeout(timer)
      observer.disconnect()
      animation?.destroy()
    }
  }, [])

  return (
    <div className={`relative aspect-[1200/320] w-full ${className}`} role="img" aria-label="RhythmLab">
      {staticLogo ? (
        // The animation canvas pads the wordmark; match that framing for the static version.
        <img src="/images/rhythmlab-wordmark.svg" alt="" className="absolute left-[4.1%] top-[18.8%] w-[91.8%]" />
      ) : (
        <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />
      )}
    </div>
  )
}
