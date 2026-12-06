import { getTier, type TierKey } from "@/lib/product-tiers"

const TONE: Record<TierKey, string> = {
  mirror: "bg-slate-100 text-slate-700",
  premium: "bg-[#dbeafe] text-[#004ac6]",
  import: "bg-amber-100 text-amber-800",
}

/** Small tier badge. Renders nothing when the product has no tier data. */
export function TierBadge({ product, className = "" }: { product: any; className?: string }) {
  const t = getTier(product)
  if (!t) return null
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${TONE[t.key]} ${className}`}>{t.label}</span>
}

/** Tier badge plus the one-line difference. Renders nothing when there is no tier data. */
export function TierBlock({ product, className = "" }: { product: any; className?: string }) {
  const t = getTier(product)
  if (!t) return null
  return (
    <div className={`space-y-1 ${className}`}>
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[t.key]}`}>{t.label}</span>
      {t.note && <p className="text-[13px] leading-relaxed text-muted-foreground">{t.note}</p>}
    </div>
  )
}
