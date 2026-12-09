import { buildMetadata, PAGE_SEO, JsonLd } from "@/lib/seo-pages"
import { SideAds } from "@/components/side-ads"
import { ProductGrid } from "@/components/product-grid"
import { CatalogMobile } from "@/components/stitch/catalog-mobile"
import Link from "next/link"
import Image from "next/image"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"
import { MODELS } from "@/lib/seo-models"

export const metadata = buildMetadata(PAGE_SEO.products)
export const revalidate = 3600

const egp = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n))

const openSizesOf = (colors: any[]): string[] =>
  Array.from(
    new Set(
      (Array.isArray(colors) ? colors : []).flatMap((c: any) =>
        (c?.sizes ?? []).filter((s: any) => (s?.quantity ?? 0) > 0).map((s: any) => String(s.size))
      )
    )
  ).sort()

export default async function ProductsPage() {
  // Server-rendered catalogue: the interactive grid above loads its data in the browser, so without
  // this block the page reaches search engines with no products and no links to them.
  const all = (await fetchAllProducts()) as any[]
  const products = all.filter((p) => p?._id && p?.title)

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "كل الكوتشيات الرجالي في ميرفوري",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.title,
        image: p.image || p.colors?.[0]?.image,
        url: `${SITE_URL}/products/${p._id}`,
        offers: {
          "@type": "Offer",
          price: Math.round(p.discountedPrice ?? p.price),
          priceCurrency: "EGP",
          availability: "https://schema.org/InStock",
          url: `${SITE_URL}/products/${p._id}`,
        },
      },
    })),
  }

  return (
    <>
      <h1 className="sr-only">كل الكوتشيات الرجالي</h1>
      <div className="md:hidden"><CatalogMobile /><SideAds placement="products" /></div>
      <div className="hidden md:block cairo-desktop">
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap'); .cairo-desktop * { font-family: 'Cairo', sans-serif !important; }`}</style>
        <div className="flex min-h-screen flex-col bg-[#f4f6fb]" dir="rtl">
          <main className="flex-1">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <SideAds placement="products" />
              <ProductGrid />
            </div>
          </main>
        </div>
      </div>

      <section dir="rtl" className="mx-auto max-w-7xl px-4 pb-12 pt-2 md:px-6">
        <JsonLd data={itemList} />
        <h2 className="text-[20px] font-extrabold text-slate-900 md:text-2xl">كل الموديلات والأسعار</h2>
        <p className="mt-1 text-[13px] text-slate-500">
          {products.length > 0
            ? `${products.length} موديل كوتشي رجالي، والسعر والمقاسات المتاحة بيتحدثوا من مخزون الموقع.`
            : "السعر والمقاسات المتاحة بيتحدثوا من مخزون الموقع."}
        </p>

        {products.length > 0 && (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const img = p.image || p.colors?.[0]?.image
              const hasDiscount = (p.discountPercentage ?? 0) > 0
              const unit = hasDiscount ? (p.discountedPrice ?? p.price) : p.price
              const sizes = openSizesOf(p.colors)
              return (
                <li key={p._id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
                  <Link href={`/products/${p._id}`} className="relative block aspect-[4/3] w-full bg-white">
                    {img && <Image src={img} alt={p.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-contain p-2" />}
                  </Link>
                  <div className="space-y-1.5 p-4">
                    <h3 className="text-[15px] font-extrabold leading-snug text-slate-900">
                      <Link href={`/products/${p._id}`}>{p.title}</Link>
                    </h3>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[16px] font-extrabold text-slate-900">{egp(unit)} ج.م</span>
                      {hasDiscount && <span className="text-[12px] text-slate-400 line-through">{egp(p.price)} ج.م</span>}
                    </div>
                    <p className="text-[12px] text-slate-500">
                      {sizes.length > 0 ? `المقاسات المتاحة: ${sizes.join("، ")}` : "المقاسات: اسألنا على واتساب"}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        <div className="mt-6">
          <p className="mb-2 text-[13px] font-bold text-slate-700">صفحات الموديلات:</p>
          <ul className="flex flex-wrap gap-2">
            {MODELS.map((m) => (
              <li key={m.slug}>
                <Link href={`/${m.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700">
                  كوتشي {m.nameAr} ({m.nameEn})
                </Link>
              </li>
            ))}
            <li>
              <Link href="/mirror" className="rounded-full border border-[#dbeafe] bg-[#eff4ff] px-4 py-2 text-[13px] font-bold text-[#004ac6]">
                كوتشي ميرور: الفرق بينه وبين الأوريجنال
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  )
}
