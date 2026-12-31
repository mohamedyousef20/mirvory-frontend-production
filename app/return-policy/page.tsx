"use client"

import { PageShell, Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/stitch/PageKit"

import Link from "next/link"
import { useLanguage } from "@/components/language-provider"
import { cn } from "@/lib/utils"
import {
    RotateCcw,
    PackageCheck,
    AlertCircle,
    Truck,
    ShieldCheck,
} from "lucide-react"

const trustedRules = [
    {
        icon: ShieldCheck,
        titleAr: "منتج موثوق",
        titleEn: "Trusted Product",
        contentAr:
            "المنتجات الحاصلة على شارة (منتج موثوق) تم تقييمها وفق معايير الجودة والثقة الخاصة بمتجر Mirvory.",
        contentEn:
            "Products with the Trusted Product badge have been evaluated according to Mirvory's quality and trust standards.",
    },
    {
        icon: PackageCheck,
        titleAr: "ضمان المطابقة",
        titleEn: "Matching Guarantee",
        contentAr:
            "في حالة وجود اختلاف جوهري بين المنتج المستلم والوصف أو الصور المعروضة، يمكن للعميل تقديم طلب إرجاع أو استبدال.",
        contentEn:
            "If there is a significant difference between the delivered product and the displayed description or images, the customer may request a return or exchange.",
    },
    {
        icon: RotateCcw,
        titleAr: "إرجاع واستبدال",
        titleEn: "Returns & Exchanges",
        contentAr:
            "يمكن طلب الإرجاع أو الاستبدال خلال 14 يوم من تاريخ الاستلام وفق شروط وأحكام المتجر.",
        contentEn:
            "Returns or exchanges may be requested within 14 days of delivery, subject to the store's terms and conditions.",
    },
]

export default function ReturnPolicyPage() {
    const { language } = useLanguage()
    const isArabic = language === "ar"

    return (
        <PageShell>
        <div className="space-y-8 pb-12">
            <div className="text-center space-y-4">
                <Badge>
                    {isArabic ? "المنتجات الموثوقة" : "Trusted Products"}
                </Badge>

                <h1
                    className={cn(
                        "text-3xl font-bold",
                        isArabic && "font-[Cairo]"
                    )}
                >
                    {isArabic
                        ? "سياسة المنتجات الموثوقة"
                        : "Trusted Products Policy"}
                </h1>

                <p className="text-slate-500 max-w-2xl mx-auto">
                    {isArabic
                        ? "توضح هذه الصفحة المزايا والسياسات الإضافية المطبقة على المنتجات الحاصلة على شارة (منتج موثوق) داخل متجر Mirvory."
                        : "This page explains the additional benefits and policies applied to products carrying the Trusted Product badge on Mirvory."}
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                {trustedRules.map((rule, idx) => {
                    const Icon = rule.icon

                    return (
                        <Card
                            key={idx}
                            className="border-t-4 border-t-primary"
                        >
                            <CardHeader className="pb-2">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                                    <Icon className="w-5 h-5 text-primary" />
                                </div>

                                <CardTitle className="text-lg">
                                    {isArabic
                                        ? rule.titleAr
                                        : rule.titleEn}
                                </CardTitle>
                            </CardHeader>

                            <CardContent>
                                <p className="text-sm text-slate-500 leading-relaxed">
                                    {isArabic
                                        ? rule.contentAr
                                        : rule.contentEn}
                                </p>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>
                        {isArabic
                            ? "ماذا تعني شارة المنتج الموثوق؟"
                            : "What Does the Trusted Product Badge Mean?"}
                    </CardTitle>
                </CardHeader>

                <CardContent>
                    <ul
                        className="space-y-3 text-slate-500"
                        dir={isArabic ? "rtl" : "ltr"}
                    >
                        <li>
                            {isArabic
                                ? "المنتج اجتاز معايير الجودة الخاصة بمتجر Mirvory."
                                : "The product has passed Mirvory quality standards."}
                        </li>

                        <li>
                            {isArabic
                                ? "تمت مراجعة سجل المنتج وتقييماته قبل إدراجه."
                                : "The product's record and reviews were reviewed before it was listed."}
                        </li>

                        <li>
                            {isArabic
                                ? "يتمتع المنتج بمزايا إضافية في الإرجاع والاستبدال وفق سياسة المتجر."
                                : "The product benefits from additional return and exchange privileges according to store policy."}
                        </li>

                        <li>
                            {isArabic
                                ? "الحصول على الشارة لا يعني ضماناً مطلقاً أو التزاماً يتجاوز شروط وأحكام المتجر."
                                : "The badge does not constitute an absolute guarantee and remains subject to the store's terms and conditions."}
                        </li>
                    </ul>
                </CardContent>
            </Card>

            <Card className="bg-muted/20">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Truck className="w-5 h-5 text-primary" />

                        {isArabic
                            ? "كيفية طلب الإرجاع أو الاستبدال"
                            : "How to Request a Return or Exchange"}
                    </CardTitle>
                </CardHeader>

                <CardContent>
                    <ol
                        className="list-decimal list-inside space-y-3 text-slate-500"
                        dir={isArabic ? "rtl" : "ltr"}
                    >
                        <li>
                            {isArabic
                                ? "افتح صفحة الإرجاع من هنا، واكتب رقم الطلب ورقم الموبايل اللي طلبت بيهم — مش محتاج حساب."
                                : "Open the returns page here and enter your order number and phone - no account needed."}
                        </li>

                        <li>
                            {isArabic
                                ? "اختار المنتج اللي عايز ترجّعه أو تستبدله."
                                : "Pick the item you want to return or exchange."}
                        </li>

                        <li>
                            {isArabic
                                ? "لو عندك حساب، تقدر تدخل من «طلباتي» وتختار الطلب من هناك بدل رقم الطلب."
                                : "If you have an account, you can sign in and pick the order from your orders page instead."}
                        </li>

                        <li>
                            {isArabic
                                ? "حدد السبب وأرفق الصور عند الحاجة."
                                : "Select the reason and attach photos if necessary."}
                        </li>

                        <li>
                            {isArabic
                                ? "سيتم مراجعة الطلب وإشعارك بالخطوات التالية."
                                : "Your request will be reviewed and you will be notified of the next steps."}
                        </li>
                    </ol>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-primary" />

                        {isArabic
                            ? "حالات عدم قبول الإرجاع"
                            : "Non-Eligible Return Cases"}
                    </CardTitle>
                </CardHeader>

                <CardContent>
                    <ul
                        className="space-y-3 text-slate-500"
                        dir={isArabic ? "rtl" : "ltr"}
                    >
                        <li>
                            {isArabic
                                ? "المنتجات المتضررة نتيجة سوء الاستخدام."
                                : "Products damaged due to misuse."}
                        </li>

                        <li>
                            {isArabic
                                ? "المنتجات التي تم استخدامها بشكل واضح بعد الاستلام."
                                : "Products showing clear signs of use after delivery."}
                        </li>

                        <li>
                            {isArabic
                                ? "الطلبات المقدمة بعد انتهاء فترة الإرجاع المحددة."
                                : "Requests submitted after the return period expires."}
                        </li>
                    </ul>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>
                        {isArabic ? "مين بيتحمل تكلفة شحن الإرجاع؟" : "Who pays the return shipping?"}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-slate-500 leading-relaxed" dir={isArabic ? "rtl" : "ltr"}>
                        {isArabic
                            ? "تكلفة شحن الإرجاع على العميل، إلا لو العيب من عندنا أو المنتج وصل مختلف عن الوصف والصور المعروضة، فإحنا اللي بنتحملها."
                            : "The customer pays the return shipping, unless the fault is ours or the item does not match the description and photos shown - then we cover it."}
                    </p>
                </CardContent>
            </Card>

            <div className="rounded-lg border border-[#004ac6]/20 bg-[#004ac6]/5 p-6 text-center">
                <h3 className="mb-2 font-semibold">
                    {isArabic ? "عايز تبدأ طلب إرجاع أو استبدال؟" : "Start a return or exchange"}
                </h3>
                <p className="mb-4 text-sm text-slate-500">
                    {isArabic
                        ? "مش محتاج حساب: اكتب رقم الطلب ورقم الموبايل اللي طلبت بيهم واختار المنتج."
                        : "No account needed: enter your order number and phone, then pick the item."}
                </p>
                <Link
                    href="/returns"
                    className="inline-block rounded-full bg-[#004ac6] px-5 py-2.5 text-sm font-bold text-white"
                >
                    {isArabic ? "ابدأ طلب إرجاع" : "Start a return"}
                </Link>
            </div>

            <div className="text-center p-6 border rounded-lg">
                <h3 className="font-semibold mb-2">
                    {isArabic
                        ? "هل لديك استفسار؟"
                        : "Need Assistance?"}
                </h3>

                <p className="text-sm text-slate-500 mb-4">
                    {isArabic
                        ? "يمكنك التواصل مع فريق الدعم للمساعدة."
                        : "You can contact our support team for assistance."}
                </p>

                <Badge
                    variant="secondary"
                    className="px-4 py-2 text-md"
                >
                    support.mirvory@gmail.com
                </Badge>
            </div>
        </div>
        </PageShell>
    )
}