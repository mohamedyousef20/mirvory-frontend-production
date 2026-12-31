"use client"

import { useLanguage } from "@/components/language-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { CheckCircle, Shield, Scale, Info } from "lucide-react"

const sections = [
  {
    id: "definitions",
    titleEn: "Definitions",
    titleAr: "التعريفات",
    icon: Info,
    contentEn: [
      "Mirvory is an online store that sells its own products (mirror and original sneakers) directly to customers.",
      "User refers to any visitor or buyer who uses the store.",
      "Services include browsing, carts, checkout, reviews, notifications, loyalty points, returns and pickup points.",
    ],
    contentAr: [
      "Mirvory: متجر إلكتروني مصري بيبيع منتجاته بنفسه (كوتشيات ميرور وأوريجنال) للعملاء مباشرة.",
      "المستخدم: أي شخص يستخدم المتجر كمشتري أو زائر.",
      "الخدمات: كل الميزات زي عرض المنتجات، السلة، الدفع، التقييمات، الإشعارات، نظام النقاط، الاسترجاع ونقاط الاستلام.",
    ],
  },
  {
    id: "consent",
    titleEn: "Acceptance",
    titleAr: "الموافقة على الشروط",
    icon: CheckCircle,
    contentEn: [
      "Using Mirvory implies acceptance of these terms. If you disagree, stop using the store.",
      "Mirvory may update the Terms at any time, and continued use means acceptance of changes.",
    ],
    contentAr: [
      "استخدامك لـ Mirvory يعني قبولك لهذه الشروط، وفي حال عدم الموافقة يجب التوقف عن استخدام المتجر.",
      "يحق لـ Mirvory تعديل الشروط، واستمرار الاستخدام بعد التعديل يُعد قبولاً لها.",
    ],
  },
  {
    id: "eligibility",
    titleEn: "Eligibility & Accounts",
    titleAr: "الأهلية والحساب",
    icon: Shield,
    contentEn: [
      "You must be legally eligible to create an account.",
      "Provide accurate registration information and keep your credentials secure.",
      "Verification may be required for security purposes.",
    ],
    contentAr: [
      "يجب أن يكون المستخدم مؤهلاً قانونياً لإنشاء حساب.",
      "يجب إدخال بيانات صحيحة والحفاظ على سرية الحساب.",
      "قد يتم طلب التحقق من البيانات لأسباب أمنية.",
    ],
  },
  {
    id: "products",
    titleEn: "Products, Pricing & Payments",
    titleAr: "المنتجات والدفع",
    icon: Scale,
    contentEn: [
      "Mirvory owns the products it lists and is responsible for their descriptions, availability and accuracy.",
      "Each product states its grade (mirror or original), its specifications, its price and the sizes available.",
      "Prices are in Egyptian pounds and include everything shown on the product page. Shipping is shown separately before you confirm the order.",
      "Payment methods: cash on delivery, InstaPay transfer, or Vodafone Cash transfer. Bank cards are not accepted yet.",
      "Paying by InstaPay or Vodafone Cash gives 5% off the products. The discount is applied to the products only, not to shipping.",
      "For online transfers, you upload the receipt on the order page and we confirm the money arrived before shipping.",
    ],
    contentAr: [
      "Mirvory هو اللي بيملك المنتجات المعروضة وهو المسؤول عن وصفها وتوفرها ودقتها.",
      "كل منتج مكتوب عليه درجته (ميرور أو أوريجنال) ومواصفاته وسعره والمقاسات المتاحة.",
      "الأسعار بالجنيه المصري وبتشمل اللي مكتوب في صفحة المنتج. رسوم الشحن بتظهر منفصلة قبل تأكيد الطلب.",
      "طرق الدفع: الدفع عند الاستلام، أو تحويل على إنستاباي، أو تحويل على فودافون كاش. الدفع بالكروت البنكية غير متاح حالياً.",
      "الدفع بإنستاباي أو فودافون كاش بيدّي خصم 5% على المنتجات، والخصم بيتحسب على المنتجات فقط ومش على الشحن.",
      "في حالة التحويل أونلاين، بترفع صورة الإيصال على صفحة الطلب، وإحنا بنتأكد من وصول المبلغ قبل الشحن.",
    ],
  },
  {
    id: "trust",
    titleEn: "Returns & Protection",
    titleAr: "الاسترجاع والحماية",
    icon: CheckCircle,
    contentEn: [
      "You can inspect the product and try the size with the courier before paying.",
      "Returns and exchanges are accepted within 14 days of delivery, under the terms on the return policy page.",
      "Misuse of ratings or fake claims is strictly prohibited.",
    ],
    contentAr: [
      "تقدر تعاين المنتج وتجرب المقاس مع المندوب قبل ما تدفع.",
      "الاسترجاع والاستبدال متاحين خلال 14 يوم من الاستلام، حسب الشروط المكتوبة في صفحة سياسة الاستبدال والاسترجاع.",
      "يُمنع تماماً إساءة استخدام التقييمات أو تقديم بلاغات كاذبة.",
    ],
  },
  {
    id: "shipping",
    titleEn: "Shipping & Delivery",
    titleAr: "الشحن والتوصيل",
    icon: Info,
    contentEn: [
      "Mirvory ships its own orders through its shipping partner to all governorates in Egypt.",
      "Estimated delivery is 24-48 hours for Cairo and Giza, 48-72 for Delta and Canal, 72-96 for Upper Egypt, and up to 120 hours for remote areas. Times are estimates from the courier.",
      "Pickup points and verification codes may be used for secure delivery.",
    ],
    contentAr: [
      "Mirvory بيشحن طلباته بنفسه من خلال شركة الشحن لكل محافظات مصر.",
      "المدة التقديرية 24 – 48 ساعة للقاهرة والجيزة، 48 – 72 للدلتا والقناة، 72 – 96 للصعيد، وحتى 120 ساعة للمناطق البعيدة. المدة تقديرية من شركة الشحن.",
      "قد يتم استخدام نقاط استلام ورموز تحقق لضمان أمان التسليم.",
    ],
  },
  {
    id: "legal",
    titleEn: "Liability & Termination",
    titleAr: "المسؤولية وإنهاء الحساب",
    icon: Shield,
    contentEn: [
      "Mirvory sells and ships its own products and handles its own returns; it is not an intermediary between buyers and sellers.",
      "Accounts may be suspended in case of fraud or policy violations.",
      "Disputes are handled according to applicable local regulations.",
    ],
    contentAr: [
      "Mirvory هو البائع: بيبيع منتجاته ويشحنها ويتولى استرجاعها، ومش وسيط بين بائع ومشتري.",
      "يمكن إيقاف الحسابات في حال المخالفة أو الاحتيال.",
      "تتم معالجة النزاعات وفق القوانين المحلية المعمول بها.",
    ],
  },
]
export default function TermsAndConditionsPage() {
  const { language } = useLanguage()
  const isArabic = language === "ar"

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <Badge variant="outline" className="px-4 py-1 text-sm">
          {isArabic ? "مستند قانوني" : "Legal Document"}
        </Badge>
        <div className="space-y-3">
          <h1 className={cn("text-3xl font-bold tracking-tight", isArabic && "font-[Cairo]")}
            dir={isArabic ? "rtl" : "ltr"}
          >
            {isArabic ? "شروط الاستخدام - Mirvory" : "Mirvory Terms of Service"}
          </h1>
          <p className="text-muted-foreground" dir={isArabic ? "rtl" : "ltr"}>
            {isArabic
              ? "آخر تحديث: 31 ديسمبر 2026"
              : "Last updated: 31 December 2026"}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle dir={isArabic ? "rtl" : "ltr"}>
            {isArabic ? "ملخص سريع" : "Quick Highlights"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border bg-muted/40 p-4" dir={isArabic ? "rtl" : "ltr"}>
              <h3 className="text-sm font-semibold text-muted-foreground">
                {isArabic ? "معلومات الشحن" : "Shipping"}
              </h3>
              <p className="text-sm">
                {isArabic
                  ? "بنشحن لكل محافظات مصر من خلال شركة شحن، والمدة التقديرية من 24 لـ 120 ساعة حسب المحافظة. رسوم الشحن بتظهر قبل تأكيد الطلب."
                  : "We ship to every governorate in Egypt through our courier; estimated delivery is 24 to 120 hours depending on the governorate. The shipping fee is shown before you confirm the order."}
              </p>
            </div>
            <div className="rounded-lg border bg-muted/40 p-4" dir={isArabic ? "rtl" : "ltr"}>
              <h3 className="text-sm font-semibold text-muted-foreground">
                {isArabic ? "الدفع" : "Payment"}
              </h3>
              <p className="text-sm">
                {isArabic
                  ? "دفع عند الاستلام، أو تحويل إنستاباي/فودافون كاش بخصم 5% على المنتجات. مفيش دفع بالكروت حالياً."
                  : "Cash on delivery, or InstaPay / Vodafone Cash transfer with 5% off the products. No card payments yet."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        {sections.map((section) => {
          const Icon = section.icon
          const content = isArabic ? section.contentAr : section.contentEn
          const title = isArabic ? section.titleAr : section.titleEn

          return (
            <Card key={section.id} id={section.id} className="scroll-mt-20">
              <CardHeader className="flex flex-row items-center gap-3" dir={isArabic ? "rtl" : "ltr"}>
                <div className="rounded-full bg-primary/10 p-2 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3" dir={isArabic ? "rtl" : "ltr"}>
                  {content.map((paragraph, idx) => (
                    <li key={idx} className="text-muted-foreground leading-relaxed">
                      {paragraph}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardContent className="space-y-4" dir={isArabic ? "rtl" : "ltr"}>
          <h3 className="text-lg font-semibold">
            {isArabic ? "التواصل والدعم" : "Need to reach us?"}
          </h3>
          <p className="text-muted-foreground">
            {isArabic
              ? "للأسئلة القانونية أو التعاقدية راسلنا على support.mirvory@gmail.com أو استخدم صفحة الاتصال."
              : "For legal or commercial queries, email support.mirvory@gmail.com or use the contact form."}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
