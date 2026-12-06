import { buildMetadata, PAGE_SEO } from "@/lib/seo-pages"
import { OffersPage } from "@/components/offers-page"
import { SideAds } from "@/components/side-ads"

export const metadata = buildMetadata(PAGE_SEO.offers)

export default function Offers() {
  return (
    <>
      <OffersPage />
      <SideAds placement="offers" />
    </>
  )
}
