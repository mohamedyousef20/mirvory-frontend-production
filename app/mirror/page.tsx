import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"
import { isMirrorTier } from "@/lib/product-tiers"
import { TierBadge } from "@/components/tier-label"
import { PageShell, Card } from "@/components/stitch/PageKit"
import { WhatsAppHelpButton } from "@/components/whatsapp-help-button"

export const revalidate = 3600

const TITLE = "أحذية ميرور: كل الموديلات والأسعار والمقاسات | Mirvory"
const DESC =
  "يعني إيه حذاء ميرور وإيه الفرق بينه وبين الأوريجينال؟ شرح كامل للخامة والجودة والسعر، وكل موديلات الميرور عند ميرفوري بسعرها والمقاسات المتاحة لكل لون."

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ["ميرور", "كوتشي ميرور", "أحذية ميرور", "سنيكرز ميرور", "الفرق بين الميرور والأصلي", "Mirror sneakers Egypt", "Mirvory"],
  alternates: { canonical: `${SITE_URL}/mirror` },
  openGraph: { title: TITLE, description: DESC, url: `${SITE_URL}/mirror`, type: "website", locale: "ar_EG", siteName: "Mirvory" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC },
}

type Size = { size: string; quantity: number }
type Color = { name: string; value?: string; image?: string; available?: boolean; sizes?: Size[] }
type Product = {
  _id: string
  title: string
  price: number
  discountedPrice?: number
  discountPercentage?: number
  image?: string
  colors?: Color[]
}

const egp = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n))
const openSizes = (c?: Color) => (c?.sizes ?? []).filter((s) => (s.quantity ?? 0) > 0).map((s) => s.size)

const COMPARE: [string, string, string][] = [
  ["الشكل والتصميم", "مطابق لتصميم الماركة الأصلية", "من الماركة نفسها"],
  ["الخامة والتشطيب", "خامة كويسة، لكن مش خامة مصنع الماركة", "خامة المصنع الأصلي"],
  ["السعر", "أقل بشكل واضح", "أعلى (سعر الماركة + الاستيراد)"],
  ["العلبة والملحقات", "علبة عادية بدون ملحقات الماركة", "علبة وبوكس الماركة"],
  ["الضمان", "استبدال أو استرجاع خلال 14 يوم", "ضمان الماركة"],
  ["الاستخدام", "مناسب للاستخدام اليومي", "للي بيدور على الأصل نفسه"],
]

