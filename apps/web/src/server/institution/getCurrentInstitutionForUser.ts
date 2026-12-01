import { cache } from "react"

import { getMembershipLookupUserIds } from "@/server/auth/session"
import { supabaseAdmin } from "@/server/supabaseAdmin"

import type { InstitutionContext } from "@/server/institution/types"

// Cached per request, so the layout and the page share one lookup.
export const getCurrentInstitutionForUser = cache(async function getCurrentInstitutionForUser(userId: string): Promise<InstitutionContext | null> {
  const lookupIds = await getMembershipLookupUserIds(userId)

  const INSTITUTION_COLUMNS = "id,name,slug,logo_url,timezone,institution_type,country_region,estimated_students,billing_plan,billing_status,billing_interval,billing_code,billing_contact_name,billing_card_brand,billing_card_last4,content_library,student_access_policy,onboarding_completed_at,access_request_id,subdomain_enabled,created_at"

  // One round trip: the membership and its institution together.
  const { data: memberships, error: membershipError } = await supabaseAdmin
    .from("institution_memberships")
    .select(`institution_id,user_id,role,status,created_at,institutions(${INSTITUTION_COLUMNS})`)
    .in("user_id", lookupIds)
    .eq("status", "ACTIVE")
    .order("created_at", { ascending: true })

  if (membershipError) {
    throw new Error(`Failed to load institution memberships: ${membershipError.message}`)
  }

  if (!memberships?.length) {
    return null
  }

  const selected = (memberships.find((membership: { user_id: string }) => membership.user_id === userId) || memberships[0]) as Record<string, unknown> & { institution_id: string; institutions?: unknown }
  const { institutions: joined, ...selectedMembership } = selected
  const embedded = (Array.isArray(joined) ? joined[0] : joined) as Record<string, unknown> | null | undefined
  if (embedded) {
    return { institution: embedded, membership: { ...selectedMembership, user_id: userId } } as unknown as InstitutionContext
  }

  let { data: institution, error: institutionError } = await supabaseAdmin
    .from("institutions")
    .select(INSTITUTION_COLUMNS)
    .eq("id", selectedMembership.institution_id as string)
    .maybeSingle()

  if (institutionError?.message.includes("subdomain_enabled")) {
    const legacyResult = await supabaseAdmin
      .from("institutions")
      .select("id,name,slug,logo_url,timezone,institution_type,country_region,estimated_students,billing_plan,billing_status,billing_interval,billing_code,billing_contact_name,billing_card_brand,billing_card_last4,content_library,student_access_policy,onboarding_completed_at,access_request_id,created_at")
      .eq("id", selectedMembership.institution_id)
      .maybeSingle()
    institution = legacyResult.data ? { ...legacyResult.data, subdomain_enabled: false } as typeof institution : null
    institutionError = legacyResult.error
  }

  if (institutionError) {
    throw new Error(`Failed to load institution: ${institutionError.message}`)
  }

  if (!institution) {
    return null
  }

  return {
    institution,
    membership: {
      ...selectedMembership,
      user_id: userId
    }
  } as InstitutionContext
})
