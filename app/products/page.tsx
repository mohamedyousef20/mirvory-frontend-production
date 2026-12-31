import { buildMetadata, PAGE_SEO, JsonLd } from "@/lib/seo-pages"
import { SideAds } from "@/components/side-ads"
import { ProductGrid } from "@/components/product-grid"
import { CatalogMobile } from "@/components/stitch/catalog-mobile"
import { CatalogIndex } from "@/components/seo/CatalogIndex"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"

export const revalidate = 3600

const API = (process.env.NEXT_PUBLIC_API_URL || SITE_URL).replace(/\/$/, "")

// The category name for a ?category= link, so the page never labels a category with another one's title.
async function categoryName(id: string): Promise<string | null> {
  try {
    const r = await fetch(`${API}/api/categories`, { next: { revalidate: 3600 } })
    const list = await r.json()
    const rows = Array.isArray(list) ? list : list?.data || []
    const found = rows.find((c: any) => String(c?._id) === String(id))
    return found?.name ? String(found.name) : null
  } catch {
    return null
  }
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const base = buildMetadata(PAGE_SEO.products)
  const sp = await searchParams
  const id = sp?.category ? String(sp.category) : ""
  if (!id) return base
  const name = await categoryName(id)
  if (!name) return base
  return { ...base, title: `كوتشيات ${name}: الأسعار والمقاسات | Mirvory` }
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  // Server-rendered catalogue: the interactive grid above loads its data in the browser, so without
  // this block the page reaches search engines with no products and no links to them.
  const all = (await fetchAllProducts()) as any[]
  const products = all.filter((p) => p?._id && p?.title)

  const sp = await searchParams
  const categoryId = sp?.category ? String(sp.category) : ""
  const catName = categoryId ? await categoryName(categoryId) : null
  const inCategory = categoryId
    ? products.filter((p) => String(p?.category?._id ?? p?.category ?? "") === categoryId)
    : products
  // A category with nothing in it shows an empty shelf, never another category's products.
  const emptyCategory = Boolean(categoryId) && inCategory.length === 0
  const heading = catName ? `كوتشيات ${catName}` : "كل الكوتشيات"

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${heading} في ميرفوري`,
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
      <h1 className="sr-only">{heading}</h1>
      {emptyCategory ? (
        <div dir="rtl" className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-4 text-center">
          <h2 className="text-xl font-extrabold text-slate-900">{heading}</h2>
          <p className="mt-2 text-sm text-slate-500">لسه مفيش منتجات في القسم ده. شوف كل الكوتشيات من صفحة الأقسام.</p>
          <a href="/products" className="mt-5 rounded-full bg-[#004ac6] px-5 py-2.5 text-sm font-bold text-white">كل الكوتشيات</a>
        </div>
      ) : (
      <>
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

      </>
      )}

      <JsonLd data={itemList} />
      {!emptyCategory && <CatalogIndex heading="كل الموديلات والأسعار" />}
    </>
  )
}
