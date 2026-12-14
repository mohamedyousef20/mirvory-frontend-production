import { permanentRedirect } from "next/navigation"

// Category landing pages were replaced by the catalogue filtered by category. Send crawlers
// a real 308 instead of a client-side jump, so the URL never sits in the index as an empty page.
export default async function CategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  permanentRedirect(`/products?category=${encodeURIComponent(id)}`)
}
