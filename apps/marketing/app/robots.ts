import type { MetadataRoute } from "next"

const origin = (process.env.NEXT_PUBLIC_MARKETING_URL || process.env.MARKETING_URL || "https://medlabinteractive.com").replace(/\/$/, "")

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${origin}/sitemap.xml`,
  }
}
