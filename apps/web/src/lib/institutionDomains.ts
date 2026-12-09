const DEFAULT_INSTITUTION_DOMAIN = "medlabinteractive.com"
const LEGACY_INSTITUTION_DOMAIN = "medlabinteractive.com"

export function getInstitutionPortalDomain() {
  return (
    process.env.NEXT_PUBLIC_INSTITUTION_PORTAL_DOMAIN ||
    process.env.INSTITUTION_PORTAL_DOMAIN ||
    DEFAULT_INSTITUTION_DOMAIN
  ).toLowerCase().replace(/^\.+|\.+$/g, "")
}

export function getInstitutionSubdomainSlug(rawHost: string) {
  const host = rawHost.split(":")[0].toLowerCase()
  const domains = Array.from(new Set([getInstitutionPortalDomain(), LEGACY_INSTITUTION_DOMAIN]))

  for (const domain of domains) {
    if (!host.endsWith(`.${domain}`)) continue
    const slug = host.slice(0, -(domain.length + 1))
    if (slug && slug !== "www" && slug !== "app") return slug
  }

  return null
}

export function institutionPortalHost(slug: string) {
  return `${slug}.${getInstitutionPortalDomain()}`
}

/**
 * The institution's own portal address (https://slug.medlabinteractive.com) when it is on Growth or
 * Enterprise with its subdomain switched on, otherwise null. Invitation emails link here.
 */
export function institutionPortalOrigin(institution: { slug?: string | null; billing_plan?: string | null; subdomain_enabled?: boolean | null }) {
  const plan = String(institution.billing_plan || "STARTER").toUpperCase()
  if (!institution.slug || !institution.subdomain_enabled || (plan !== "GROWTH" && plan !== "ENTERPRISE")) return null
  return `https://${institutionPortalHost(institution.slug)}`
}
