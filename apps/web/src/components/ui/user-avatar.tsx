// A person's avatar: their photo (or student cartoon avatar) when they have one, otherwise their
// initial on a soft blue circle. Safe in server and client components.

export function isUploadedPhoto(url: string | null | undefined) {
  return Boolean(url && url.includes("/storage/v1/object/public/avatars/"))
}

export function initialOf(name: string | null | undefined) {
  return (name || "?").replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, "").trim().slice(0, 1).toUpperCase() || "?"
}

export function UserAvatar({ url, name, size = 36, className = "" }: { url?: string | null; name?: string | null; size?: number; className?: string }) {
  if (url) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        className={`shrink-0 rounded-full bg-[#EEF3FF] object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] font-semibold text-[#0047CC] ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {initialOf(name)}
    </span>
  )
}
