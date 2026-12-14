import Link from "next/link"
import { MODELS } from "@/lib/seo-models"

// 404 page: the response is a real 404, and the page still gives the visitor (and the crawler)
// somewhere useful to go instead of a dead end.
export default function NotFound() {
  return (
    <div dir="rtl" className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-[13px] font-bold text-[#004ac6]">خطأ 404</p>
      <h1 className="mt-2 text-[26px] font-extrabold text-slate-900 md:text-3xl">الصفحة اللي بتدور عليها مش موجودة</h1>
      <p className="mt-2 text-[14px] text-slate-600">
        يمكن الموديل اتشال من المخزون أو الرابط مكتوب غلط. دي أسرع طرق توصل للي عايزه:
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/products" className="rounded-full bg-[#004ac6] px-5 py-2.5 text-[13px] font-extrabold text-white">كل الكوتشيات</Link>
        <Link href="/mirror" className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13px] font-bold text-slate-800">كوتشي ميرور</Link>
        <Link href="/size-guide" className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13px] font-bold text-slate-800">جدول المقاسات</Link>
        <Link href="/" className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-[13px] font-bold text-slate-800">الرئيسية</Link>
      </div>

      <div className="mt-8 w-full">
        <p className="mb-2 text-[13px] font-bold text-slate-700">صفحات الموديلات:</p>
        <ul className="flex flex-wrap justify-center gap-2">
          {MODELS.map((m) => (
            <li key={m.slug}>
              <Link href={`/${m.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700">
                كوتشي {m.nameAr} ({m.nameEn})
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
