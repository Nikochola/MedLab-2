import type { MetadataRoute } from "next"
import { articles } from "@/lib/articles"

const origin = (process.env.NEXT_PUBLIC_MARKETING_URL || process.env.MARKETING_URL || "https://medlabinteractive.com").replace(/\/$/, "")

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<[string, number]> = [
    ["/", 1],
    ["/curriculum", 0.9],
    ["/faculty", 0.8],
    ["/educators", 0.8],
    ["/security", 0.8],
    ["/about", 0.7],
    ["/rhythmlab", 0.6],
    ["/students", 0.5],
    ["/blog", 0.5],
    ["/privacy", 0.3],
    ["/terms", 0.3],
  ]
  return [
    ...pages.map(([path, priority]) => ({ url: `${origin}${path}`, changeFrequency: "monthly" as const, priority })),
    ...articles.map((article) => ({ url: `${origin}/blog/${article.slug}`, changeFrequency: "yearly" as const, priority: 0.4 })),
  ]
}
