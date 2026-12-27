"use client"

/**
 * OffersBanner
 * The one offers banner on the homepage, under the categories. It carries the product the
 * live offer is actually for: photo, name, the price the customer pays with the old price
 * struck through, and the countdown to the offer's end.
 *
 * Everything comes from one source: /api/offers/active, whose offers arrive with their
 * applicableProducts populated. The banner never pairs an offer with a product chosen
 * somewhere else, so a badge and a countdown can't land on the wrong shoe.
 * With no live offer it renders nothing at all.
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
  description?: string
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

  // Re-check the window every minute so the banner goes away when the last offer ends.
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
    const list = offer.applicableProducts || []
    const seen = new Set<string>()
    for (const p of list) {
      if (!p || !p._id || seen.has(String(p._id))) continue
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
    <section
      aria-label="عرض ساري"
      className={`relative overflow-hidden rounded-[1.25rem] border border-slate-800 bg-gradient-to-l from-[#0b1f4d] via-[#0a1936] to-slate-950 text-white shadow-lg ${className}`}
    >
      <span className="pointer-events-none absolute -top-16 -left-12 h-44 w-44 rounded-full bg-rose-600/20 blur-3xl" />
      <div className="relative z-10 flex items-center gap-3 p-3 sm:gap-5 sm:p-4">
        {image && (
          <Link href={href} className="shrink-0">
            <span className="block h-[72px] w-[72px] overflow-hidden rounded-[0.875rem] bg-white sm:h-24 sm:w-24">
              <img
                src={image}
                alt={product?.title || ""}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </span>
          </Link>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-black">عرض ساري</span>
            <span className="flex items-center gap-1.5 rounded-[0.5rem] border border-white/15 bg-white/5 px-2 py-0.5 text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
              <OfferCountdown start={offer.startDate} end={offer.endDate} variant="dark" className="text-[11px]" />
            </span>
          </div>

          <Link href={href} className="mt-1.5 block">
            <p className="truncate text-[14px] font-extrabold sm:text-[15px]">{product?.title || offer.title}</p>
          </Link>

          {price > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-[18px] font-black text-blue-300 sm:text-[20px]">{fmt(payPrice)} ج.م</span>
              {pct > 0 && (
                <span className="text-[12px] font-semibold text-slate-400 line-through">{fmt(price)} ج.م</span>
              )}
              {pct > 0 && (
                <span className="rounded bg-emerald-950/60 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  وفر {fmt(price - payPrice)} ج.م
                </span>
              )}
            </div>
          )}
        </div>

        <Link
          href={href}
          className="hidden shrink-0 items-center gap-1.5 rounded-[0.75rem] bg-gradient-to-l from-blue-600 to-[#004ac6] px-4 py-2.5 text-[12px] font-extrabold shadow-md hover:brightness-110 sm:flex"
        >
          اشترِ الآن
        </Link>
      </div>
    </section>
  )
}
