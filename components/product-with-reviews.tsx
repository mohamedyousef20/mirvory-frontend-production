"use client"

// Keeps the rating next to the price and the reviews block on the same numbers:
// the reviews block loads the published reviews, and reports its summary up here
// so the product header shows exactly the same average and count.

import { useState } from "react"
import ProductDetail from "@/components/product-detail"
import { ProductReviews } from "@/components/product-reviews"

type Summary = { average: number; count: number } | null

export function ProductWithReviews({ productId, initialProduct }: { productId: string; initialProduct?: any }) {
  const [summary, setSummary] = useState<Summary>(null)
  return (
    <>
      <ProductDetail productId={productId} initialProduct={initialProduct} reviewSummary={summary} />
      <ProductReviews productId={productId} onSummary={setSummary} />
    </>
  )
}

export default ProductWithReviews
