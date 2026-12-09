"use client"

/**
 * OfferCountdown
 * Live countdown to an offer's real end date. Offers are the only records on the site
 * that carry an expiry (Offer.startDate / Offer.endDate), so this is the honest timer:
 * "starts in" before the start date, "ends in" inside the window, and nothing at all
 * once the offer has ended.
 * It renders nothing on the server pass and starts on mount, so it can never show a
 * stale time or break hydration.
 */

import { useEffect, useState } from "react"
import { Clock } from "lucide-react"

type Variant = "plain" | "boxes" | "dark"

export function OfferCountdown({
  start,
  end,
  variant = "plain",
  className = "",
  showLabel = true,
}: {
  start?: string | null
  end: string
  variant?: Variant
  className?: string
  showLabel?: boolean
}) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  if (now === null) return null

  const endMs = new Date(end).getTime()
  const startMs = start ? new Date(start).getTime() : NaN
  if (!Number.isFinite(endMs) || now >= endMs) return null

  const upcoming = Number.isFinite(startMs) && now < startMs
  const left = Math.max(0, Math.floor(((upcoming ? startMs : endMs) - now) / 1000))
  const days = Math.floor(left / 86400)
  const hours = Math.floor((left % 86400) / 3600)
  const minutes = Math.floor((left % 3600) / 60)
  const seconds = left % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  const label = upcoming ? "يبدأ بعد" : "ينتهي بعد"

  if (variant === "plain") {
    return (
      <span className={`inline-flex items-center gap-1.5 tabular-nums ${className}`}>
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        {showLabel && <span className="font-semibold">{label}</span>}
        <span dir="ltr" className="font-bold">
          {days > 0 ? `${days} يوم ` : ""}
          {pad(hours)}:{pad(minutes)}:{pad(seconds)}
        </span>
      </span>
    )
  }

  const box = variant === "dark" ? "bg-slate-800 text-amber-300" : "bg-[#1a4fba]/10 text-[#1a4fba]"
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {showLabel && <span className="text-[11px] font-semibold opacity-80">{label}</span>}
      <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums font-bold">
        {days > 0 && (
          <>
            <span className={`px-1.5 py-0.5 rounded-md ${box}`}>{days}</span>
            <span>:</span>
          </>
        )}
        <span className={`px-1.5 py-0.5 rounded-md ${box}`}>{pad(hours)}</span>
        <span>:</span>
        <span className={`px-1.5 py-0.5 rounded-md ${box}`}>{pad(minutes)}</span>
        <span>:</span>
        <span className={`px-1.5 py-0.5 rounded-md ${box}`}>{pad(seconds)}</span>
      </span>
    </span>
  )
}
