// Brand landing pages: one page per brand, built from the models we already sell.
// The page never claims anything the store has not stored: prices, sizes and colours come
// from the live catalogue, and the quality tier is whatever the admin set on each product.
import { MODELS, type ModelSeo } from "@/lib/seo-models"

export type BrandPage = {
  slug: string
  nameAr: string
  nameEn: string
  // Model slugs (lib/seo-models.ts) that belong to this brand.
  models: string[]
  // Two short honest lines. No superlatives, no claims about origin or quality.
  intro: string[]
}

export const BRANDS: BrandPage[] = [
  {
    slug: "nike",
    nameAr: "نايك",
    nameEn: "Nike",
    models: ["air-force", "nike-mind"],
    intro: [
      "كوتشي نايك عند ميرفوري متوفر في موديلين: إير فورس ونايك مايند. كل موديل له صفحة فيها صوره وألوانه ومقاساته المتاحة وسعره.",
      "جنب كل موديل مكتوب مستواه (ميرور أو أوريجنال استيراد) زي ما هو مسجل عندنا، والدفع عند الاستلام مع معاينة قبل الاستلام واستبدال خلال ١٤ يوم.",
    ],
  },
]

export const brandBySlug = (slug: string) => BRANDS.find((b) => b.slug === slug)

/** The model records that belong to a brand. */
export const brandModels = (b: BrandPage): ModelSeo[] =>
  b.models.map((s) => MODELS.find((m) => m.slug === s)).filter(Boolean) as ModelSeo[]

/** True when this model belongs to a brand page (used to link back from the model page). */
export const brandOfModel = (modelSlug: string) => BRANDS.find((b) => b.models.includes(modelSlug))
