'use client';

import { hasShipmentData } from "@/components/orders/shipment-tracker"
import { ManualPaymentCard, ReceiptUpload } from '@/components/stitch/ManualPayment';
import { getProductImage } from "@/lib/productVariants"
import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ShipmentTimeline } from '@/components/orders/ShipmentTimeline';
import { listGuestOrders, removeGuestOrder, type SavedGuestOrder } from '@/lib/guestOrders';
import { Loader2, Package, Truck, CheckCircle, Clock, Search, MapPin } from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'https://http://localhost:5000';

const TRACK_STAGES = [
  { key: "packed", label: "تم التغليف", icon: Package },
  { key: "shipped", label: "تم الشحن", icon: Truck },
  { key: "onway", label: "في الطريق إليك", icon: MapPin },
  { key: "delivered", label: "تم التسليم", icon: CheckCircle },
];
// Maps the backend deliveryStatus onto the 4 visual stops (data itself unchanged).
const STAGE_BY_STATUS: Record<string, number> = { pending: 0, shipped: 2, delivered: 3 };

const STATUS_MAP: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  pending: { label: 'قيد الانتظار', icon: <Clock className="h-5 w-5" />, color: 'text-yellow-500' },
  shipped: { label: 'تم الشحن', icon: <Truck className="h-5 w-5" />, color: 'text-blue-500' },
  delivered: { label: 'تم التسليم', icon: <CheckCircle className="h-5 w-5" />, color: 'text-green-500' },
  cancelled: { label: 'ملغي', icon: <Package className="h-5 w-5" />, color: 'text-red-500' },
};

interface OrderData {
  orderNumber?: string;
  deliveryStatus: string;
  paymentStatus: string;
  paymentMethod?: string;
  total: number;
  deliveryMethod: string;
  items: Array<{ product?: { title?: string; images?: string[] }; quantity: number; price: number }>;
  createdAt: string;
  shipment?: any;
}

