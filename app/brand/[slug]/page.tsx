import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"
import { BRANDS, brandBySlug, brandModels } from "@/lib/brand-pages"
import { JsonLd, breadcrumbJsonLd, BRAND } from "@/lib/seo-pages"
import { getTier } from "@/lib/product-tiers"
import { TierBadge } from "@/components/tier-label"
import { PageShell, Card } from "@/components/stitch/PageKit"

export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams() {
  return BRANDS.map((b) => ({ slug: b.slug }))
}

const egp = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n))

const openSizes = (colors: any[]): string[] =>
  Array.from(
    new Set(
      (Array.isArray(colors) ? colors : []).flatMap((c: any) =>
        (c?.sizes ?? []).filter((s: any) => (s?.quantity ?? 0) > 0).map((s: any) => String(s.size)),
      ),
    ),
  ).sort()

async function load(slug: string) {
  const brand = brandBySlug(slug)
  if (!brand) return null
  const models = brandModels(brand)
  const all = (await fetchAllProducts()) as any[]
  const products = all.filter((p) => p?._id && p?.title && models.some((m) => m.match.test(String(p.title))))
  return { brand, models, products }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const d = await load(slug)
  if (!d) return {}
  const { brand, models, products } = d
  const modelNames = models.map((m) => m.nameAr).join(" و")
  const title = `كوتشي ${brand.nameAr}: ${modelNames} والأسعار والمقاسات | ${BRAND}`
  const prices = products.map((p) => p.discountedPrice ?? p.price).filter((n) => typeof n === "number")
  const priceLine = prices.length ? ` الأسعار من ${egp(Math.min(...prices))} جنيه.` : ""
  const description = `كوتشي ${brand.nameAr} (${brand.nameEn}) في مصر: ${modelNames}.${priceLine} صور وألوان ومقاسات متاحة، دفع عند الاستلام واستبدال خلال 14 يوم.`
  const url = `${SITE_URL}/brand/${brand.slug}`
  const img = products[0]?.image || products[0]?.colors?.[0]?.image
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", locale: "ar_EG", siteName: BRAND, images: img ? [{ url: img }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: img ? [img] : undefined },
  }
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const d = await load(slug)
  if (!d) notFound()
  const { brand, models, products } = d
  const path = `/brand/${brand.slug}`

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `كوتشي ${brand.nameAr}`,
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/products/${p._id}`,
      name: p.title,
    })),
  }

  return (
    <PageShell narrow={false}>
      <JsonLd data={breadcrumbJsonLd([{ name: "الرئيسية", path: "/" }, { name: "كل الكوتشيات", path: "/products" }, { name: `كوتشي ${brand.nameAr}`, path }])} />
      <JsonLd data={itemList} />

      <header className="space-y-3">
        <h1 className="text-[26px] font-extrabold text-slate-900 md:text-3xl">
          كوتشي {brand.nameAr} ({brand.nameEn})
        </h1>
        {brand.intro.map((line) => (
          <p key={line} className="text-[14px] leading-relaxed text-slate-600">{line}</p>
        ))}
      </header>

      {/* Models of this brand, each linking to its own page */}
      <section className="mt-6">
        <h2 className="mb-3 text-[17px] font-extrabold text-slate-900">موديلات {brand.nameAr} عندنا</h2>
        <ul className="flex flex-wrap gap-2">
          {models.map((m) => (
            <li key={m.slug}>
              <Link href={`/${m.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700">
                كوتشي {m.nameAr} ({m.nameEn})
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Products, server-rendered so the HTML carries them */}
      <section className="mt-8">
        <h2 className="mb-3 text-[17px] font-extrabold text-slate-900">المتوفر دلوقتي</h2>
        {products.length === 0 ? (
          <p className="text-[14px] text-slate-600">
            مفيش موديلات {brand.nameAr} متاحة دلوقتي. شوف <Link href="/products" className="font-bold text-[#004ac6]">كل الكوتشيات</Link> أو اطلب الموديل اللي بتدور عليه من <Link href="/request-product" className="font-bold text-[#004ac6]">صفحة الطلب</Link>.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const img = p.image || p.colors?.[0]?.image
              const hasDiscount = (p.discountPercentage ?? 0) > 0
              const unit = hasDiscount ? (p.discountedPrice ?? p.price) : p.price
              const sizes = openSizes(p.colors)
              const tier = getTier(p)
              return (
                <li key={p._id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
                  <Link href={`/products/${p._id}`} className="relative block aspect-[4/3] w-full bg-white">
                    {img && <Image src={img} alt={p.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-contain p-2" />}
                  </Link>
                  <div className="space-y-1.5 p-4">
                    <h3 className="text-[15px] font-extrabold leading-snug text-slate-900">
                      <Link href={`/products/${p._id}`}>{p.title}</Link> <TierBadge product={p} className="align-middle" />
                    </h3>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[16px] font-extrabold text-slate-900">{egp(unit)} ج.م</span>
                      {hasDiscount && <span className="text-[12px] text-slate-400 line-through">{egp(p.price)} ج.م</span>}
                    </div>
                    <p className="text-[12px] text-slate-500">
                      {sizes.length ? `المقاسات المتاحة: ${sizes.join("، ")}` : "المقاسات بتتحدث على صفحة المنتج"}
                    </p>
                    {tier?.note && <p className="text-[12px] leading-relaxed text-slate-500">{tier.note}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <Card className="mt-8 p-5 space-y-2">
        <h2 className="text-[16px] font-extrabold text-slate-900">قبل ما تطلب</h2>
        <p className="text-[13px] leading-relaxed text-slate-600">
          كل موديل مكتوب جنبه مستواه زي ما هو مسجل عندنا، ومفيش وعد بأصالة ماركة إلا لو المستوى مكتوب أوريجنال استيراد. شوف <Link href="/mirror" className="font-bold text-[#004ac6]">الفرق بين الميرور والأوريجنال</Link>، أو راجع <Link href="/size-guide" className="font-bold text-[#004ac6]">جدول المقاسات</Link>.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/products" className="inline-flex h-11 items-center rounded-[0.875rem] border border-slate-200 bg-white px-5 text-sm font-bold text-slate-800">كل الكوتشيات</Link>
          <Link href="/request-product" className="inline-flex h-11 items-center rounded-[0.875rem] border border-slate-200 bg-white px-5 text-sm font-bold text-slate-800">مش لاقي موديل؟ اطلبه</Link>
        </div>
      </Card>
    </PageShell>
  )
}
