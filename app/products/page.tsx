import { buildMetadata, PAGE_SEO, JsonLd } from "@/lib/seo-pages"
import { SideAds } from "@/components/side-ads"
import { ProductGrid } from "@/components/product-grid"
import { CatalogMobile } from "@/components/stitch/catalog-mobile"
import { CatalogIndex } from "@/components/seo/CatalogIndex"
import { SITE_URL, fetchAllProducts } from "@/lib/seo"

export const metadata = buildMetadata(PAGE_SEO.products)
export const revalidate = 3600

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

      <JsonLd data={itemList} />
      <CatalogIndex heading="كل الموديلات والأسعار" />
    </>
  )
}