export default function TrackOrderPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tokenFromUrl = searchParams.get('token') || '';

  const [token, setToken] = useState(tokenFromUrl);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<OrderData | null>(null);
  const [guestName, setGuestName] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<SavedGuestOrder[]>([]);
  const [lkPhone, setLkPhone] = useState('');
  const [lkNum, setLkNum] = useState('');
  useEffect(() => { setSaved(listGuestOrders()) }, []);

  const lookup = async () => {
    if (!lkPhone.trim() && !lkNum.trim()) { toast.error('اكتب رقم الطلب أو رقم الموبايل'); return; }
    setLoading(true); setError('');
    try {
      const r = await fetch(`${BACKEND_URL}/api/guest-orders/lookup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: lkPhone.trim(), orderNumber: lkNum.trim() }) });
      const d = await r.json();
      if (!r.ok || !d.trackingToken) { setError(d.message || 'مفيش طلب بالبيانات دي'); return; }
      setToken(d.trackingToken); handleTrack(d.trackingToken);
    } catch { setError('حدث خطأ في الاتصال. حاول مرة أخرى.'); } finally { setLoading(false); }
  };

  const handleTrack = async (trackToken?: string) => {
    const t = trackToken || token;
    if (!t.trim()) { toast.error('يرجى إدخال رمز التتبع'); return; }

    setLoading(true);
    setError('');
    setOrder(null);

    try {
      const res = await fetch(`${BACKEND_URL}/api/guest-orders/track/${encodeURIComponent(t.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'لم يتم العثور على الطلب');
        return;
      }

      setOrder(data.order);
      setGuestName(data.guestName || '');
    } catch {
      setError('حدث خطأ في الاتصال. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-track if token is in URL
  useEffect(() => {
    if (tokenFromUrl) handleTrack(tokenFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status = order ? STATUS_MAP[order.deliveryStatus] || STATUS_MAP.pending : null;

  return (
    <div className="min-h-screen bg-[#f7f9fb] px-4 pb-28 pt-24 md:pt-10 [font-family:var(--font-cairo),Cairo,sans-serif]" dir="rtl">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#dbeafe] text-[#004ac6]"><Package className="h-7 w-7" /></div>
          <h1 className="text-3xl font-black text-slate-900">تتبع طلبك</h1>
          <p className="text-gray-500 mt-1">أدخل رمز التتبع الذي استلمته عند الطلب</p>
        </div>

        {/* Search Form */}
        <div className="bg-white rounded-[1.25rem] shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100 p-5 md:p-6 mb-6">
          <div className="flex gap-3">
            <div className="flex-1">
              <Label htmlFor="trackToken" className="sr-only">رمز التتبع</Label>
              <Input
                id="trackToken"
                value={token}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setToken(e.target.value)}
                placeholder="أدخل رمز التتبع هنا..."
                className="h-12 rounded-xl bg-slate-50"
                onKeyDown={(e) => e.key === 'Enter' && handleTrack()}
                dir="ltr"
              />
            </div>
            <Button
              onClick={() => handleTrack()}
              disabled={loading}
              className="h-12 px-6 rounded-xl bg-[#004ac6] hover:bg-[#003da6] text-white"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {!loading && <span className="mr-2">بحث</span>}
            </Button>
          </div>
        </div>

        {!order && saved.length > 0 && (
          <div className="bg-white rounded-[1.25rem] shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100 p-5 mb-6">
            <h2 className="font-black text-slate-900 mb-3">طلباتك على الجهاز ده</h2>
            <div className="space-y-2">
              {saved.map((o) => (
                <div key={o.token} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
                  <button className="flex-1 text-right" onClick={() => { setToken(o.token); handleTrack(o.token) }}>
                    <span className="font-bold text-sm">{o.orderNumber ? <>طلب <bdi dir="ltr">#{o.orderNumber}</bdi></> : 'طلب'}</span>
                    <span className="block text-xs text-slate-500">{new Date(o.at).toLocaleDateString('ar-EG')}</span>
                  </button>
                  <button className="text-xs text-slate-400" onClick={() => { removeGuestOrder(o.token); setSaved(listGuestOrders()) }}>حذف</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {!order && (
          <details className="bg-white rounded-[1.25rem] border border-slate-100 p-5 mb-6">
            <summary className="font-bold text-slate-800 cursor-pointer">ضيعت الرمز؟ دور بالموبايل ورقم الطلب</summary>
            <div className="mt-4 space-y-3">
              <Input value={lkPhone} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLkPhone(e.target.value)} placeholder="رقم الموبايل اللي استخدمته في الطلب" className="h-12 rounded-xl bg-slate-50" dir="ltr" inputMode="tel" />
              <Input value={lkNum} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLkNum(e.target.value)} placeholder="261220-001-6619" className="h-12 rounded-xl bg-slate-50" dir="ltr" />
              <p className="text-xs leading-5 text-slate-500">رقم الطلب شكله كده: <bdi dir="ltr">261220-001-6619</bdi>، والموبايل هو اللي استخدمته وقت الطلب. ينفع تكتب واحد فيهم بس.</p>
              <Button onClick={lookup} disabled={loading} className="w-full h-12 rounded-xl bg-[#004ac6] text-white">دور على طلبي</Button>
            </div>
          </details>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Order Results */}
        {order && status && (
          <div className="bg-white rounded-[1.25rem] shadow-[0_2px_10px_rgba(15,23,42,0.05)] border border-slate-100 p-5 md:p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">مرحباً، {guestName}</p>
                {order.orderNumber && (
                  {/* LTR isolate: inside the RTL page "261220-001-6619" otherwise renders as "6619-001-261220" */}
                  <h2 className="text-xl font-bold">طلب رقم <bdi dir="ltr">#{order.orderNumber}</bdi></h2>
                )}
              </div>
              <div className={`flex items-center gap-2 font-semibold ${status.color}`}>
                {status.icon}
                <span>{status.label}</span>
              </div>
            </div>

            {hasShipmentData(order.shipment) ? (
              <ShipmentTimeline shipment={order.shipment} orderNumber={order.orderNumber} deliveryStatus={order.deliveryStatus} />
            ) : (
              <>
            {/* Status Timeline — route-style map */}
            <div className="border-t pt-4">
              <h3 className="font-black mb-6 text-slate-900">مسار طلبك</h3>
              {(() => {
                const currentStage = STAGE_BY_STATUS[order.deliveryStatus] ?? 0;
                const progress = (currentStage / (TRACK_STAGES.length - 1)) * 75;
                return (
                  <div className="relative pt-2 pb-2">
                    <div className="absolute top-8 left-[12.5%] right-[12.5%] h-1.5 rounded-full bg-slate-200" />
                    <div
                      className="absolute top-8 right-[12.5%] h-1.5 rounded-full bg-[#1a4fba] transition-all duration-700"
                      style={{ width: `${progress}%` }}
                    />
                    <div className="relative grid grid-cols-4 gap-2">
                      {TRACK_STAGES.map((stage, idx) => {
                        const reached = idx <= currentStage;
                        const current = idx === currentStage;
                        const Icon = stage.icon;
                        return (
                          <div key={stage.key} className="flex flex-col items-center text-center">
                            <div
                              className={`flex h-12 w-12 items-center justify-center rounded-full border-4 border-white shadow-md transition ${
                                reached ? 'bg-[#1a4fba] text-white' : 'bg-slate-100 text-slate-400'
                              } ${current ? 'ring-4 ring-[#1a4fba]/25 scale-110' : ''}`}
                            >
                              <Icon className="h-5 w-5" />
                            </div>
                            <span className={`mt-2 text-xs ${reached ? 'font-black text-slate-900' : 'font-semibold text-slate-400'}`}>
                              {stage.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

              </>
            )}

            {/* Order Items */}
            {order.items?.length > 0 && (
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-3">المنتجات</h3>
                <div className="space-y-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                      {((item as any).image || getProductImage((item.product) as any) !== '/placeholder.svg') && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={(item as any).image || getProductImage((item.product) as any)}
                          alt={item.product?.title || 'منتج'}
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.product?.title || `منتج ${idx + 1}`}</p>
                        <p className="text-xs text-gray-500">الكمية: {item.quantity} | السعر: {item.price} ج.م</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary */}
            <div className="border-t pt-4 flex justify-between items-center">
              <span className="text-gray-600">الإجمالي</span>
              <span className="text-xl font-bold text-primary">{order.total} ج.م</span>
            </div>

            {(order.paymentMethod === 'instapay' || order.paymentMethod === 'wallet') && order.orderNumber && order.deliveryStatus !== 'cancelled' && (
              <div className="space-y-3">
                {order.paymentStatus !== 'paid' && order.paymentStatus !== 'under_review' && <ManualPaymentCard method={order.paymentMethod} amount={order.total} />}
                <ReceiptUpload
                  orderNumber={order.orderNumber}
                  phone={listGuestOrders().find((g) => g.orderNumber === order.orderNumber)?.phone}
                  status={order.paymentStatus}
                  onUploaded={() => handleTrack(token || tokenFromUrl || undefined)}
                />
              </div>
            )}

            <div className="text-xs text-gray-400 text-center">
              تاريخ الطلب: {new Date(order.createdAt).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        )}

        <div className="mt-6 text-center">
          <Button variant="ghost" onClick={() => router.push('/')}>العودة للرئيسية</Button>
        </div>
      </div>
    </div>
  );
}
