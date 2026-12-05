// The six model landing pages. `match` finds the product in the live catalog by title (Arabic or English).
export type ModelSeo = {
  slug: string
  nameAr: string // e.g. "إير فورس"
  nameEn: string // e.g. "Air Force 1"
  match: RegExp
}

export const MODELS: ModelSeo[] = [
  { slug: "air-force-mirror", nameAr: "إير فورس", nameEn: "Air Force 1", match: /air\s*force|اير\s*فورس|إير\s*فورس/i },
  { slug: "new-balance-9060-mirror", nameAr: "نيو بالانس 9060", nameEn: "New Balance 9060", match: /9060/ },
  { slug: "asics-gel-nyc-mirror", nameAr: "أسيكس جيل إن واي سي", nameEn: "ASICS GEL-NYC", match: /gel[-\s]?nyc|جيل/i },
  { slug: "dior-mirror", nameAr: "ديور", nameEn: "Dior", match: /dior|ديور/i },
  { slug: "nike-mind-mirror", nameAr: "نايكي مايند", nameEn: "Nike Mind", match: /nike\s*mind|مايند/i },
  { slug: "numeris-mirror", nameAr: "نيوميريس", nameEn: "Numeris", match: /numer[io]s|نيوميريس|نوميريس/i },
]

export const modelBySlug = (slug: string) => MODELS.find((m) => m.slug === slug)
