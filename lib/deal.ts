/**
 * The homepage deal block's product pick, in one place.
 *
 * Both the desktop home and the mobile home call this with the same two lists, so the block
 * shows the same product on every viewport. It also refuses to repeat a product the offers
 * banner is already showing: the offer's own products are passed in as `exclude`.
 */

type AnyProduct = { _id?: string; discountPercentage?: number | string }

/** The product ids an offer is actually for, in order, without duplicates. */
export function offerProductIds(offer: any): string[] {
  const rows = Array.isArray(offer?.applicableProducts) ? offer.applicableProducts : []
  const out: string[] = []
  for (const row of rows) {
    const id = typeof row === "string" ? row : row?._id
    if (id && !out.includes(String(id))) out.push(String(id))
  }
  return out
}

/**
 * Highest-discount product across the bestsellers and the newest arrivals, skipping anything
 * in `exclude`. If everything discounted is excluded, falls back to the next bestseller rather
 * than repeating the banner.
 */
export function pickDealProduct<T extends AnyProduct>(
  best: T[] | null | undefined,
  fresh: T[] | null | undefined,
  exclude: string[] = []
): T | null {
  const skip = new Set((exclude || []).map(String))
  const seen = new Set<string>()
  const all: T[] = []
  for (const p of [...(best || []), ...(fresh || [])]) {
    const id = p?._id ? String(p._id) : ""
    if (!id || seen.has(id)) continue
    seen.add(id)
    all.push(p)
  }

  const usable = all.filter((p) => !skip.has(String(p._id)))
  const byDiscount = (rows: T[]) =>
    [...rows].sort(
      (a, b) =>
        (Number(b.discountPercentage) || 0) - (Number(a.discountPercentage) || 0) ||
        String(a._id).localeCompare(String(b._id))
    )

  const discounted = byDiscount(usable.filter((p) => (Number(p.discountPercentage) || 0) > 0))
  if (discounted.length) return discounted[0]

  const bestsellers = (best || []).filter((p) => p?._id && !skip.has(String(p._id)))
  return bestsellers[0] || usable[0] || null
}
