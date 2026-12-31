import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { SITE_URL, fetchAllProducts, fetchShippingSettings } from "@/lib/seo"
import { MODELS, modelBySlug } from "@/lib/seo-models"
import { brandOfModel } from "@/lib/brand-pages"
import { JsonLd, breadcrumbJsonLd, productJsonLd, BRAND } from "@/lib/seo-pages"
import { kindWord, hasMirrorWording } from "@/lib/product-tiers"
import { TierBlock } from "@/components/tier-label"
import { PageShell, Card } from "@/components/stitch/PageKit"

export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams() {
  return MODELS.map((m) => ({ model: m.slug }))
}

const egp = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n))

async function load(slug: string) {
  const m = modelBySlug(slug)
  if (!m) return null
  const [all, shipping] = await Promise.all([fetchAllProducts(), fetchShippingSettings()])
  const product = all.find((p: any) => p?._id && m.match.test(String(p.title || "")))
  return { m, product, shipping }
}

export async function generateMetadata({ params }: { params: Promise<{ model: string }> }): Promise<Metadata> {
  const { model } = await params
  const d = await load(model)
  if (!d) return {}
  const { m, product } = d
  const kw = kindWord(product)
  const name = `كوتشي ${m.nameAr}${kw ? ` ${kw}` : ""}`
  const title = `${name}: السعر والمقاسات (${m.nameEn}) | ${BRAND}`
  const price = product ? ` بسعر ${egp(product.discountedPrice ?? product.price)} جنيه،` : ""
  const description = `${name} رجالي${price} مقاسات 41 إلى 45. شوف الصور واطلب أونلاين والدفع عند الاستلام.`
  const url = `${SITE_URL}/${m.slug}`
  const img = product?.image || product?.colors?.[0]?.image
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", locale: "ar_EG", siteName: BRAND, images: img ? [{ url: img }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: img ? [img] : undefined },
  }
}

export default async function ModelPage({ params }: { params: Promise<{ model: string }> }) {
  const { model } = await params
  const d = await load(model)
  if (!d || !d.product) notFound()
  const { m, product: p, shipping } = d
  const price = p.discountedPrice ?? p.price
  const colors: any[] = Array.isArray(p.colors) ? p.colors : []
  const colorNames = colors.map((c) => c?.name).filter(Boolean)
  const sizes = Array.from(
    new Set(colors.flatMap((c) => (c?.sizes ?? []).filter((s: any) => (s?.quantity ?? 0) > 0).map((s: any) => String(s.size)))),
  ).sort()
  // Same rule as the catalogue cards: a union of sizes across colours reads like a range the
  // model does not actually come in, so only a uniform set is printed as the model's sizes.
  const sizesPerColorUniform = new Set(
    colors
      .map((c: any) => (c?.sizes ?? []).filter((s: any) => (s?.quantity ?? 0) > 0).map((s: any) => String(s.size)).sort().join(","))
      .filter(Boolean),
  ).size <= 1
  const imgs = Array.from(new Set([p.image, ...colors.map((c) => c?.image)].filter(Boolean))).slice(0, 4) as string[]
  const path = `/${m.slug}`
  const kw = kindWord(p)
  const name = `كوتشي ${m.nameAr}${kw ? ` ${kw}` : ""}`

  return (
    <PageShell narrow={false}>
      <JsonLd data={productJsonLd({ ...p, title: `${name} رجالي (${m.nameEn})` }, `/products/${p._id}`, shipping)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "الرئيسية", path: "/" }, { name: "كل الكوتشيات", path: "/products" }, { name, path }])} />

      <header className="space-y-2">
        <h1 className="text-[26px] font-extrabold text-slate-900 md:text-3xl">
          {name} ({m.nameEn})
        </h1>
        <p className="text-[14px] leading-relaxed text-slate-600">
          {name} رجالي بسعر {egp(price)} جنيه.
          {colorNames.length > 0 && <> الألوان المتاحة: {colorNames.join("، ")}.</>}
          {sizes.length > 0
            ? (sizesPerColorUniform
                ? <> المقاسات المتاحة دلوقتي: {sizes.join("، ")}.</>
                : <> المقاسات بتختلف حسب اللون، وشوف مقاسات كل لون في صفحة المنتج.</>)
            : <> المقاسات المتاحة بتتحدث أول بأول في صفحة المنتج.</>}
        </p>
      </header>

      <TierBlock product={p} className="mt-3" />

      {imgs.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {imgs.map((src, i) => (
            <div key={src} className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
              <Image src={src} alt={`${name} (${m.nameEn})${i > 0 && colorNames[i] ? ` ${colorNames[i]}` : ""}`} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover" priority={i === 0} />
            </div>
          ))}
        </div>
      )}

      {hasMirrorWording(p) && (
      <Card className="mt-5 p-5 space-y-3">
        <h2 className="text-[17px] font-extrabold text-slate-900">ميرور يعني إيه؟</h2>
        <p className="text-[14px] leading-relaxed text-slate-600">
          الميرور نفس شكل وتصميم الموديل الأصلي، بخامة كويسة لكنها مش خامة مصنع الماركة، وبسعر أقل بشكل واضح. مفيش علبة أو ملحقات الماركة، وفيه استبدال أو استرجاع خلال 14 يوم.
        </p>
        <Link href="/mirror" className="text-[13px] font-bold text-[#004ac6]">اعرف الفرق بين الميرور والأوريجينال</Link>
      </Card>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={`/products/${p._id}`} className="inline-flex h-12 items-center rounded-[0.875rem] bg-[#004ac6] px-8 text-sm font-extrabold text-white">اطلب {name} دلوقتي</Link>
        <Link href="/size-guide" className="inline-flex h-12 items-center rounded-[0.875rem] border border-slate-200 bg-white px-6 text-sm font-bold text-slate-800">جدول المقاسات</Link>
      </div>

      {brandOfModel(m.slug) && (
        <p className="mt-6 text-[13px] text-slate-600">
          <Link href={`/brand/${brandOfModel(m.slug)!.slug}`} className="font-bold text-[#004ac6]">
            كل موديلات {brandOfModel(m.slug)!.nameAr} ({brandOfModel(m.slug)!.nameEn})
          </Link>
        </p>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-[17px] font-extrabold text-slate-900">موديلات تانية</h2>
        <ul className="flex flex-wrap gap-2">
          {MODELS.filter((x) => x.slug !== m.slug).map((x) => (
            <li key={x.slug}><Link href={`/${x.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700">كوتشي {x.nameAr} ({x.nameEn})</Link></li>
          ))}
        </ul>
      </section>
    </PageShell>
  )
}
