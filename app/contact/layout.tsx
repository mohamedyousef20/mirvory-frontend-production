import { buildMetadata, PAGE_SEO } from "@/lib/seo-pages"

export const metadata = buildMetadata(PAGE_SEO.contact)

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