export default async function MirrorPage() {
  const all = (await fetchAllProducts()) as Product[]
  const products = all.filter((p) => p?._id && p?.title && isMirrorTier(p))

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "موديلات الميرور في ميرفوري",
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
    <PageShell narrow={false}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dbeafe] px-3.5 py-1 text-[12px] font-bold text-[#004ac6]">
          <span className="material-symbols-outlined text-[16px]">verified</span>
          شرح الميرور
        </span>
        <h1 className="text-[26px] font-extrabold leading-tight text-slate-900 md:text-3xl">أحذية ميرور</h1>
        <p className="text-[14px] leading-relaxed text-slate-600 md:text-[15px]">
          هنا الشرح الكامل: يعني إيه ميرور، وإيه الفرق بينه وبين الأوريجينال في الخامة والجودة والسعر، وتحته الموديلات اللي عندنا ميرور بسعرها والمقاسات المتاحة دلوقتي.
        </p>
      </header>

      <Card className="mt-5">
        <div className="space-y-3 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">يعني إيه ميرور؟</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            الميرور (Mirror) حذاء بنفس تصميم وشكل الماركة الأصلية، لكنه مش مصنوع بواسطة الماركة نفسها. يعني الشكل واللون والتفاصيل الخارجية قريبة جدًا من الأصلي، والسعر أقل بكتير.
          </p>
          <p className="text-sm leading-relaxed text-slate-600">
            الجودة بتختلف من موديل للتاني حسب الخامة والتشطيب، عشان كده إحنا بنعاين كل موديل بنفسنا قبل ما ينزل الموقع، وبنختار اللي خامته وتشطيبه قريبين من الأصلي. اللي بتشوفه في الصور هو اللي بيوصلك.
          </p>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="space-y-4 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">الفرق بين الميرور والأوريجينال</h2>
          <div className="overflow-hidden rounded-2xl border border-slate-100">
            <table className="w-full text-right text-[13px]">
              <thead className="bg-[#f7f9fb] text-[12px] font-bold text-slate-500">
                <tr>
                  <th className="p-3 font-bold"></th>
                  <th className="p-3 font-bold text-[#004ac6]">ميرور</th>
                  <th className="p-3 font-bold">أوريجينال</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([label, mirror, orig]) => (
                  <tr key={label} className="border-t border-slate-100 align-top">
                    <td className="p-3 font-bold text-slate-800">{label}</td>
                    <td className="p-3 text-slate-600">{mirror}</td>
                    <td className="p-3 text-slate-500">{orig}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[12px] leading-relaxed text-slate-500">
            باختصار: لو مهم عندك إن الحذاء يكون من الماركة نفسها، الميرور مش هو ده. لو مهم عندك الشكل والسعر والاستخدام اليومي، الميرور بيوفرلك فرق كبير في السعر.
          </p>
        </div>
      </Card>

      <section className="mt-8">
        <div className="mb-3">
          <h2 className="text-[20px] font-extrabold text-slate-900 md:text-2xl">موديلات الميرور عندنا</h2>
          <p className="mt-1 text-[13px] text-slate-500">السعر والمقاسات المتاحة بيتحدثوا من مخزون الموقع.</p>
          <Link href="/products" className="mt-1 inline-block text-[13px] font-bold text-[#004ac6]">كل المنتجات ←</Link>
        </div>

        {products.length === 0 ? (
          <Card>
            <p className="p-6 text-center text-sm text-slate-500">مفيش موديلات ميرور معروضة دلوقتي. شوف كل المنتجات من القايمة.</p>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const img = p.image || p.colors?.[0]?.image
              const hasDiscount = (p.discountPercentage ?? 0) > 0
              const unit = hasDiscount ? (p.discountedPrice ?? p.price) : p.price
              const colors = (p.colors ?? []).filter((c) => c?.name)
              return (
                <Card key={p._id} className="flex flex-col">
                  <Link href={`/products/${p._id}`} className="relative block aspect-[4/3] w-full bg-white">
                    {img && <Image src={img} alt={p.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-contain p-2" />}
                    {hasDiscount && (
                      <span className="absolute top-2 start-2 rounded-full bg-[#004ac6] px-2 py-0.5 text-[11px] font-bold text-white">
                        -{Math.round(p.discountPercentage ?? 0)}%
                      </span>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col gap-2 p-3.5">
                    <h3 className="text-[15px] font-extrabold leading-snug text-slate-900">
                      <Link href={`/products/${p._id}`}>
                        {p.title} <TierBadge product={p} className="align-middle" />
                      </Link>
                    </h3>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[16px] font-extrabold text-slate-900">{egp(unit)} ج.م</span>
                      {hasDiscount && <span className="text-[12px] text-slate-400 line-through">{egp(p.price)} ج.م</span>}
                    </div>
                    <div className="space-y-1">
                      {colors.length === 0 ? (
                        <span className="text-[12px] text-slate-500">المقاسات: اسألنا على واتساب</span>
                      ) : (
                        colors.map((c) => {
                          const sizes = openSizes(c)
                          return (
                            <div key={c.name} className="flex flex-wrap items-center gap-1.5 text-[12px]">
                              <span className="font-bold text-slate-700">{c.name}:</span>
                              {sizes.length > 0 ? (
                                sizes.map((sz) => (
                                  <span key={sz} className="rounded-md bg-[#f1f5f9] px-1.5 py-0.5 font-bold text-slate-700">{sz}</span>
                                ))
                              ) : (
                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-bold text-slate-400">نفذ</span>
                              )}
                            </div>
                          )
                        })
                      )}
                    </div>
                    <div className="mt-auto flex items-center gap-3 pt-1">
                      <Link href={`/products/${p._id}`} className="text-[12px] font-bold text-[#004ac6]">شوف الموديل ←</Link>
                      <Link href="/size-guide" className="text-[12px] font-bold text-slate-500">دليل المقاسات</Link>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <Card className="mt-6">
        <div className="space-y-2 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">قبل ما تشتري</h2>
          <ul className="space-y-1.5 text-sm leading-relaxed text-slate-600">
            <li>• تعاين الحذاء وتجرب المقاس قبل ما تدفع، والدفع عند الاستلام.</li>
            <li>• استبدال أو استرجاع خلال 14 يوم لو المقاس مش مناسب أو الحذاء مش زي الوصف.</li>
            <li>• شحن لكل المحافظات، وتقدر تتابع طلبك من الموقع.</li>
          </ul>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link href="/return-policy" className="text-[12px] font-bold text-[#004ac6]">سياسة الاستبدال والاسترجاع</Link>
            <span className="text-slate-300">|</span>
            <Link href="/faq" className="text-[12px] font-bold text-[#004ac6]">الأسئلة الشائعة</Link>
          </div>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="space-y-3 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">محتار بين موديلين أو مقاس؟</h2>
          <p className="text-sm leading-relaxed text-slate-600">ابعتلنا على واتساب وهنساعدك تختار الموديل والمقاس المناسب ليك.</p>
          <WhatsAppHelpButton className="w-full md:w-auto" label="اسألنا على واتساب" message="مرحبًا، عايز أسأل عن موديلات الميرور والمقاسات" />
        </div>
      </Card>
    </PageShell>
  )
}
