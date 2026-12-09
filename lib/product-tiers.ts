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

export function getTier(p: any): { key: TierKey; label: string; note: string } | null {
  const key = p?.tier as TierKey
  if (!key || !TIER_KEYS.includes(key)) return null
  const note = String(p?.tierNote || "").trim() || TIER_DEFAULT_NOTES[key]
  return { key, label: TIER_LABELS[key], note }
}

/** True only when the owner set the tier to mirror or mirror premium. No tier = no mirror claim. */
export const isMirrorTier = (p: any) => p?.tier === "mirror" || p?.tier === "premium"
export const isImportTier = (p: any) => p?.tier === "import"
/** Word used in titles: "ميرور" / "أوريجنال" only when the tier says so, otherwise "" (no claim). */
export const kindWord = (p: any) => (isMirrorTier(p) ? "ميرور" : isImportTier(p) ? "أوريجنال" : "")

/**
 * True when the product carries a mirror claim the owner himself wrote: either the tier he set in
 * the admin, or "ميرور" in the product name he typed. Lets /mirror list products and product pages
 * link to /mirror before the tier field is fillable in the admin. No mirror wording = no claim.
 */
export const hasMirrorWording = (p: any) => isMirrorTier(p) || /ميرور|mirror/i.test(String(p?.title || ""))
