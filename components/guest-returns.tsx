"use client"

// Guest returns: a buyer who checked out without an account can open a return or
// exchange request with the order number and phone, the same lookup the guest
// order tracking page uses. Submits to /api/guest-returns (tracking token only).

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Package, Search, RotateCcw, CheckCircle2, Loader2, AlertCircle } from "lucide-react"

type Step = "lookup" | "order" | "form" | "done"

interface GuestItem {
  _id: string
  title?: string
  quantity: number
  price: number
  size?: string
  color?: { name?: string } | null
  product?: { title?: string } | null
}

interface GuestOrder {
  orderNumber?: string
  deliveryStatus: string
  total: number
  createdAt?: string
  items: GuestItem[]
}

const REASONS = [
  "المقاس مش مناسب",
  "المنتج مختلف عن الوصف أو الصور",
  "فيه عيب في المنتج",
  "وصلني منتج غلط",
  "غيرت رأيي",
]

export function GuestReturns() {
  const [step, setStep] = useState<Step>("lookup")
  const [orderNumber, setOrderNumber] = useState("")
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [token, setToken] = useState("")
  const [order, setOrder] = useState<GuestOrder | null>(null)

  const [itemId, setItemId] = useState("")
  const [type, setType] = useState<"return" | "exchange">("return")
  const [reason, setReason] = useState(REASONS[0])
  const [exchangeSize, setExchangeSize] = useState("")
  const [refundMethod, setRefundMethod] = useState<"cash" | "instapay" | "e_wallet">("cash")
  const [refundAccount, setRefundAccount] = useState("")
  const [notes, setNotes] = useState("")
  const [ticket, setTicket] = useState("")

  const lookup = async () => {
    setError("")
    if (!orderNumber.trim() && !phone.trim()) {
      setError("اكتب رقم الطلب أو رقم الموبايل اللي اتسجل بيه الطلب.")
      return
    }
    setLoading(true)
    try {
      const r = await fetch("/api/guest-orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), phone: phone.trim() }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || !d?.trackingToken) {
        setError(d?.message || "مفيش طلب بالبيانات دي. اتأكد من رقم الطلب أو رقم الموبايل.")
        return
      }
      setToken(d.trackingToken)
      const tr = await fetch(`/api/guest-orders/track/${encodeURIComponent(d.trackingToken)}`)
      const td = await tr.json().catch(() => ({}))
      if (!tr.ok || !td?.order) {
        setError(td?.message || "تعذر تحميل تفاصيل الطلب.")
        return
      }
      setOrder(td.order)
      setStep("order")
    } catch {
      setError("حصلت مشكلة في الاتصال. جرّب تاني.")
    } finally {
      setLoading(false)
    }
  }

  const submit = async () => {
    setError("")
    if (!itemId) {
      setError("اختار المنتج اللي عايز ترجّعه أو تستبدله.")
      return
    }
    if (type === "exchange" && !exchangeSize.trim()) {
      setError("اكتب المقاس اللي عايزه بدل اللي وصلك.")
      return
    }
    if (type === "return" && refundMethod !== "cash" && !refundAccount.trim()) {
      setError("اكتب بيانات التحويل اللي عايز نرجّعلك المبلغ عليها.")
      return
    }
    setLoading(true)
    try {
      const r = await fetch("/api/guest-returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingToken: token,
          itemId,
          type,
          reason,
          exchangeSize: type === "exchange" ? exchangeSize : undefined,
          refundMethod: type === "return" ? refundMethod : undefined,
          refundAccount: type === "return" ? refundAccount : undefined,
          notes,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(d?.message || "مقدرناش نسجل الطلب. جرّب تاني أو كلمنا على واتساب.")
        return
      }
      setTicket(String(d?.data?._id || "").slice(-6).toUpperCase())
      setStep("done")
      toast.success("تم تسجيل طلبك")
    } catch {
      setError("حصلت مشكلة في الاتصال. جرّب تاني.")
    } finally {
      setLoading(false)
    }
  }

  const delivered = order?.deliveryStatus === "delivered"

  return (
    <div dir="rtl" className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#dae2fd]">
          <RotateCcw className="h-7 w-7 text-[#004ac6]" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">طلب إرجاع أو استبدال</h1>
        <p className="mt-2 text-sm text-slate-500">
          مش محتاج حساب. اكتب رقم الطلب ورقم الموبايل اللي طلبت بيهم، واختار المنتج.
        </p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === "lookup" && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">رقم الطلب</label>
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="261220-001-6619"
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">رقم الموبايل</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01xxxxxxxxx"
              inputMode="tel"
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
            />
          </div>
          <p className="text-[12px] text-slate-500">واحد منهم يكفي لو الطلب مسجل بيه، والأفضل الاتنين.</p>
          <button
            onClick={lookup}
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#004ac6] text-sm font-bold text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            دور على طلبي
          </button>
          <p className="text-center text-[12px] text-slate-400">
            تقدر كمان تتابع الطلب من <Link href="/track-order" className="text-[#004ac6] underline">صفحة تتبع الطلب</Link>.
          </p>
        </div>
      )}

      {step === "order" && order && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">رقم الطلب</p>
                <p className="font-bold text-slate-900">{order.orderNumber || "—"}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${delivered ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                {delivered ? "تم التسليم" : order.deliveryStatus === "shipped" ? "في الطريق" : "قيد التجهيز"}
              </span>
            </div>

            {!delivered ? (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                الطلب لسه ماوصلش. لما تستلمه تقدر تفتح طلب إرجاع أو استبدال من هنا خلال 14 يوم من الاستلام.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-700">اختار المنتج</p>
                {order.items.map((it) => (
                  <button
                    key={it._id}
                    onClick={() => { setItemId(it._id); setStep("form") }}
                    className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-right transition-colors hover:border-[#004ac6] hover:bg-blue-50/40"
                  >
                    <Package className="h-5 w-5 shrink-0 text-slate-400" />
                    <span className="flex-1">
                      <span className="block text-sm font-bold text-slate-800">
                        {it.title || it.product?.title || "منتج"}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {[it.color?.name, it.size ? `مقاس ${it.size}` : null, `الكمية ${it.quantity}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-slate-700">{it.price} ج.م</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => { setStep("lookup"); setOrder(null) }} className="w-full rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600">
            طلب تاني
          </button>
        </div>
      )}

      {step === "form" && order && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex gap-2">
            {(["return", "exchange"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 rounded-xl border py-2.5 text-sm font-bold ${type === t ? "border-[#004ac6] bg-blue-50 text-[#004ac6]" : "border-slate-200 text-slate-600"}`}
              >
                {t === "return" ? "استرجاع (استرداد المبلغ)" : "استبدال (مقاس أو لون)"}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">سبب الطلب</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
            >
              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          {type === "exchange" ? (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-500">المقاس المطلوب بدلاً من اللي وصلك</label>
              <input
                value={exchangeSize}
                onChange={(e) => setExchangeSize(e.target.value)}
                placeholder="42"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">طريقة استرداد المبلغ</label>
                <select
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value as any)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
                >
                  <option value="cash">كاش</option>
                  <option value="instapay">إنستاباي</option>
                  <option value="e_wallet">فودافون كاش</option>
                </select>
              </div>
              {refundMethod !== "cash" && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-500">
                    {refundMethod === "instapay" ? "رقم أو عنوان إنستاباي" : "رقم المحفظة"}
                  </label>
                  <input
                    value={refundAccount}
                    onChange={(e) => setRefundAccount(e.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">ملاحظات (اختياري)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
            />
          </div>

          <button
            onClick={submit}
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#004ac6] text-sm font-bold text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            ابعت الطلب
          </button>
          <p className="text-center text-[12px] text-slate-400">
            الإرجاع والاستبدال خلال 14 يوم من الاستلام. التفاصيل في{" "}
            <Link href="/return-policy" className="text-[#004ac6] underline">سياسة الاستبدال والاسترجاع</Link>.
          </p>
        </div>
      )}

      {step === "done" && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-600" />
          <h2 className="text-lg font-extrabold text-slate-900">وصلنا طلبك</h2>
          <p className="mt-2 text-sm text-slate-700">
            {ticket ? <>رقم طلب الإرجاع: <span className="font-bold">{ticket}</span>. </> : null}
            هنراجعه ونتواصل معاك على رقم الموبايل اللي طلبت بيه.
          </p>
          <Link href="/track-order" className="mt-4 inline-block rounded-xl bg-[#004ac6] px-5 py-3 text-sm font-bold text-white">
            تتبع الطلب
          </Link>
        </div>
      )}
    </div>
  )
}

export default GuestReturns
