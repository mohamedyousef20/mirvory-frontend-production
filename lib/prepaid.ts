// Discount for paying online in advance (InstaPay / Vodafone Cash now, card later).
// The server applies it for real (PREPAID_DISCOUNT_PERCENT on the backend, default 5). Keep the two equal.
export const PREPAID_DISCOUNT_PERCENT = 5

export const isPrepaid = (method?: string) => method === "instapay" || method === "wallet" || method === "card"

/** 5% off the merchandise only: never off shipping, never more than what is left to pay. */
export const prepaidDiscountFor = (method: string | undefined, merchandiseLeft: number) => {
  if (!isPrepaid(method)) return 0
  const base = Math.max(0, Number(merchandiseLeft) || 0)
  return Math.max(0, Math.min(Math.round(base * PREPAID_DISCOUNT_PERCENT) / 100, base))
}
