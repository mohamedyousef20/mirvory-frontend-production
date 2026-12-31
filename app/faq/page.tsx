"use client"

import { PageShell, Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/stitch/PageKit"

import { useLanguage } from "@/components/language-provider";
import { cn } from "@/lib/utils"
import { JsonLd } from "@/lib/seo-pages"
import { HelpCircle, ShoppingBag, CreditCard, ShieldCheck } from "lucide-react"

const faqCategories = [
    {
        id: "general",
        titleAr: "أسئلة عامة",
        titleEn: "General Questions",
        icon: HelpCircle,
        faqs: [
            {
                qAr: "ما هي منصة ميرفورى (Mirvory)؟",
                qEn: "What is Mirvory?",
                aAr: "متجر مصري بنبيع فيه كوتشيات ميرور وأوريجنال. إحنا اللي بنجيب المنتجات وبنشحنها وبنستقبل الإرجاع — مش وسيط بين تجار. كل موديل مكتوب عليه درجته (ميرور أو أوريجنال) وسعره ومقاساته المتاحة، وتقدر تعاين وتجرب المقاس قبل ما تدفع.",
                aEn: "An Egyptian store selling mirror and original sneakers. We buy the products, ship them and handle returns ourselves - we are not an intermediary between sellers. Every model states its grade (mirror or original), price and available sizes, and you can inspect and try the size before paying."
            },
            {
                qAr: "كيف يمكنني التواصل مع الدعم الفني؟",
                qEn: "How can I contact technical support?",
                aAr: "يمكنك التواصل معنا عبر البريد الإلكتروني support.mirvory@gmail.com أو من خلال نموذج 'اتصل بنا' المتاح في الموقع.",
                aEn: "You can reach us via email at support.mirvory@gmail.com or through the 'Contact Us' form available on the website."
            }
        ]
    },
    {
        id: "buyers",
        titleAr: "الأسئلة الخاصة بالمشترين",
        titleEn: "Questions for Buyers",
        icon: ShoppingBag,
        faqs: [
            {
                qAr: "كيف أضمن جودة المنتج قبل الشراء؟",
                qEn: "How do I ensure product quality before buying?",
                aAr: "كل منتج مكتوب عليه درجته (ميرور أو أوريجنال) ومواصفاته بالتفصيل، وتقدر تعاين الحذاء وتجرب المقاس مع المندوب قبل ما تدفع. ولو المنتج مش عاجبك أو مختلف عن الوصف، ارفضه من غير ما تدفع حاجة.",
                aEn: "Each product states its grade (mirror or original) and full specifications, and you can inspect the shoe and try the size with the courier before paying. If it is not what you expected, refuse it and pay nothing."
            },
            {
                qAr: "ما هي سياسة الاسترجاع الخاصة بكم؟",
                qEn: "What is your return policy?",
                aAr: "يمكنك طلب إرجاع المنتج خلال 14 يوماً من تاريخ الاستلام إذا كان معيباً، أو غير مطابق للوصف والصور المعروضة، بشرط أن يكون في حالته الأصلية.",
                aEn: "You can request a return within 14 days of receipt if the product is defective or does not match the description and photos, provided it is in its original condition."
            },
            {
                qAr: "كم يستغرق شحن الطلب؟",
                qEn: "How long does shipping take?",
                aAr: "تختلف مدة الشحن حسب محافظتك، وهي 24 – 48 ساعة للقاهرة والجيزة، 48 – 72 ساعة للدلتا والقناة، 72 – 96 ساعة للصعيد، وحتى 120 ساعة للمناطق البعيدة (تقديرية من شركة الشحن).",
                aEn: "Shipping time depends on your governorate: 24-48 hours for Cairo and Giza, 48-72 for Delta and Canal, 72-96 for Upper Egypt, and up to 120 hours for remote areas (estimated by the courier)."
            }
        ]
    },
    {
        id: "payments",
        titleAr: "الدفع والمعاملات المالية",
        titleEn: "Payments & Transactions",
        icon: CreditCard,
        faqs: [
            {
                qAr: "ما هي طرق الدفع المتاحة؟",
                qEn: "What payment methods are available?",
                aAr: "الدفع عند الاستلام، أو تحويل على إنستاباي أو فودافون كاش. لو دفعت بإنستاباي أو فودافون كاش بتاخد خصم 5% على المنتجات. مش بنقبل كروت بنكية ولا بوابات دفع أونلاين حالياً.",
                aEn: "Cash on delivery, or a transfer by InstaPay or Vodafone Cash. Paying by InstaPay or Vodafone Cash gives you 5% off the products. We do not accept bank cards or online payment gateways yet."
            },
            {
                qAr: "إزاي أدفع بإنستاباي أو فودافون كاش؟",
                qEn: "How do I pay by InstaPay or Vodafone Cash?",
                aAr: "لما تختار الدفع أونلاين، بتظهرلك بيانات التحويل على صفحة الطلب، بتحوّل المبلغ وترفع صورة الإيصال، وإحنا بنتأكد إن المبلغ وصل وبعدها بنشحن الطلب. الخصم بيتحسب على المنتجات قبل الشحن.",
                aEn: "When you choose online payment, the transfer details appear on the order page. You transfer the amount and upload the receipt, we confirm the money arrived, then we ship. The discount applies to the products, not shipping."
            }
        ]
    },
]

export default function FAQPage() {
    const { language } = useLanguage()
    const isArabic = language === "ar"

    return (
        <PageShell>
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqCategories.flatMap((c) => c.faqs.map((f) => ({ "@type": "Question", name: f.qAr, acceptedAnswer: { "@type": "Answer", text: f.aAr } }))) }} />
        <div className="space-y-8 pb-10">
            <div className="text-center space-y-4">
                <Badge>
                    {isArabic ? "مركز المساعدة" : "Help Center"}
                </Badge>
                <div className="space-y-3">
                    <h1 className={cn("text-[26px] md:text-3xl font-extrabold tracking-tight text-slate-900", isArabic && "font-[Cairo]")}
                        dir={isArabic ? "rtl" : "ltr"}
                    >
                        {isArabic ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
                    </h1>
                    <p className="text-slate-500 max-w-2xl mx-auto" dir={isArabic ? "rtl" : "ltr"}>
                        {isArabic
                            ? "إليك الإجابات على أكثر الأسئلة شيوعاً حول الشراء والشحن وطرق الدفع في ميرفوري."
                            : "Here are the answers to the most common questions about buying, shipping and payments at Mirvory."}
                    </p>
                </div>
            </div>

            <div className="space-y-6">
                {faqCategories.map((category) => {
                    const Icon = category.icon
                    const categoryTitle = isArabic ? category.titleAr : category.titleEn

                    return (
                        <Card key={category.id} id={category.id} className="scroll-mt-20">
                            <CardHeader className="flex flex-row items-center gap-3 border-b bg-muted/20 pb-4" dir={isArabic ? "rtl" : "ltr"}>
                                <div className="rounded-full bg-primary/10 p-2 text-primary">
                                    <Icon className="h-5 w-5" />
                                </div>
                                <CardTitle className="text-xl">{categoryTitle}</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <div className="space-y-2.5" dir={isArabic ? "rtl" : "ltr"}>
                                    {category.faqs.map((faq, idx) => {
                                        const question = isArabic ? faq.qAr : faq.qEn
                                        const answer = isArabic ? faq.aAr : faq.aEn

                                        return (
                                            <details key={idx} className="group rounded-xl border border-slate-100 bg-slate-50/60 open:bg-white open:shadow-sm">
                                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[14px] font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
                                                    <span>{question}</span>
                                                    <span className="material-symbols-outlined text-[20px] text-slate-400 transition-transform group-open:rotate-180">expand_more</span>
                                                </summary>
                                                <p className="px-4 pb-4 text-[13px] leading-relaxed text-slate-600">{answer}</p>
                                            </details>
                                        )
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>

            <Card className="bg-primary/5 border-primary/20">
                <CardContent className="space-y-4 pt-6 text-center" dir={isArabic ? "rtl" : "ltr"}>
                    <ShieldCheck className="h-8 w-8 text-primary mx-auto" />
                    <h3 className="text-lg font-semibold">
                        {isArabic ? "لم تجد إجابة لسؤالك؟" : "Didn't find an answer to your question?"}
                    </h3>
                    <p className="text-slate-500 text-sm max-w-md mx-auto">
                        {isArabic
                            ? "فريق الدعم الفني الخاص بنا متواجد دائماً لمساعدتك. لا تتردد في التواصل معنا في أي وقت."
                            : "Our technical support team is always here to help. Feel free to contact us at any time."}
                    </p>
                </CardContent>
            </Card>
        </div>
        </PageShell>
    )
}