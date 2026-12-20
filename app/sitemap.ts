import type { MetadataRoute } from "next"
import { MODELS } from "@/lib/seo-models"
import { BRANDS } from "@/lib/brand-pages"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await fetchAllProducts()
  const statics = ["", "/products", "/mirror", "/offers", "/about", "/contact", "/faq", "/size-guide", "/help", "/return-policy", "/privacy", "/terms"]
  const now = new Date()
  return [
    ...statics.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...MODELS.map((m) => ({ url: `${SITE_URL}/${m.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.9 })),
    // Brand pages: one per brand, listing that brand's models and products.
    ...BRANDS.map((b) => ({ url: `${SITE_URL}/brand/${b.slug}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    // Category URLs are left out on purpose: /categories/<id> now redirects to the filtered
    // catalogue, and a sitemap must not list redirects.
    ...products.filter((p: any) => p?._id).map((p: any) => ({
      url: `${SITE_URL}/products/${p._id}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}
