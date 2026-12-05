import type { Metadata } from "next"
import { SITE_URL, fetchCategories } from "@/lib/seo"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const cats = await fetchCategories()
  const c = cats.find((x: any) => x?._id === id)
  if (!c?.name) return {}
  const title = `كوتشي ${c.name}: الأسعار والمقاسات | Mirvory`
  const description = `تصفح كوتشيات ${c.name} من ميرفوري مع السعر والألوان والمقاسات المتاحة، واطلب أونلاين مع الدفع عند الاستلام.`
  const url = `${SITE_URL}/categories/${id}`
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website", locale: "ar_EG", siteName: "Mirvory" } }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
