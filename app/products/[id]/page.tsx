import ProductDetail from "@/components/product-detail"
import { ProductReviews } from "@/components/product-reviews"
import { RelatedProducts } from "@/components/stitch/RelatedProducts"
import { SideAds } from "@/components/side-ads"
import { SiteFooter } from "@/components/site-footer"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { SITE_URL, fetchProduct, fetchProductStrict, fetchShippingSettings } from "@/lib/seo"
import { getTier, kindWord } from "@/lib/product-tiers"
import { JsonLd, breadcrumbJsonLd, productJsonLd } from "@/lib/seo-pages"
import { MODELS } from "@/lib/seo-models"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const p = await fetchProduct(id)
  if (!p?.title) return {}
  const tier = getTier(p)
  const raw = String(p.description || "").replace(/\s+/g, " ").trim()
  const desc = (raw
    ? raw
    : `${p.title} من ميرفوري. شوف الصور والسعر والمقاسات المتاحة واطلب أونلاين مع الدفع عند الاستلام.`
  )
  const desc2 = (tier ? `${tier.label}${tier.note ? `: ${tier.note}` : ""}. ${desc}` : desc).slice(0, 160)
  const img = p.image || p.colors?.[0]?.image
  const price = p.discountedPrice ?? p.price
  const url = `${SITE_URL}/products/${id}`
  const kw = kindWord(p)
  // Put the tier word before a trailing "(English model)" so the name reads the same way as the rest of the catalogue.
  const withKind = (name: string, word: string) => {
    if (!word || name.includes(word)) return name
    const m = name.match(/^(.*?)\s*(\([^()]*\))\s*$/)
    return m ? `${m[1]} ${word} ${m[2]}` : `${name} ${word}`
  }
  const title = `${withKind(String(p.title), kw)} | Mirvory`
  return {
    title,
    description: desc2 || undefined,
    alternates: { canonical: url },
    openGraph: { title, description: desc2 || undefined, url, type: "website", locale: "ar_EG", siteName: "Mirvory", images: img ? [{ url: img }] : undefined },
    twitter: { card: "summary_large_image", title, description: desc2 || undefined, images: img ? [{ url: img }] : undefined },
    other: price ? { "product:price:amount": String(price), "product:price:currency": "EGP" } : undefined,
  }
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [res, shipping] = await Promise.all([fetchProductStrict(id), fetchShippingSettings()])
  const p = res.product
  // A deleted or mistyped id must answer 404, not 200 with an empty shell.
  // Only when the API itself failed do we keep rendering, so an API outage cannot 404 the catalogue.
  if (res.ok && !p?.title) notFound()
  const model = p?.title ? MODELS.find((m) => m.match.test(String(p.title))) : undefined
  return (
    <div className="flex min-h-screen flex-col">
      {p?.title && (
        <>
          <JsonLd data={productJsonLd(p, `/products/${id}`, shipping)} />
          <JsonLd data={breadcrumbJsonLd([{ name: "الرئيسية", path: "/" }, { name: "كل الكوتشيات", path: "/products" }, { name: p.title, path: `/products/${id}` }])} />
        </>
      )}
      <main className="flex-1">
        <ProductDetail productId={id} initialProduct={p as any} />
        <ProductReviews productId={id} />
        <SideAds placement="product" />
        {model && (
          <div dir="rtl" className="mx-auto max-w-5xl px-4 pb-2">
            <Link href={`/${model.slug}`} className="inline-flex items-center gap-1 text-[13px] font-bold text-[#004ac6]">
              كل موديلات {model.nameAr} ({model.nameEn}) ←
            </Link>
          </div>
        )}
        <RelatedProducts productId={id} />
      </main>
    </div>
  )
}
