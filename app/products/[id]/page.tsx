import ProductDetail from "@/components/product-detail"
import { RelatedProducts } from "@/components/stitch/RelatedProducts"
import { SideAds } from "@/components/side-ads"
import { SiteFooter } from "@/components/site-footer"
import type { Metadata } from "next"
import { SITE_URL, fetchProduct } from "@/lib/seo"
import { JsonLd, breadcrumbJsonLd, productJsonLd } from "@/lib/seo-pages"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const p = await fetchProduct(id)
  if (!p?.title) return {}
  const raw = String(p.description || "").replace(/\s+/g, " ").trim()
  const desc = (raw
    ? `ميرور: ${raw}`
    : `${p.title} ميرور من ميرفوري — نفس شكل الأوريجينال بخامة كويسة وسعر أقل. اعرف الفرق بين الميرور والأوريجينال وشوف المقاسات المتاحة.`
  ).slice(0, 160)
  const img = p.image || p.colors?.[0]?.image
  const price = p.discountedPrice ?? p.price
  const url = `${SITE_URL}/products/${id}`
  const title = `${String(p.title).includes("ميرور") ? p.title : `${p.title} ميرور`} | Mirvory`
  return {
    title,
    description: desc || undefined,
    alternates: { canonical: url },
    openGraph: { title, description: desc || undefined, url, type: "website", locale: "ar_EG", siteName: "Mirvory", images: img ? [{ url: img }] : undefined },
    twitter: { card: "summary_large_image", title, description: desc || undefined, images: img ? [img] : undefined },
    other: price ? { "product:price:amount": String(price), "product:price:currency": "EGP" } : undefined,
  }
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = await fetchProduct(id)
  return (
    <div className="flex min-h-screen flex-col">
      {p?.title && (
        <>
          <JsonLd data={productJsonLd(p, `/products/${id}`)} />
          <JsonLd data={breadcrumbJsonLd([{ name: "الرئيسية", path: "/" }, { name: "كل الكوتشيات", path: "/products" }, { name: p.title, path: `/products/${id}` }])} />
        </>
      )}
      <main className="flex-1">
        <ProductDetail productId={id} />
        <SideAds placement="product" />
        <RelatedProducts productId={id} />
      </main>
    </div>
  )
}
