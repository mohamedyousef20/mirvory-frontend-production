"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"

/** Footer in the Stitch design language: slate surface, Cairo, rounded-2xl cards, same trust icons as the home screen. */
const cols: { title: string; links: [string, string][] }[] = [
  { title: "تسوّق", links: [["كل المنتجات", "/products"], ["أحذية ميرور", "/mirror"], ["العروض", "/offers"], ["المفضلة", "/wishlist"], ["السلة", "/cart"]] },
  { title: "مساعدة", links: [["الأسئلة الشائعة", "/faq"], ["دليل المقاسات", "/size-guide"], ["تتبع طلباتي", "/orders"], ["اطلب منتجك", "/request-product"]] },
  { title: "السياسات", links: [["سياسة الاستبدال والاسترجاع", "/return-policy"], ["الشروط والأحكام", "/terms"], ["الخصوصية", "/privacy"]] },
]
// Sitewide links to the model pages: every page passes them a little of its weight,
// which is what lets a model page rank for its own model name.
const modelLinks: [string, string][] = [
  ["إير فورس", "/air-force"],
  ["نيو بالانس 9060", "/new-balance-9060"],
  ["أسيكس جيل إن واي سي", "/asics-gel-nyc"],
  ["ديور", "/dior"],
  ["نايكي مايند", "/nike-mind"],
  ["نيوميريس", "/numeris"],
]
const trust: [string, string, string][] = [
  ["verified_user", "ضمان استبدال 14 يوم", "استبدال أو استرجاع بسهولة"],
  ["visibility", "معاينة قبل الدفع", "جرّب المقاس مع المندوب"],
  ["local_shipping", "شحن لكل المحافظات", "توصيل لباب بيتك"],
]

export function StitchFooter() {
  const pathname = usePathname() || "/"
  // The unavailable-product (concierge) flow is exchange-only, so its page must not carry the
  // storewide "exchange or refund within 14 days" line. Every other page keeps it unchanged.
  const trustItems: [string, string, string][] = pathname.startsWith("/request-product")
    ? [["payments", "دفع ٣٠٪ مقدمًا", "والباقي عند الاستلام · الدفع المقدم ٣٠٪ غير قابل للاسترداد"], trust[1], trust[2]]
    : trust
  if (["/admin", "/vendor", "/auth", "/checkout", "/guest-checkout", "/verifyEmail"].some((x) => pathname.startsWith(x))) return null
  return (
    <footer dir="rtl" className="bg-[#f8fafc] font-[Cairo,sans-serif] px-[1rem] pt-[1.5rem] pb-[1.5rem] md:px-[2rem] md:pb-[2.25rem]">
      <div className="mx-auto max-w-6xl flex flex-col gap-[1.5rem]">
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-[0.75rem] ${pathname === "/" ? "hidden" : ""}`}>
          {trustItems.map(([icon, t, d]) => (
            <div key={icon} className="flex items-center gap-3 p-3 rounded-[1.25rem] bg-white border border-slate-100 shadow-sm">
              <span className="w-10 h-10 rounded-[0.875rem] bg-blue-100 text-[#004ac6] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">{icon}</span>
              </span>
              <div className="flex flex-col text-right">
                <span className="text-sm font-extrabold text-slate-900">{t}</span>
                <span className="text-xs text-slate-500">{d}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white p-5 md:p-8 border border-slate-800 shadow-xl">
          <div className="absolute -top-16 -left-16 w-52 h-52 rounded-[9999px] bg-blue-600/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-52 h-52 rounded-[9999px] bg-rose-600/20 blur-3xl pointer-events-none" />
          <div className="relative z-10 grid gap-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
            <div className="flex flex-col gap-3 text-right">
              <Link href="/" className="flex items-center gap-2 w-fit">
                <span className="font-extrabold text-[19px] tracking-wider font-['Space_Grotesk'] uppercase">MIRVORY</span>
              </Link>
              <p className="text-xs text-slate-300 leading-relaxed">متجر سنيكرز في مصر. معاينة وتجربة المقاس قبل الدفع، وتوصيل لكل المحافظات.</p>
              <ul className="flex flex-col gap-2 text-xs text-slate-300 mt-1">
                <li className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px] text-blue-400">location_on</span>فيصل، الجيزة، مصر</li>
                <li><a href="tel:+201555681495" className="flex items-center gap-2 hover:text-white"><span className="material-symbols-outlined text-[16px] text-blue-400">call</span><span dir="ltr">+20 155 568 1495</span></a></li>
                <li><a href="mailto:support.mirvory@gmail.com" className="flex items-center gap-2 hover:text-white"><span className="material-symbols-outlined text-[16px] text-blue-400">mail</span>support.mirvory@gmail.com</a></li>
              </ul>
            </div>
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title} className="flex flex-col gap-2 text-right">
                <h3 className="text-sm font-extrabold text-white pb-2 border-b border-slate-700/60">{c.title}</h3>
                {c.links.map(([l, h]) => (
                  <Link key={h} href={h} className="text-xs text-slate-300 hover:text-white py-0.5 transition-colors">{l}</Link>
                ))}
              </nav>
            ))}
          </div>
          <div className="relative z-10 mt-5 pt-4 border-t border-slate-700/60 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] text-slate-400">
            <span className="font-bold text-slate-300">الموديلات:</span>
            {modelLinks.map(([l, h]) => (
              <Link key={h} href={h} className="hover:text-white transition-colors">{l}</Link>
            ))}
          </div>
          {/* Payment methods, the account that actually exists, and the three guarantees.
              No card marks: the store takes cash, InstaPay and Vodafone Cash only. */}
          <div className="relative z-10 mt-3 pt-4 border-t border-slate-700/60 flex flex-col md:flex-row md:items-start justify-between gap-4 text-[11px] text-slate-400">
            <div className="flex flex-col gap-2">
              <span className="font-bold text-slate-300">طرق الدفع</span>
              <div className="flex flex-wrap gap-2">
                {[["payments", "الدفع عند الاستلام"], ["account_balance", "إنستاباي"], ["wallet", "فودافون كاش"]].map(([icon, label]) => (
                  <span key={label} className="inline-flex items-center gap-1.5 rounded-[0.625rem] border border-slate-700 bg-slate-800/60 px-2.5 py-1.5 text-[11px] font-bold text-slate-200">
                    <span className="material-symbols-outlined text-[15px] text-emerald-400">{icon}</span>
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-bold text-slate-300">تابعنا</span>
              <div className="flex items-center gap-2">
                <a
                  href="https://www.instagram.com/mirvory/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="إنستجرام Mirvory (@mirvory)"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800/60 text-slate-200 hover:text-white hover:border-slate-500 transition-colors"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-bold text-slate-300">ضمانات</span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-bold text-slate-200">
                <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[15px] text-emerald-400">lock</span>دفع آمن</span>
                <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[15px] text-emerald-400">autorenew</span>استبدال 14 يوم</span>
                <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[15px] text-emerald-400">local_shipping</span>شحن لكل المحافظات</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-3 pt-3 border-t border-slate-700/60 flex flex-col md:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>© {new Date().getFullYear()} Mirvory. جميع الحقوق محفوظة.</span>
            <span>خصم 5% على المنتجات عند الدفع بإنستاباي أو فودافون كاش</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
