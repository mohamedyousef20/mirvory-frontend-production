// Server-rendered catalogue index: the product cards and the model-page links a crawler
// needs to see in the HTML. The interactive grids on the home page and /products load their
// data in the browser, so without this block those pages reach search engines with no
// product links at all.
import Link from "next/link"
import Image from "next/image"
import { fetchAllProducts } from "@/lib/seo"
import { MODELS } from "@/lib/seo-models"

const egp = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n))

// Sizes live inside each colour, so a model can have 41 and 44 in one colour and 43 in another.
// Printing the union reads like "this model comes in 41-45", which is not what a buyer gets,
// so a model whose colours differ says the sizes depend on the colour instead.
const sizesUniform = (colors: any[]): boolean => {
  const sets = (Array.isArray(colors) ? colors : [])
    .map((c: any) => (c?.sizes ?? []).filter((s: any) => (s?.quantity ?? 0) > 0).map((s: any) => String(s.size)).sort().join(","))
    .filter(Boolean)
  return new Set(sets).size <= 1
}

const openSizesOf = (colors: any[]): string[] =>
  Array.from(
    new Set(
      (Array.isArray(colors) ? colors : []).flatMap((c: any) =>
        (c?.sizes ?? []).filter((s: any) => (s?.quantity ?? 0) > 0).map((s: any) => String(s.size))
      )
    )
  ).sort()

export async function CatalogIndex({
  heading = "كل الموديلات والأسعار",
  showModels = true,
}: {
  heading?: string
  showModels?: boolean
}) {
  const all = (await fetchAllProducts()) as any[]
  const products = all.filter((p) => p?._id && p?.title)

  return (
    <section dir="rtl" className="mx-auto max-w-7xl px-4 pb-12 pt-2 md:px-6">
      <h2 className="text-[20px] font-extrabold text-slate-900 md:text-2xl">{heading}</h2>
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
            const uniform = sizesUniform(p.colors)
            // Sizes are per colour, so a model's list is what is in stock across its colours.
            const colorCount = Array.isArray(p.colors) ? p.colors.length : 0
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
                    {sizes.length === 0
                      ? "المقاسات: اسألنا على واتساب"
                      : uniform || colorCount <= 1
                        ? `المقاسات المتاحة: ${sizes.join("، ")}`
                        : "المقاسات تختلف حسب اللون — شوف المقاسات في صفحة المنتج"}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {showModels && (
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
      )}
    </section>
  )
}
