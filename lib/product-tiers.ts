// Quality tiers. ONE file to edit for wording. The tier is chosen per product in the admin form (product.tier);
// an optional per-product sentence (product.tierNote) overrides the tier's default line.
// Rule: the site never shows a claim the owner has not approved, so a default line stays "" until he approves the text.
// The key list must match the backend list in utils/productTiers.js. To go to two tiers, remove one entry in both places.

export type TierKey = "mirror" | "premium" | "import"

export const TIER_KEYS: TierKey[] = ["mirror", "premium", "import"]

// PLACEHOLDER labels: final wording comes from the owner.
export const TIER_LABELS: Record<TierKey, string> = {
  mirror: "ميرور",
  premium: "ميرور بريميوم",
  import: "أوريجنال استيراد",
}

// PLACEHOLDER default lines: empty = no explanation line shown. Fill only with text the owner approved.
export const TIER_DEFAULT_NOTES: Record<TierKey, string> = {
  mirror: "",
  premium: "",
  import: "",
}

/**
 * Tiers the owner confirmed in conversation while the admin field cannot save one: the backend
 * updateProduct whitelist has no tier/tierNote, so «مستوى الجودة» drops on save and the API
 * returns no tier. Keyed by product _id. Delete an entry once the same tier is saved in the admin.
 * 6add74bd9e329c87a2c0ed65 = نيو بلنس 9060 (New Balance 9060), «ميرور», confirmed by the owner Dec 9 2026.
 */
export const CONFIRMED_TIERS: Record<string, TierKey> = {
  "6add74bd9e329c87a2c0ed65": "mirror",
}

/** The tier in force: what the admin stored, else the tier the owner confirmed in conversation. */
export function tierKey(p: any): TierKey | null {
  const stored = p?.tier as TierKey
  if (stored && TIER_KEYS.includes(stored)) return stored
  return CONFIRMED_TIERS[String(p?._id || "")] ?? null
}

export function getTier(p: any): { key: TierKey; label: string; note: string } | null {
  const key = tierKey(p)
  if (!key) return null
  const note = String(p?.tierNote || "").trim() || TIER_DEFAULT_NOTES[key]
  return { key, label: TIER_LABELS[key], note }
}

/** True only when the tier in force is mirror or mirror premium. No tier = no mirror claim. */
export const isMirrorTier = (p: any) => {
  const key = tierKey(p)
  return key === "mirror" || key === "premium"
}
export const isImportTier = (p: any) => tierKey(p) === "import"
/** Word used in titles: "ميرور" / "أوريجنال" only when the tier says so, otherwise "" (no claim). */
export const kindWord = (p: any) => (isMirrorTier(p) ? "ميرور" : isImportTier(p) ? "أوريجنال" : "")

/**
 * True when the product carries a mirror claim the owner himself wrote: either the tier he set in
 * the admin, or "ميرور" in the product name he typed. Lets /mirror list products and product pages
 * link to /mirror before the tier field is fillable in the admin. No mirror wording = no claim.
 */
export const hasMirrorWording = (p: any) => isMirrorTier(p) || /ميرور|mirror/i.test(String(p?.title || ""))
