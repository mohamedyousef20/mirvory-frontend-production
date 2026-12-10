// Page-level SEO copy (Arabic first, English in parentheses) and JSON-LD builders.
// Pure data/functions: safe to import from server components and layouts.
import type { Metadata } from "next"
import { SITE_URL } from "@/lib/seo"
import { getTier } from "@/lib/product-tiers"

export const BRAND = "Mirvory"

export type PageSeo = { title: string; description: string; path: string }

export const PAGE_SEO = {
  home: {
    path: "/",
    title: "كوتشي رجالي في مصر: ميرور وأوريجنال، أسعار ومقاسات | Mirvory",
    description:
      "تسوق كوتشي رجالي ميرور وأوريجنال: إير فورس ونيو بالانس 9060 وأسيكس وديور. شوف الصور والأسعار والمقاسات واطلب أونلاين مع الدفع عند الاستلام.",
  },
  products: {
    path: "/products",
    title: "كل الكوتشيات الرجالي: الأسعار والمقاسات | Mirvory",
    description:
      "تصفح كل كوتشيات ميرفوري الرجالي مع السعر والألوان والمقاسات المتاحة من 41 إلى 45. اختار موديلك واطلب أونلاين.",
  },
  mirror: {
    path: "/mirror",
    title: "كوتشي ميرور في مصر: فيتنامي ولا مستورد ولا درجة أولى؟ | Mirvory",
    description:
      "كوتشي ميرور في مصر: إيه الفرق بين الفيتنامي والمستورد ودرجة أولى؟ الخامة والتشطيب والسعر، وإزاي تفرّق بنفسك، وموديلات ميرفوري بأسعارها ومقاساتها، دفع عند الاستلام واستبدال 14 يوم.",
  },
  sizeGuide: {
    path: "/size-guide",
    title: "جدول مقاسات الكوتشي: إزاي تختار مقاسك (Size Guide) | Mirvory",
    description:
      "جدول مقاسات الكوتشي من 41 إلى 45 بالسنتيمتر. قيس رجلك في البيت واعرف المقاس الصح قبل ما تطلب.",
  },
  returnPolicy: {
    path: "/return-policy",
    title: "سياسة الاستبدال والاسترجاع | Mirvory",
    description: "شروط استبدال واسترجاع الكوتشي من ميرفوري، والمدة، وإزاي تقدم الطلب.",
  },
  faq: {
    path: "/faq",
    title: "الأسئلة الشائعة: الطلب والشحن والمقاسات والميرور | Mirvory",
    description: "إجابات على أكتر أسئلة العملاء عن الطلب والدفع والشحن والاستبدال وجودة الميرور.",
  },
  about: {
    path: "/about",
    title: "عن ميرفوري: متجر كوتشي رجالي في مصر | Mirvory",
    description: "تعرّف على ميرفوري، متجر كوتشي رجالي ميرور وأوريجنال: إزاي بنختار الموديلات وإزاي بنوصل لحد باب بيتك.",
  },
  contact: {
    path: "/contact",
    title: "تواصل مع ميرفوري: واتساب والدعم | Mirvory",
    description: "كلمنا على واتساب أو على إيميل الدعم لأي استفسار عن طلبك أو المقاس أو المنتج.",
  },
  offers: {
    path: "/offers",
    title: "عروض وخصومات الكوتشي | Mirvory",
    description: "أحدث عروض وخصومات ميرفوري على الكوتشي الرجالي لفترة محدودة.",
  },
  help: {
    path: "/help",
    title: "مركز المساعدة: الطلب والشحن والاستبدال | Mirvory",
    description: "مساعدة سريعة في تتبع الطلب والمقاسات والشحن والاستبدال من ميرفوري.",
  },
} satisfies Record<string, PageSeo>

export function buildMetadata(p: PageSeo): Metadata {
  const url = `${SITE_URL}${p.path === "/" ? "" : p.path}`
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: url },
    openGraph: { title: p.title, description: p.description, url, type: "website", locale: "ar_EG", siteName: BRAND },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
  }
}

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND,
      alternateName: "ميرفوري",
      url: SITE_URL,
      logo: `${SITE_URL}/Mirvory-logo.png`,
      contactPoint: [
        { "@type": "ContactPoint", contactType: "customer support", email: "support.mirvory@gmail.com", telephone: "+201060167568", areaServed: "EG", availableLanguage: ["ar"] },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: BRAND,
      inLanguage: "ar",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  }
}

export type ShippingInfo = { fee: number; freeMinimum: number; freeEnabled: boolean } | null

// Shipping and return terms for the Offer. Read from the store's own settings and policy
// constants so the schema cannot drift from what the checkout and the return page say.
export function offerTerms(shipping: ShippingInfo) {
  const terms: Record<string, unknown> = {
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "EG",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnMethod: "https://schema.org/ReturnByMail",
    },
  }
  if (shipping) {
    const base = {
      "@type": "OfferShippingDetails",
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "EG" },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
        transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 5, unitCode: "DAY" },
      },
    }
    const list: Record<string, unknown>[] = []
    if (shipping.freeEnabled && shipping.freeMinimum > 0) {
      list.push({
        ...base,
        shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "EGP" },
        eligibleTransactionVolume: { "@type": "PriceSpecification", minPrice: shipping.freeMinimum, priceCurrency: "EGP" },
      })
    }
    list.push({ ...base, shippingRate: { "@type": "MonetaryAmount", value: shipping.fee, currency: "EGP" } })
    terms.shippingDetails = list
  }
  return terms
}

export function productJsonLd(p: any, urlPath: string, shipping: ShippingInfo = null) {
  const price = Math.round(p.discountedPrice ?? p.price ?? 0)
  const colors: any[] = Array.isArray(p.colors) ? p.colors : []
  const images = Array.from(new Set([p.image, ...colors.map((c) => c?.image)].filter(Boolean)))
  const inStock = colors.some((c) => (c?.sizes ?? []).some((s: any) => (s?.quantity ?? 0) > 0)) || (p.quantity ?? 0) > 0
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: String(p.description || p.title).replace(/\s+/g, " ").trim().slice(0, 300),
    image: images,
    sku: String(p._id),
    brand: { "@type": "Brand", name: BRAND },
    ...(getTier(p) ? { additionalProperty: [{ "@type": "PropertyValue", name: "مستوى الجودة", value: getTier(p)!.label }] } : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}${urlPath}`,
      priceCurrency: "EGP",
      price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      ...offerTerms(shipping),
    },
  }
}

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
}
