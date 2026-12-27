"use client"

/**
 * OffersStrip
 * A slim strip that sits between the categories and the deal block and announces the
 * offers that are live right now. It reads /api/offers/active, so it appears and
 * disappears with the offers themselves: nothing to show, nothing rendered.
 * It is deliberately text-only (no price, no product photo) so it reads as a header for
 * the offers section rather than a second copy of the deal block underneath it.
 */

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { offerService } from "@/lib/api"
import { OfferCountdown } from "@/components/offer-countdown"

interface LiveOffer {
  _id: string
  title: string
  description?: string
  startDate: string
  endDate: string
  isActive?: boolean
}

export function OffersStrip({ className = "" }: { className?: string }) {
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

  // Re-check the window every minute so an offer that ends drops the strip without a reload.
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

  const first = live[0]
  const extra = live.length - 1

  return (
    <Link
      href="/offers"
      aria-label={first.title}
      className={`group relative block overflow-hidden rounded-[1.25rem] border border-white/10 bg-gradient-to-l from-[#0b1f4d] via-[#0a1936] to-slate-950 text-white shadow-lg ${className}`}
    >
      <span className="pointer-events-none absolute -top-14 -left-10 h-40 w-40 rounded-full bg-rose-600/20 blur-3xl" />
      <div className="relative z-10 flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/vo-logo.png"
            alt=""
            aria-hidden="true"
            className="h-9 w-9 shrink-0 rounded-[0.625rem] bg-white/10 p-1.5 object-contain"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-black tracking-wide">عروض سارية</span>
              {extra > 0 && (
                <span className="text-[10px] font-bold text-white/60">+{extra} عرض آخر</span>
              )}
            </div>
            <p className="mt-1 truncate text-[14px] font-extrabold sm:text-[15px]">{first.title}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end sm:gap-5">
          <span className="flex items-center gap-2 rounded-[0.625rem] border border-white/15 bg-white/5 px-2.5 py-1.5 text-[12px]">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
            <OfferCountdown start={first.startDate} end={first.endDate} variant="dark" className="text-[12px]" />
          </span>
          <span className="whitespace-nowrap text-[12px] font-bold text-white/80 transition group-hover:text-white">
            كل العروض ←
          </span>
        </div>
      </div>
    </Link>
  )
}
