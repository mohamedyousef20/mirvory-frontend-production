// SEO helpers (server-side). Read-only calls to the public products/categories API.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.mirvory.net").replace(/\/$/, "")
const API = (process.env.NEXT_PUBLIC_API_URL || SITE_URL).replace(/\/$/, "")

async function getJson(path: string, revalidate = 3600): Promise<any | null> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate } })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchProduct(id: string) {
  // Prices and stock change from the admin at any moment; a cached product read shows
  // a stale price on the page (and in the cart, which copies it) for up to an hour.
  const d = await getJson(`/api/products/${encodeURIComponent(id)}`, 0)
  return d?.product ?? d?.data ?? null
}

export async function fetchAllProducts(): Promise<any[]> {
  const out: any[] = []
  for (let page = 1; page <= 20; page++) {
    const d = await getJson(`/api/products?limit=100&page=${page}`)
    if (!d?.data) break
    out.push(...d.data)
    if (!d.pagination?.hasNextPage) break
  }
  return out
}

// Same product read as fetchProduct, but it tells a missing product apart from an API problem:
// ok = the API answered, so a null product means the id really does not exist.
export async function fetchProductStrict(id: string): Promise<{ ok: boolean; product: any | null }> {
  try {
    const res = await fetch(`${API}/api/products/${encodeURIComponent(id)}`, { next: { revalidate: 3600 } })
    // The backend answers 404 for an id that does not exist: that is a definite miss, not an outage.
    if (res.status === 404) return { ok: true, product: null }
    if (!res.ok) return { ok: false, product: null }
    const d = await res.json().catch(() => null)
    return { ok: true, product: d?.product ?? d?.data ?? null }
  } catch {
    return { ok: false, product: null }
  }
}

// Public shipping settings, so the product schema shows the real fee instead of a hardcoded one.
export async function fetchShippingSettings(): Promise<{ fee: number; freeMinimum: number; freeEnabled: boolean } | null> {
  const d = await getJson("/api/shipping-settings")
  if (!d) return null
  return {
    fee: Number(d.shippingFee) || 0,
    freeMinimum: Number(d.freeShippingMinimum) || 0,
    freeEnabled: Boolean(d.freeShippingEnabled),
  }
}

export async function fetchCategories(): Promise<any[]> {
  const d = await getJson(`/api/categories`)
  return Array.isArray(d) ? d : d?.data ?? d?.categories ?? []
}
