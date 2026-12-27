"use client"

/**
 * OffersBanner
 * The homepage offers banner, under the categories: the product a live offer is actually
 * for, its price with the old one struck through, the discount, and the countdown.
 *
 * One source for both halves: /api/offers/active arrives with the offer's
 * applicableProducts populated, so the photo, the name and the price always belong to the
 * same product the countdown is running for. No live offer, nothing rendered.
 */

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { offerService } from "@/lib/api"
import { OfferCountdown } from "@/components/offer-countdown"

interface OfferProduct {
  _id: string
  title: string
  price?: number
  discountPercentage?: number
  colors?: { image?: string; available?: boolean }[]
  image?: string
}

interface LiveOffer {
  _id: string
  title: string
  startDate: string
  endDate: string
  isActive?: boolean
  applicableProducts?: OfferProduct[]
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n))

export function OffersBanner({ className = "" }: { className?: string }) {
  const [offers, setOffers] = useState<LiveOffer[]>([])
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    offerService
      .getActiveOffers()
      .then((res: any) => {
        const data = res?.data?.data ?? res?.data ?? []
        if (!cancelled) setOffers(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!cancelled) setOffers([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Re-check the window every minute so the banner leaves when the last offer ends.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])

  const live = useMemo(
    () =>
      offers
        .filter(
          (o) =>
            o.isActive !== false &&
            new Date(o.endDate).getTime() > now &&
            new Date(o.startDate).getTime() <= now
        )
        .sort((a, b) => +new Date(a.endDate) - +new Date(b.endDate)),
    [offers, now]
  )

  if (live.length === 0) return null

  const offer = live[0]
  const product = (() => {
    const seen = new Set<string>()
    for (const p of offer.applicableProducts || []) {
      if (!p?._id || seen.has(String(p._id))) continue
      seen.add(String(p._id))
      return p
    }
    return null
  })()

  const price = Number(product?.price) || 0
  const pct = Number(product?.discountPercentage) || 0
  const payPrice = price > 0 && pct > 0 ? price * (1 - pct / 100) : price
  const image = product?.colors?.find((c) => c?.image)?.image || product?.image || ""
  const href = product?._id ? `/products/${product._id}` : "/offers"

  return (
    <Link
      href={href}
      aria-label={product?.title || offer.title}
      className={`group relative flex items-center gap-3 overflow-hidden rounded-[1.25rem] border border-slate-800 bg-gradient-to-l from-[#0b1f4d] via-[#0a1936] to-slate-950 p-3 text-white shadow-lg sm:gap-5 sm:p-4 ${className}`}
    >
      <span className="pointer-events-none absolute -top-16 -left-12 h-44 w-44 rounded-full bg-rose-600/20 blur-3xl" />
      {image && (
        <span className="relative z-10 block h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[0.875rem] bg-white sm:h-24 sm:w-24">
          <img
            src={image}
            alt={product?.title || ""}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </span>
      )}

      <span className="relative z-10 flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[13px] font-extrabold sm:text-[15px]">{product?.title || offer.title}</span>
        {price > 0 && (
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-[18px] font-black text-blue-300 sm:text-[22px]">{fmt(payPrice)} ج.م</span>
            {pct > 0 && (
              <span className="text-[12px] font-semibold text-slate-400 line-through">{fmt(price)} ج.م</span>
            )}
            {pct > 0 && (
              <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black">-{Math.round(pct)}%</span>
            )}
          </span>
        )}
        <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
          <OfferCountdown start={offer.startDate} end={offer.endDate} variant="dark" className="text-[11px]" />
        </span>
      </span>

      <span className="relative z-10 hidden shrink-0 items-center gap-1.5 rounded-[0.75rem] bg-gradient-to-l from-blue-600 to-[#004ac6] px-4 py-2.5 text-[12px] font-extrabold shadow-md group-hover:brightness-110 sm:flex">
        اشترِ الآن
      </span>
    </Link>
  )
}

/* ---------------------------------------------------------------------------------------
 * The deal block's product pick, kept next to the banner that owns the offer's products.
 *
 * Both the desktop home and the mobile home call this with the same two lists, so the block
 * shows the same product on every viewport, and it refuses to repeat a product the banner is
 * already showing.
 * ------------------------------------------------------------------------------------- */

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
