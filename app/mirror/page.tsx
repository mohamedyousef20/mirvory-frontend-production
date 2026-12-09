import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"
import { hasMirrorWording } from "@/lib/product-tiers"
import { TierBadge } from "@/components/tier-label"
import { MODELS } from "@/lib/seo-models"
import { PageShell, Card } from "@/components/stitch/PageKit"
import { WhatsAppHelpButton } from "@/components/whatsapp-help-button"

export const revalidate = 3600

const TITLE = "كوتشي ميرور في مصر: فيتنامي ولا مستورد ولا درجة أولى؟ | Mirvory"
const DESC =
  "كوتشي ميرور في مصر: إيه الفرق بين الفيتنامي والمستورد ودرجة أولى؟ الخامة والتشطيب والسعر، وإزاي تفرّق بنفسك، وموديلات ميرفوري بأسعارها ومقاساتها، دفع عند الاستلام واستبدال 14 يوم."

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: [
    "كوتشي ميرور",
    "كوتشي ميرور مصر",
    "سنيكرز ميرور",
    "كوتشي فيتنامي",
    "كوتشي مستورد",
    "كوتشي ميرور درجة أولى",
    "شراء كوتشي ميرور اونلاين",
    "الفرق بين الميرور والأصلي",
    "Mirror sneakers Egypt",
    "Mirvory",
  ],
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

// The three labels buyers search with. Described as market usage, not as a claim about our stock.
const GRADES: { term: string; meaning: string }[] = [
  {
    term: "فيتنامي",
    meaning:
      "الكلمة دي بتتقال على الميرور المتصنع في فيتنام. ناس كتير في السوق بتفضّله على الميرور الصيني وبتعتبر خامته وتشطيبه أحسن، عشان كده سعره بيبقى أعلى في نفس الموديل.",
  },
  {
    term: "مستورد",
    meaning: "يعني الحذاء جاي من بره مصر، مش تصنيع محلي. في السوق الكلمة بتتقال على الميرور المستورد بشكل عام، من غير ما تحدد بلد التصنيع.",
  },
  {
    term: "درجة أولى",
    meaning: "أعلى درجة في الميرور: خامة وتشطيب أقرب للأصلي، وتفاصيل مضبوطة، وسعر أعلى من الميرور العادي في نفس الموديل.",
  },
]

const CHECKS: { title: string; text: string }[] = [
  {
    title: "الخياطة",
    text: "بص على الخياطة حوالين النعل وعلى الوش. الخياطة اللي ماشية في خط واحد من غير قطع علامة تشطيب أحسن، والمقطوعة أو المايلة علامة إن الحذاء استعجلوا فيه.",
  },
  {
    title: "الخامة",
    text: "الجلد أو الشبك لو ناشف ورقيق أو ريحته كيميائية قوية، مش درجة أولى. الدرجة الكويسة بتحس فيها إن الخامة طرية وشكلها مش لامع زيادة.",
  },
  {
    title: "النعل",
    text: "لوي الحذاء في إيدك: لو النعل خفيف وبيلف بسهولة زيادة عن اللزوم، مش هيقعد معاك. النعل المتماسك هو اللي بيفرق في الراحة والعمر.",
  },
  {
    title: "التفاصيل والشعارات",
    text: "الخطوط والأحرف والشعارات في الدرجة الأولى بتطلع مضبوطة ومتمركزة، مش مايلة ولا باهتة.",
  },
  {
    title: "اللبس نفسه",
    text: "جرب الحذاء وامشي خطوتين. الوزن والتوازن والإحساس جوه الحذاء بيفرقوا أكتر من أي كلمة مكتوبة على الصفحة.",
  },
]

const FAQ: { q: string; a: string }[] = [
  {
    q: "الكوتشي الميرور الفيتنامي أحسن من المستورد؟",
    a: "مش قاعدة ثابتة. الفيتنامي بيتقال على الميرور المتصنع في فيتنام، والمستورد كلمة أوسع بتشمل أي ميرور جاي من بره. اللي بيفرق فعلاً هو الخامة والتشطيب في الموديل اللي في إيدك، مش الاسم.",
  },
  {
    q: "إزاي أعرف إن الموديل اللي عندكم درجة أولى؟",
    a: "بنكتب على كل موديل اللي إحنا متأكدين منه بس. لو مفيش على الموديل إنه درجة أولى أو فيتنامي، يبقى إحنا مش بنقول كده عنه. تقدر تسألنا على واتساب عن أي موديل قبل ما تطلب.",
  },
  {
    q: "الميرور بيقعد معايا قد إيه؟",
    a: "الميرور مش حذاء الماركة الأصلية، فمش متوقع منه نفس عمر الأصلي، والفرق بيبان في الخامة والتشطيب. ولو الحذاء مش زي الوصف، عندك 14 يوم استبدال أو استرجاع.",
  },
  {
    q: "أقدر أشوف الحذاء وأجرب المقاس قبل ما أدفع؟",
    a: "أيوه. الدفع عند الاستلام، وتقدر تعاين الحذاء وتجرب المقاس مع المندوب قبل ما تدفع.",
  },
]

