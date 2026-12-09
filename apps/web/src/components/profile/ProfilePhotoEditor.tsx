"use client"

// Change your profile photo: pick an image, drag it into place and zoom inside a round frame, then save.
// The crop happens in the browser and only a 512 px square WebP is uploaded.

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Camera, MagnifyingGlassMinus, MagnifyingGlassPlus, X } from "@phosphor-icons/react"

import { removeAvatarAction, uploadAvatarAction } from "@/server/actions/avatar"
import { UserAvatar, isUploadedPhoto } from "@/components/ui/user-avatar"

const FRAME = 280
const OUTPUT = 512

type Props = {
  name: string | null
  url: string | null
  size?: number
  /** Students: the cartoon avatar to go back to when the photo is removed. */
  fallbackUrl?: string | null
  /** Called after a save or removal with the new address. */
  onChange?: (url: string | null) => void
  /** Show the Change/Remove buttons beside the picture (otherwise only the camera badge). */
  showButtons?: boolean
  /** Only the buttons, for pages that already show a large avatar. */
  hideAvatar?: boolean
}

export function ProfilePhotoEditor({ name, url, size = 72, fallbackUrl = null, onChange, showButtons = true, hideAvatar = false }: Props) {
  const router = useRouter()
  const input = useRef<HTMLInputElement | null>(null)
  const [current, setCurrent] = useState(url)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  useEffect(() => setCurrent(url), [url])

  // The image's size in the frame at zoom 1: just covering the circle.
  const base = source ? Math.max(FRAME / source.naturalWidth, FRAME / source.naturalHeight) : 1
  const shown = source ? { w: source.naturalWidth * base * zoom, h: source.naturalHeight * base * zoom } : { w: 0, h: 0 }

  const clamp = useCallback((next: { x: number; y: number }, z = zoom) => {
    if (!source) return next
    const w = source.naturalWidth * base * z
    const h = source.naturalHeight * base * z
    const maxX = Math.max(0, (w - FRAME) / 2)
    const maxY = Math.max(0, (h - FRAME) / 2)
    return { x: Math.min(maxX, Math.max(-maxX, next.x)), y: Math.min(maxY, Math.max(-maxY, next.y)) }
  }, [source, base, zoom])

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!/^image\/(png|jpe?g|webp|gif|heic|heif)$/i.test(file.type) && !file.type.startsWith("image/")) { setError("Choose an image file."); return }
    if (file.size > 15 * 1024 * 1024) { setError("That image is over 15 MB. Choose a smaller one."); return }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => { setSource(img); setZoom(1); setOffset({ x: 0, y: 0 }); setError(null) }
      img.onerror = () => setError("That image couldn't be opened. Try a JPG or PNG.")
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  async function save() {
    if (!source) return
    setBusy(true)
    setError(null)
    try {
      const canvas = document.createElement("canvas")
      canvas.width = OUTPUT
      canvas.height = OUTPUT
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("no canvas")
      const scale = OUTPUT / FRAME
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, OUTPUT, OUTPUT)
      ctx.drawImage(source, (FRAME / 2 - shown.w / 2 + offset.x) * scale, (FRAME / 2 - shown.h / 2 + offset.y) * scale, shown.w * scale, shown.h * scale)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88))
      if (!blob) throw new Error("no blob")
      const form = new FormData()
      form.append("photo", new File([blob], "avatar.webp", { type: blob.type || "image/webp" }))
      const result = await uploadAvatarAction(form)
      if (!result.ok) { setError(result.error); return }
      setCurrent(result.url)
      setSource(null)
      onChange?.(result.url)
      router.refresh()
    } catch {
      setError("Your photo couldn't be prepared. Try a different image.")
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setError(null)
    const result = await removeAvatarAction(fallbackUrl)
    setBusy(false)
    if (!result.ok) { setError(result.error); return }
    setCurrent(result.url)
    onChange?.(result.url)
    router.refresh()
  }

  function onPointerDown(event: React.PointerEvent) {
    drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }
    ;(event.target as HTMLElement).setPointerCapture(event.pointerId)
  }
  function onPointerMove(event: React.PointerEvent) {
    if (!drag.current) return
    setOffset(clamp({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y }))
  }
  function setZoomTo(value: number) {
    const z = Math.min(3, Math.max(1, value))
    setZoom(z)
    setOffset((previous) => clamp(previous, z))
  }

  const hasPhoto = isUploadedPhoto(current)

  return (
    <div className="flex items-center gap-4">
      {hideAvatar ? null : <div className="relative shrink-0">
        <UserAvatar url={current} name={name} size={size} />
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Change profile photo"
          className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-[#E8E6DF] bg-white text-[#4A4A48] shadow-[0_2px_4px_rgba(0,0,0,0.08)] transition hover:text-[#0066FF]"
        >
          <Camera size={14} weight="bold" />
        </button>
      </div>}

      {showButtons ? (
        <div className="flex flex-col items-start gap-1.5">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => input.current?.click()} className="h-9 rounded-[9px] border-[1.5px] border-[#D8D5CC] bg-white px-3.5 text-[13px] font-semibold text-[#0E0F12] shadow-[0_2px_0_#D8D5CC] transition hover:bg-[#F5F6F8] active:translate-y-[2px] active:shadow-none">
              {hasPhoto ? "Change photo" : "Upload a photo"}
            </button>
            {hasPhoto ? (
              <button type="button" onClick={remove} disabled={busy} className="h-9 rounded-[9px] px-3 text-[13px] font-semibold text-[#8a8881] transition hover:bg-[#FDF0F0] hover:text-[#B42318] disabled:opacity-50">
                Remove
              </button>
            ) : null}
          </div>
          {hideAvatar ? null : <p className="text-[12px] text-[#9B9A94]">JPG, PNG or WebP. You can crop it next.</p>}
          {error && !source ? <p className="text-[12px] text-[#B42318]">{error}</p> : null}
        </div>
      ) : null}

      <input ref={input} type="file" accept="image/*" className="hidden" onChange={choose} />

      {source ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0E0F12]/50 px-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setSource(null) }}>
          <div role="dialog" aria-modal="true" aria-labelledby="photo-title" className="relative w-full max-w-[400px] rounded-[20px] bg-white p-6 shadow-[0_40px_120px_-50px_rgba(14,15,18,0.55)]">
            <button type="button" onClick={() => setSource(null)} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#6B6A65] hover:bg-[#F5F6F8]"><X size={14} weight="bold" /></button>
            <h2 id="photo-title" className="text-[19px] font-semibold tracking-[-0.02em] text-[#0E0F12]">Position your photo</h2>
            <p className="mt-1 text-[13px] text-[#6B6A65]">Drag to move it, and zoom to fit.</p>

            <div
              className="relative mx-auto mt-5 cursor-grab touch-none overflow-hidden rounded-full bg-[#F4F6FA] active:cursor-grabbing"
              style={{ width: FRAME, height: FRAME }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={() => { drag.current = null }}
              onPointerCancel={() => { drag.current = null }}
              onWheel={(event) => setZoomTo(zoom - event.deltaY * 0.002)}
            >
              <img
                src={source.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none select-none"
                style={{ width: shown.w, height: shown.h, left: FRAME / 2 - shown.w / 2 + offset.x, top: FRAME / 2 - shown.h / 2 + offset.y }}
              />
              <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/10" />
            </div>

            <div className="mt-5 flex items-center gap-3">
              <button type="button" onClick={() => setZoomTo(zoom - 0.2)} aria-label="Zoom out" className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6A65] hover:bg-[#F4F6FA]"><MagnifyingGlassMinus size={16} /></button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={(event) => setZoomTo(Number(event.target.value))}
                aria-label="Zoom"
                className="photo-zoom h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#E8E6DF] accent-[#0066FF]"
                style={{ background: `linear-gradient(to right, #0066FF ${((zoom - 1) / 2) * 100}%, #E8E6DF ${((zoom - 1) / 2) * 100}%)` }}
              />
              <button type="button" onClick={() => setZoomTo(zoom + 0.2)} aria-label="Zoom in" className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6A65] hover:bg-[#F4F6FA]"><MagnifyingGlassPlus size={16} /></button>
            </div>

            {error ? <p className="mt-3 text-[13px] text-[#B42318]">{error}</p> : null}

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setSource(null)} disabled={busy} className="h-10 rounded-[9px] px-4 text-sm font-semibold text-[#4A4A48] hover:bg-[#F4F6FA]">Cancel</button>
              <button type="button" onClick={save} disabled={busy} className="h-10 rounded-[9px] border-[1.5px] border-[#0047CC] bg-[#0066FF] px-5 text-sm font-semibold text-white shadow-[0_3px_0_#0047CC] transition hover:brightness-110 active:translate-y-[3px] active:shadow-none disabled:opacity-60">
                {busy ? "Saving…" : "Save photo"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
