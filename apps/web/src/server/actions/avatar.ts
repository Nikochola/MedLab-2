"use server"

// Profile photos for everyone (administrators, educators and students). The browser crops and shrinks
// the photo to a small square WebP before upload; it's stored in a public Supabase Storage bucket and
// its address saved as the profile's avatar_url, which every part of the app already reads.

import { revalidatePath } from "next/cache"

import { getServerSession } from "@/server/auth/session"
import { supabaseAdmin } from "@/server/supabaseAdmin"

const BUCKET = "avatars"
const MAX_BYTES = 1024 * 1024
const TYPES = ["image/webp", "image/png", "image/jpeg"]

type AvatarResult = { ok: true; url: string | null } | { ok: false; error: string }

async function ensureBucket() {
  const { data } = await supabaseAdmin.storage.getBucket(BUCKET)
  if (data) return
  const { error } = await supabaseAdmin.storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_BYTES, allowedMimeTypes: TYPES })
  if (error && !/already exists/i.test(error.message)) throw new Error(`Photo storage isn't available: ${error.message}`)
}

async function clearOldPhotos(userId: string, keep?: string) {
  const { data } = await supabaseAdmin.storage.from(BUCKET).list(userId)
  const stale = (data || []).map((file) => `${userId}/${file.name}`).filter((path) => path !== keep)
  if (stale.length) await supabaseAdmin.storage.from(BUCKET).remove(stale)
}

function refresh() {
  revalidatePath("/", "layout")
}

export async function uploadAvatarAction(formData: FormData): Promise<AvatarResult> {
  const session = await getServerSession()
  const userId = session?.user?.id
  if (!userId) return { ok: false, error: "Sign in again to change your photo." }

  const file = formData.get("photo")
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Choose a photo first." }
  if (!TYPES.includes(file.type)) return { ok: false, error: "Use a JPG, PNG or WebP image." }
  if (file.size > MAX_BYTES) return { ok: false, error: "That photo is too large. Try a smaller one." }

  try {
    await ensureBucket()
    const path = `${userId}/${Date.now()}.webp`
    const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: true })
    if (error) throw new Error(error.message)
    const url = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
    const { error: profileError } = await supabaseAdmin.from("profiles").update({ avatar_url: url }).eq("id", userId)
    if (profileError) throw new Error(profileError.message)
    await clearOldPhotos(userId, path)
    refresh()
    return { ok: true, url }
  } catch (error) {
    console.error("[avatar] upload failed", error)
    return { ok: false, error: "Your photo couldn't be saved. Try again." }
  }
}

/**
 * Remove the photo. Students go back to their cartoon avatar (fallbackUrl, built from their saved
 * avatar settings); everyone else goes back to their initial.
 */
export async function removeAvatarAction(fallbackUrl?: string | null): Promise<AvatarResult> {
  const session = await getServerSession()
  const userId = session?.user?.id
  if (!userId) return { ok: false, error: "Sign in again to change your photo." }
  const fallback = fallbackUrl && fallbackUrl.startsWith("https://api.dicebear.com/") ? fallbackUrl : null
  const { error } = await supabaseAdmin.from("profiles").update({ avatar_url: fallback }).eq("id", userId)
  if (error) return { ok: false, error: "Your photo couldn't be removed. Try again." }
  await clearOldPhotos(userId).catch(() => {})
  refresh()
  return { ok: true, url: fallback }
}
