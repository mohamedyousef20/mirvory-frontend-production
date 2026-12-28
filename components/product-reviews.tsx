"use client"

import { useCallback, useEffect, useState } from "react"
import { reviewService } from "@/lib/api"

type Review = { _id: string; name: string; rating: number; comment: string; source?: string; createdAt: string }

const Stars = ({ value, size = 16 }: { value: number; size?: number }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`${value} من 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(value) ? "#f59e0b" : "none"} stroke="#f59e0b" strokeWidth="1.5" aria-hidden="true">
        <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6 6.1 20.7l1.2-6.6L2.5 9.5l6.6-.9z" />
      </svg>
    ))}
  </span>
)

const when = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })
  } catch {
    return ""
  }
}

export function ProductReviews({ productId }: { productId: string }) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [summary, setSummary] = useState({ average: 0, count: 0 })
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: "", contact: "", rating: 5, comment: "" })
  const [error, setError] = useState("")

  const load = useCallback(() => {
    try {
      const request = reviewService?.getProductReviews(productId)
      if (!request || typeof request.then !== "function") {
        setLoading(false)
        return
      }
      request
        .then((r: any) => {
          const d = r?.data || {}
          setReviews(Array.isArray(d.reviews) ? d.reviews : [])
          setSummary(d.summary || { average: 0, count: 0 })
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    } catch {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => {
    load()
  }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sending) return
    setSending(true)
    try {
      await reviewService.createReview({
        productId,
        name: form.name.trim(),
        contact: form.contact.trim(),
        rating: form.rating,
        comment: form.comment.trim(),
      })
      setSent(true)
      setOpen(false)
      setForm({ name: "", contact: "", rating: 5, comment: "" })
      setError("")
    } catch (err: any) {
      setError(err?.response?.data?.message || "حصلت مشكلة، جرب تاني.")
    } finally {
      setSending(false)
    }
  }

  return (
    <section dir="rtl" className="mx-auto max-w-5xl px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">تقييمات العملاء</h2>
            <p className="mt-1 text-xs text-slate-500">رأي اللي اشتروا المنتج ده فعلاً — بنراجع كل تقييم قبل ما ينشر.</p>
          </div>
          <div className="flex items-center gap-3">
            {summary.count > 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2">
                <span className="text-2xl font-black text-amber-600">{summary.average.toFixed(1)}</span>
                <span className="flex flex-col">
                  <Stars value={summary.average} />
                  <span className="text-[11px] text-slate-500">{summary.count} تقييم</span>
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-500">لسه مفيش تقييمات</span>
            )}
            {!sent && (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="rounded-xl bg-[#004ac6] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:brightness-110"
              >
                {open ? "إغلاق" : "اكتب تقييمك"}
              </button>
            )}
          </div>
        </div>

        {sent && (
          <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
            وصلنا تقييمك، شكرًا. هيظهر هنا بعد المراجعة.
          </p>
        )}

        {open && !sent && (
          <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-bold text-slate-700">
                اسمك *
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="مثال: أحمد محمد"
                  className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#004ac6]"
                />
              </label>
              <label className="text-sm font-bold text-slate-700">
                موبايل أو إيميل (اختياري — مش هيظهر)
                <input
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  placeholder="010xxxxxxxx"
                  className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#004ac6]"
                />
              </label>
            </div>

            <div className="text-sm font-bold text-slate-700">
              تقييمك *
              <div className="mt-1 flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm({ ...form, rating: n })}
                    aria-label={`${n} نجوم`}
                    aria-pressed={form.rating === n}
                    className="p-1"
                  >
                    <svg width="26" height="26" viewBox="0 0 24 24" fill={n <= form.rating ? "#f59e0b" : "none"} stroke="#f59e0b" strokeWidth="1.5">
                      <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6 6.1 20.7l1.2-6.6L2.5 9.5l6.6-.9z" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>

            <label className="text-sm font-bold text-slate-700">
              تعليقك *
              <textarea
                required
                minLength={5}
                maxLength={1000}
                rows={4}
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                placeholder="قولنا رأيك في المقاس والجودة والتوصيل"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-[#004ac6]"
              />
            </label>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</p>}
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">بحد أقصى 1000 حرف — ممنوع الروابط.</span>
              <button
                type="submit"
                disabled={sending}
                className="rounded-xl bg-[#004ac6] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
              >
                {sending ? "جاري الإرسال..." : "إرسال التقييم"}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 space-y-3">
          {loading && <p className="text-sm text-slate-400">جاري التحميل...</p>}
          {!loading && reviews.length === 0 && (
            <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              لسه مفيش تقييمات منشورة على المنتج ده. كن أول واحد يقيّمه.
            </p>
          )}
          {reviews.map((r) => (
            <article key={r._id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#004ac6]/10 text-sm font-black text-[#004ac6]">
                    {r.name.trim().charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      {r.name}
                      {r.source ? (
                        <span className="ms-2 rounded-full bg-amber-50 px-2 py-0.5 align-middle text-[10px] font-bold text-amber-700">{r.source}</span>
                      ) : null}
                    </p>
                    <Stars value={r.rating} size={13} />
                  </div>
                </div>
                <span className="text-[11px] text-slate-400">{when(r.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm leading-7 text-slate-700">{r.comment}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
