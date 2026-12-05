import Link from "next/link"

/** Strip on product pages that points to the mirror explainer (/mirror). Server-safe, no hooks. */
export function MirrorNote({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/mirror"
      dir="rtl"
      className={`flex items-center justify-between gap-3 rounded-2xl border border-[#dbeafe] bg-[#eff4ff] px-4 py-3 text-[13px] font-bold leading-snug text-[#004ac6] transition-colors hover:bg-[#dbeafe] ${className}`}
    >
      <span className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[20px]">info</span>
        <span>الحذاء ده ميرور: نفس شكل الأوريجينال بخامة كويسة وسعر أقل. اعرف الفرق بالتفصيل</span>
      </span>
      <span className="material-symbols-outlined text-[20px] shrink-0">arrow_back_ios</span>
    </Link>
  )
}
