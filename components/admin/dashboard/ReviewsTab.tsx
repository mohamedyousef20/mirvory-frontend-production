"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { productService, reviewService } from "@/lib/api"

type Review = {
  _id: string
  name: string
  contact?: string
  rating: number
  comment: string
  status: "pending" | "approved" | "rejected"
  blocked?: boolean
  source?: string
  addedByAdmin?: boolean
  createdAt: string
  product?: { _id?: string; title?: string; image?: string }
}

type Block = { _id: string; identifier: string; kind: string; label?: string; reason?: string; createdAt: string }

const kindLabel = (kind: string, ar: boolean) =>
  kind === "phone" ? (ar ? "موبايل" : "Phone")
  : kind === "email" ? (ar ? "إيميل" : "Email")
  : kind === "ip" ? (ar ? "جهاز / IP" : "IP")
  : (ar ? "حساب" : "Account")

const when = (iso: string) => {
  try {
    return new Date(iso).toLocaleString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
  } catch {
    return ""
  }
}

export function ReviewsTab({ ar = true }: { ar?: boolean }) {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "blocked">("pending")
  const [reviews, setReviews] = useState<Review[]>([])
  const [blocks, setBlocks] = useState<Block[]>([])
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string>("")
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [products, setProducts] = useState<{ _id: string; title: string }[]>([])
  const [form, setForm] = useState({ productId: "", name: "", rating: 5, comment: "", source: "" })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (status === "blocked") {
        const r = await reviewService.listBlocks()
        setBlocks(r?.data?.blocks || [])
      } else {
        const r = await reviewService.listReviews({ status })
        setReviews(r?.data?.reviews || [])
        if (r?.data?.counts) setCounts(r.data.counts)
      }
    } catch {
      toast.error(ar ? "تعذر تحميل التقييمات" : "Could not load reviews")
    } finally {
      setLoading(false)
    }
  }, [status, ar])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!adding || products.length) return
    productService
      .getProducts({ limit: 200 })
      .then((r: any) => {
        const raw = r?.data?.data?.products || r?.data?.products || r?.data?.data || []
        const list = Array.isArray(raw) ? raw : []
        setProducts(
          list
            .map((p: any) => ({ _id: String(p?._id || p?.id || ""), title: String(p?.title || "") }))
            .filter((p: { _id: string }) => Boolean(p._id))
        )
      })
      .catch(() => {})
  }, [adding, products.length])

  const saveNew = async (e: any) => {
    e.preventDefault()
    if (!form.productId) {
      toast.error(ar ? "اختار المنتج الأول" : "Pick a product first")
      return
    }
    setSaving(true)
    try {
      await reviewService.adminCreate({ ...form, rating: Number(form.rating) })
      toast.success(ar ? "تم نشر التقييم" : "Review published")
      setForm({ productId: "", name: "", rating: 5, comment: "", source: "" })
      setAdding(false)
      setStatus("approved")
    } catch (error: any) {
      toast.error(error?.response?.data?.message || (ar ? "حصلت مشكلة، جرب تاني." : "Something went wrong."))
    } finally {
      setSaving(false)
    }
  }

  const act = async (id: string, run: () => Promise<any>, ok: string) => {
    setBusy(id)
    try {
      await run()
      toast.success(ok)
      await load()
    } catch (error: any) {
      toast.error(error?.response?.data?.message || (ar ? "حصلت مشكلة، جرب تاني." : "Something went wrong."))
    } finally {
      setBusy("")
    }
  }

  const remove = (review: Review) => {
    if (!window.confirm(ar ? `تحذف تقييم «${review.name}» نهائيًا؟` : `Delete the review by ${review.name}?`)) return
    act(review._id, () => reviewService.remove(review._id), ar ? "تم حذف التقييم" : "Review deleted")
  }

  const block = (review: Review) => {
    const reason = window.prompt(
      ar ? "سبب الحظر (هيتسجل ويظهر في قائمة المحظورين):" : "Reason for the block (stored and shown in the blocked list):",
      ar ? "تقييم مسيء / سبام" : "Abusive review / spam"
    )
    if (reason === null) return
    act(review._id, () => reviewService.block(review._id, reason), ar ? "تم حظر صاحب التقييم" : "Author blocked")
  }

  const unblock = (b: Block) => {
    if (!window.confirm(ar ? "تفك الحظر عن الشخص ده؟" : "Unblock this person?")) return
    act(b._id, () => reviewService.unblock(b._id), ar ? "تم فك الحظر" : "Unblocked")
  }

  const tabs: { key: typeof status; label: string; count?: number }[] = [
    { key: "pending", label: ar ? "مستني الموافقة" : "Pending", count: counts.pending },
    { key: "approved", label: ar ? "منشور" : "Approved", count: counts.approved },
    { key: "rejected", label: ar ? "مرفوض" : "Rejected", count: counts.rejected },
    { key: "blocked", label: ar ? "المحظورون" : "Blocked" },
  ]

  return (
    <div className="space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAdding((prev) => !prev)}
          className="rounded-xl bg-[#004ac6] px-4 py-2 text-sm font-extrabold text-white"
        >
          {adding ? (ar ? "إلغاء" : "Cancel") : (ar ? "إضافة تقييم" : "Add review")}
        </button>
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatus(t.key)}
            className={`rounded-xl border px-4 py-2 text-sm font-bold transition ${
              status === t.key ? "border-[#004ac6] bg-[#004ac6] text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
            {typeof t.count === "number" && t.count > 0 && (
              <span className={`ms-2 rounded-full px-2 py-0.5 text-[11px] ${status === t.key ? "bg-white/20" : "bg-amber-100 text-amber-700"}`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {adding && (
        <form onSubmit={saveNew} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-extrabold text-slate-800">{ar ? "إضافة تقييم بيد صاحب المتجر" : "Add a review yourself"}</p>
          <p className="text-[12px] text-slate-500">
            {ar
              ? "الكلام هنا بيتنشر باسم صاحب المتجر ومسؤوليته، مش كأنه مبعوت من العميل."
              : "This publishes under the shop owner's responsibility, not as if the customer sent it."}
          </p>
          <label className="text-sm font-bold text-slate-700">
            {ar ? "المنتج *" : "Product *"}
            <select
              required
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
              className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">{ar ? "اختار المنتج" : "Pick a product"}</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>{p.title}</option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold text-slate-700">
              {ar ? "الاسم اللي هيظهر *" : "Name shown *"}
              <input
                required
                minLength={2}
                maxLength={60}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              />
            </label>
            <label className="text-sm font-bold text-slate-700">
              {ar ? "النجوم *" : "Stars *"}
              <select
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
                ))}
              </select>
            </label>
          </div>
          <label className="text-sm font-bold text-slate-700">
            {ar ? "نص التقييم *" : "Review text *"}
            <textarea
              required
              maxLength={1000}
              rows={3}
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm"
            />
          </label>
          <label className="text-sm font-bold text-slate-700">
            {ar ? "المصدر (اختياري — هيظهر جنب الاسم على صفحة المنتج)" : "Source (optional, shows next to the name)"}
            <select
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">{ar ? "بدون مصدر" : "No source"}</option>
              <option value="منقول من محادثة واتساب">{ar ? "منقول من محادثة واتساب" : "Quoted from a WhatsApp chat"}</option>
              <option value="منقول من رسالة انستجرام">{ar ? "منقول من رسالة انستجرام" : "Quoted from an Instagram message"}</option>
              <option value="منقول من رسالة نصية">{ar ? "منقول من رسالة نصية" : "Quoted from a text message"}</option>
              <option value="منقول من مكالمة">{ar ? "منقول من مكالمة" : "Quoted from a call"}</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-xl bg-emerald-600 px-5 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {saving ? (ar ? "جاري النشر..." : "Publishing...") : (ar ? "انشر التقييم" : "Publish review")}
          </button>
        </form>
      )}

      {loading && <p className="text-sm text-slate-400">{ar ? "جاري التحميل..." : "Loading..."}</p>}

      {!loading && status !== "blocked" && reviews.length === 0 && (
        <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {ar ? "مفيش تقييمات في القسم ده." : "Nothing here."}
        </p>
      )}

      {!loading &&
        status !== "blocked" &&
        reviews.map((r) => (
          <article key={r._id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-800">
                  {r.name}
                  {r.blocked && <span className="ms-2 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">{ar ? "محظور" : "Blocked"}</span>}
                </p>
                <p className="text-[12px] text-slate-500">
                  {r.product?.title || (ar ? "منتج محذوف" : "Deleted product")} · {when(r.createdAt)}
                  {r.source ? " · " + r.source : ""}
                </p>
                <p className="mt-1 text-sm text-amber-600">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                {r.contact ? <p className="mt-1 text-[11px] text-slate-400">{ar ? "للتواصل (مش ظاهر للزوار):" : "Contact (private):"} {r.contact}</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {r.status !== "approved" && (
                  <button
                    type="button"
                    disabled={busy === r._id}
                    onClick={() => act(r._id, () => reviewService.setStatus(r._id, "approved"), ar ? "تم النشر" : "Approved")}
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                  >
                    {ar ? "موافقة ونشر" : "Approve"}
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button
                    type="button"
                    disabled={busy === r._id}
                    onClick={() => act(r._id, () => reviewService.setStatus(r._id, "rejected"), ar ? "تم الرفض" : "Rejected")}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-extrabold text-slate-700 disabled:opacity-60"
                  >
                    {ar ? "رفض" : "Reject"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy === r._id}
                  onClick={() => block(r)}
                  className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-60"
                >
                  {ar ? "حظر الكاتب" : "Block author"}
                </button>
                <button
                  type="button"
                  disabled={busy === r._id}
                  onClick={() => remove(r)}
                  className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-extrabold text-rose-600 disabled:opacity-60"
                >
                  {ar ? "حذف" : "Delete"}
                </button>
              </div>
            </div>
            <p className="mt-3 text-sm leading-7 text-slate-700">{r.comment}</p>
          </article>
        ))}

      {!loading && status === "blocked" && (
        <div className="space-y-2">
          {blocks.length === 0 && (
            <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              {ar ? "مفيش حد محظور." : "Nobody is blocked."}
            </p>
          )}
          {blocks.map((b) => (
            <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-800">
                  {b.label || (ar ? "بدون اسم" : "No name")}
                  <span className="ms-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">{kindLabel(b.kind, ar)}</span>
                </p>
                <p className="text-[12px] text-slate-500 break-all">{b.identifier.replace(/^(phone|email|ip|user):/, "")}</p>
                <p className="text-[12px] text-slate-500">
                  {b.reason ? (ar ? `السبب: ${b.reason}` : `Reason: ${b.reason}`) : ar ? "بدون سبب مسجل" : "No reason recorded"} · {when(b.createdAt)}
                </p>
              </div>
              <button
                type="button"
                disabled={busy === b._id}
                onClick={() => unblock(b)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-extrabold text-slate-700 disabled:opacity-60"
              >
                {ar ? "فك الحظر" : "Unblock"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