export default async function MirrorPage() {
  const all = (await fetchAllProducts()) as Product[]
  // Mirror claim comes from the owner himself: the tier he set, or "ميرور" in the product name he wrote.
  const products = all.filter((p) => p?._id && p?.title && hasMirrorWording(p))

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

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "كوتشي ميرور", item: `${SITE_URL}/mirror` },
    ],
  }

  return (
    <PageShell narrow={false}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <header className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dbeafe] px-3.5 py-1 text-[12px] font-bold text-[#004ac6]">
          <span className="material-symbols-outlined text-[16px]">verified</span>
          دليل الميرور
        </span>
        <h1 className="text-[26px] font-extrabold leading-tight text-slate-900 md:text-3xl">كوتشي ميرور في مصر: فيتنامي، مستورد، ودرجة أولى</h1>
        <p className="text-[14px] leading-relaxed text-slate-600 md:text-[15px]">
          لو بتدور على كوتشي ميرور في مصر، أكيد شفت نفس الكلام في كل متجر: «فيتنامي»، «مستورد»، «درجة أولى». الكلام ده بيتقال كتير وبمعاني مختلفة، عشان كده هنا هنشرح بالمصري يعني إيه ميرور، وإيه المقصود بالكلمات التلاتة دي، وإزاي تفرّق بنفسك قبل ما تشتري. وميرفوري بيقول على كل موديل اللي هو عليه بالظبط: الميرور ميرور، والأوريجنال أوريجنال.
        </p>
      </header>

      <Card className="mt-5">
        <div className="space-y-3 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">يعني إيه كوتشي ميرور؟</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            الميرور (Mirror) حذاء بنفس تصميم وشكل الماركة الأصلية، لكنه مش مصنوع بواسطة الماركة نفسها. يعني الشكل واللون والتفاصيل الخارجية قريبة جدًا من الأصلي، والسعر أقل بكتير.
          </p>
          <p className="text-sm leading-relaxed text-slate-600">
            الجودة بتختلف من موديل للتاني حسب الخامة والتشطيب، عشان كده إحنا بنعاين كل موديل بنفسنا قبل ما ينزل الموقع، وبنختار اللي خامته وتشطيبه قريبين من الأصلي. اللي بتشوفه في الصور هو اللي بيوصلك.
          </p>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="space-y-3 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">الفيتنامي والمستورد ودرجة أولى: إيه الفرق؟</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            التلات كلمات دول مش درجات رسمية من الماركة، ولا مقياس متفق عليه. دي كلمات السوق، وكل متجر بيستخدمها بطريقته. ده اللي بتتقال عليه عادة:
          </p>
          <dl className="space-y-3">
            {GRADES.map((g) => (
              <div key={g.term} className="rounded-2xl border border-slate-100 bg-[#f7f9fb] p-4">
                <dt className="text-[14px] font-extrabold text-slate-900">{g.term}</dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-slate-600">{g.meaning}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm leading-relaxed text-slate-600">
            عشان الأسماء دي مش مقياس، إحنا في ميرفوري بنكتب على كل موديل اللي إحنا متأكدين منه بس. مفيش موديل بنكتب عليه «فيتنامي» أو «درجة أولى» غير لما نكون عارفينها فعلاً، واللي مش متأكدين منه بنسيبه من غير كلام.
          </p>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="space-y-3 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">إزاي تعرف إن الكوتشي الميرور درجة أولى؟ 5 حاجات تبص عليها</h2>
          <ul className="space-y-2.5">
            {CHECKS.map((c) => (
              <li key={c.title} className="text-sm leading-relaxed text-slate-600">
                <span className="font-bold text-slate-800">{c.title}: </span>
                {c.text}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card className="mt-4">
        <div className="space-y-4 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">الفرق بين الميرور والأوريجنال</h2>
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

      <Card className="mt-4">
        <div className="space-y-3 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">أسعار كوتشي ميرور في مصر</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            سعر الميرور في السوق بيتحرك بين حوالي ألف جنيه للميرور البسيط، وفوق الـ2,000 جنيه للميرور بدرجة أعلى في نفس الموديل. اللي بيفرق في السعر: الخامة، التشطيب، صعوبة الموديل، والكمية المتاحة.
          </p>
          <p className="text-sm leading-relaxed text-slate-600">
            إحنا في ميرفوري ماشيين على قاعدة واحدة: جودة بسعر معقول. مش بننزل لأرخص حاجة في السوق، ومش بنبيع بأغلى سعر. موديلات الميرور اللي عندنا دلوقتي بين 1,200 و2,000 جنيه، والسعر والمقاسات بيتحدثوا من مخزون الموقع.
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

        <div className="mt-4">
          <p className="mb-2 text-[13px] font-bold text-slate-700">الموديلات بالتفصيل:</p>
          <ul className="flex flex-wrap gap-2">
            {MODELS.map((m) => (
              <li key={m.slug}>
                <Link href={`/${m.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700">
                  كوتشي {m.nameAr} ({m.nameEn})
                </Link>
              </li>
            ))}
          </ul>
        </div>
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
        <div className="space-y-4 p-5 md:p-6">
          <h2 className="text-[17px] font-extrabold text-slate-900">أسئلة سريعة عن الميرور</h2>
          <dl className="space-y-3">
            {FAQ.map((f) => (
              <div key={f.q}>
                <dt className="text-[14px] font-extrabold text-slate-900">{f.q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-600">{f.a}</dd>
              </div>
            ))}
          </dl>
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
