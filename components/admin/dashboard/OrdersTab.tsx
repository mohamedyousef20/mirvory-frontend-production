import { CopyText } from "@/components/admin/CopyText";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getProductImage } from "@/lib/productVariants"
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MirvoryPageLoader } from "@/components/MirvoryLoader";
import PaginationControls from "@/components/pagination-controls";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { manualPaymentService } from "@/lib/api";
import { openWhatsAppConfirmation, getOrderPhone, openWhatsAppStatus, STATUS_MESSAGE_LABELS, type StatusMessageKey } from "@/lib/whatsapp";
import {
    CONFIRMATION_FILTERS,
    confirmationLabel,
    effectiveConfirmationStatus,
    canShip,
    canConfirmByPhone,
} from "@/lib/orderConfirmation";
import { ShipmentEditorDialog } from "@/components/admin/dashboard/ShipmentEditorDialog";
import {
    ShoppingBag, User, Phone, MapPin, CreditCard,
    Truck, Package, Calendar, Hash, CheckCircle2,
    Clock, XCircle, ExternalLink,
    Gift, Trash2, MessageCircle, Filter, X, Search, PhoneCall, ShieldCheck, Send
} from "lucide-react";

interface OrdersTabProps {
    orders: any[];
    loadingOrders: boolean;
    errorOrders: string | null;
    isArabic: boolean;
    pagination: { currentPage: number; totalPages: number };
    onPageChange: (page: number) => void;
    updateDeliveryStatus: (orderId: string, deliveryStatus: string) => void;
    updatePaymentStatus: (orderId: string, status: string) => void;
    orderComplete: (orderId: string, code: string) => void;
    onDeleteOrder?: (orderId: string) => void;
    markItemAsPrepared?: (orderId: string, itemId: string) => void;
    // WhatsApp confirmation
    confirmByPhone?: (orderId: string) => void;
    markMessageSent?: (orderId: string, kind: "confirmation" | "status", status?: string) => Promise<boolean> | void;
    confirmationFilter?: string;
    setConfirmationFilter?: (value: string) => void;
}

// ── Shared label row inside a card ────────────────────────────────────────────
function InfoRow({ icon: Icon, label, value, valueClass = "" }: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: React.ReactNode;
    valueClass?: string;
}) {
    return (
        <div className="flex items-start gap-2 py-1.5 border-b border-slate-100 last:border-0">
            <Icon className="h-3.5 w-3.5 text-slate-400 mt-0.5 shrink-0" />
            <span className="text-xs text-slate-400 shrink-0 w-20">{label}</span>
            <span className={`text-xs font-medium text-slate-700 flex-1 text-right ${valueClass}`}>
                {value}
            </span>
        </div>
    );
}

// ── Status badge helper ───────────────────────────────────────────────────────
function StatusBadge({ value, map }: {
    value: string;
    map: Record<string, { label: string; className: string }>;
}) {
    const cfg = map[value] ?? { label: value, className: "bg-slate-100 text-slate-600 border-slate-200" };
    return (
        <Badge variant="outline" className={`text-xs rounded-full px-2.5 py-0.5 font-medium border ${cfg.className}`}>
            {cfg.label}
        </Badge>
    );
}

export function OrdersTab({
    orders, loadingOrders, errorOrders, isArabic,
    pagination, onPageChange,
    updateDeliveryStatus, updatePaymentStatus, orderComplete,
    onDeleteOrder,
    markItemAsPrepared,
    confirmByPhone,
    markMessageSent,
    confirmationFilter = "all",
    setConfirmationFilter,
}: OrdersTabProps) {
    const router = useRouter();
    const ar = isArabic;

    // Filter states
    const [searchQuery, setSearchQuery] = useState("");
    const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("all");
    const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
    const [deliveryMethodFilter, setDeliveryMethodFilter] = useState("all");
    const [paymentMethodFilter, setPaymentMethodFilter] = useState("all");
    const [dateFilter, setDateFilter] = useState("all");
    // Which order's «أبعت تحديث الحالة» chips are open
    const [statusMenuFor, setStatusMenuFor] = useState<string | null>(null);

    // Filter orders
    const filteredOrders = orders.filter((order: any) => {
        // Search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            const match = 
                order.orderNumber?.toLowerCase().includes(query) ||
                order.deliveryInfo?.fullName?.toLowerCase().includes(query) ||
                order.deliveryInfo?.phone?.includes(query) ||
                order.deliveryInfo?.address?.toLowerCase().includes(query);
            if (!match) return false;
        }

        // Delivery status filter
        if (deliveryStatusFilter !== "all" && order.deliveryStatus !== deliveryStatusFilter) {
            return false;
        }

        // Payment status filter
        if (paymentStatusFilter !== "all" && order.paymentStatus !== paymentStatusFilter) {
            return false;
        }

        // Delivery method filter
        if (deliveryMethodFilter !== "all" && order.deliveryMethod !== deliveryMethodFilter) {
            return false;
        }

        // Payment method filter
        if (paymentMethodFilter !== "all" && order.paymentMethod !== paymentMethodFilter) {
            return false;
        }

        // Date filter
        if (dateFilter !== "all") {
            const orderDate = new Date(order.createdAt);
            const now = new Date();
            const daysAgo = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24);

            switch (dateFilter) {
                case "today":
                    if (daysAgo > 1) return false;
                    break;
                case "week":
                    if (daysAgo > 7) return false;
                    break;
                case "month":
                    if (daysAgo > 30) return false;
                    break;
            }
        }

        return true;
    });

    const clearFilters = () => {
        setSearchQuery("");
        setDeliveryStatusFilter("all");
        setPaymentStatusFilter("all");
        setDeliveryMethodFilter("all");
        setPaymentMethodFilter("all");
        setDateFilter("all");
    };

    const hasActiveFilters = searchQuery || 
        deliveryStatusFilter !== "all" || 
        paymentStatusFilter !== "all" || 
        deliveryMethodFilter !== "all" || 
        paymentMethodFilter !== "all" || 
        dateFilter !== "all";

    const handleOrderClick = useCallback((orderId: string, event: React.MouseEvent) => {
        const target = event.target as HTMLElement;
        const isInteractiveElement =
            target.closest('button') || target.closest('select') ||
            target.closest('input') || target.closest('[role="combobox"]') ||
            target.closest('[data-interactive="true"]');
        // Do not navigate when the admin is selecting text to copy it
        if (typeof window !== 'undefined' && (window.getSelection()?.toString() || '').length > 0) return;
        if (!isInteractiveElement) router.push(`/orders/${orderId}`);
    }, [router]);

    // ── إرسال رسالة تأكيد الطلب عبر واتساب ────────────────────────────────────
    const handleSendWhatsApp = useCallback((order: any) => {
        const opened = openWhatsAppConfirmation(order);

        if (!opened) {
            toast.error(
                ar
                    ? "رقم هاتف العميل غير صالح أو غير موجود"
                    : "Customer phone number is missing or invalid"
            );
            return;
        }
        // The message leaves from his own WhatsApp; this only records that it did.
        markMessageSent?.(order._id, "confirmation");
    }, [ar, markMessageSent]);

    const handleSendStatus = useCallback((order: any, status: StatusMessageKey) => {
        const opened = openWhatsAppStatus(order, status);
        setStatusMenuFor(null);
        if (!opened) {
            toast.error(ar ? "رقم هاتف العميل غير صالح أو غير موجود" : "Customer phone number is missing or invalid");
            return;
        }
        markMessageSent?.(order._id, "status", status);
    }, [ar, markMessageSent]);


    const getPaymentMethodLabel = (method: string) => {
        const labels: { [key: string]: { en: string; ar: string } } = {
            cash: { en: "Cash", ar: "كاش" },
            card: { en: "Card", ar: "بطاقة" },
            wallet: { en: "Wallet", ar: "محفظة" },
            vodafone_cash: { en: "Vodafone Cash", ar: "فودافون كاش" },
            paymob: { en: "Paymob", ar: "باي موب" }
        };
        return labels[method] || { en: method, ar: method };
    };

    const getDeliveryMethodLabel = (method: string) => {
        const labels: { [key: string]: { en: string; ar: string } } = {
            home: { en: "Home Delivery", ar: "توصيل منزل" },
            pickup: { en: "Store Pickup", ar: "استلام من المتجر" },
            express: { en: "Express", ar: "توصيل سريع" }
        };
        return labels[method] || { en: method, ar: method };
    };

    // status color maps
    const paymentStatusMap: Record<string, { label: string; className: string }> = {
        pending: { label: ar ? "قيد الانتظار" : "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
        paid: { label: ar ? "مدفوع" : "Paid", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
        failed: { label: ar ? "فشل" : "Failed", className: "bg-red-50 text-red-700 border-red-200" },
        completed: { label: ar ? "مكتمل" : "Completed", className: "bg-blue-50 text-[#1640a0] border-blue-200" },
    };

    const deliveryStatusMap: Record<string, { label: string; className: string }> = {
        pending: { label: ar ? "قيد الانتظار" : "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
        shipped: { label: ar ? "تم الشحن" : "Shipped", className: "bg-blue-50 text-[#1640a0] border-blue-200" },
        delivered: { label: ar ? "تم التوصيل" : "Delivered", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
        cancelled: { label: ar ? "ملغي" : "Cancelled", className: "bg-red-50 text-red-700 border-red-200" },
    };

    if (loadingOrders) return <MirvoryPageLoader text={ar ? "جاري التحميل..." : "Loading..."} />;
    if (errorOrders) return (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm">
            <XCircle className="h-4 w-4 shrink-0" />
            {errorOrders}
        </div>
    );

    return (
        <div className="space-y-5" dir={ar ? "rtl" : "ltr"}>

            {/* ── Page heading ─────────────────────────────────────── */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                        <ShoppingBag className="h-4 w-4 text-blue-500" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-slate-800">
                            {ar ? "إدارة الطلبات" : "Order Management"}
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                            {ar ? `${filteredOrders.length} من ${orders.length} طلب` : `${filteredOrders.length} of ${orders.length} orders`}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Filters Section ─────────────────────────────────── */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-slate-500" />
                        <span className="text-sm font-semibold text-slate-700">
                            {ar ? "الفلاتر" : "Filters"}
                        </span>
                    </div>
                    {hasActiveFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearFilters}
                            className="text-slate-500 hover:text-slate-700"
                        >
                            <X className="h-3.5 w-3.5 mr-1" />
                            {ar ? "مسح الفلاتر" : "Clear Filters"}
                        </Button>
                    )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                    {/* Search */}
                    <div className="col-span-2 md:col-span-2 xl:col-span-2">
                        <Label className="text-xs text-slate-500 mb-1 block">
                            {ar ? "بحث" : "Search"}
                        </Label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                                placeholder={ar ? "رقم الطلب، الاسم، الهاتف، العنوان..." : "Order #, name, phone, address..."}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9 h-9 text-sm"
                            />
                        </div>
                    </div>

                    {/* Delivery Status */}
                    <div>
                        <Label className="text-xs text-slate-500 mb-1 block">
                            {ar ? "حالة التوصيل" : "Delivery Status"}
                        </Label>
                        <Select value={deliveryStatusFilter} onValueChange={setDeliveryStatusFilter}>
                            <SelectTrigger className="h-9 text-sm">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
                                <SelectItem value="pending">{ar ? "قيد الانتظار" : "Pending"}</SelectItem>
                                <SelectItem value="shipped">{ar ? "تم الشحن" : "Shipped"}</SelectItem>
                                <SelectItem value="delivered">{ar ? "تم التوصيل" : "Delivered"}</SelectItem>
                                <SelectItem value="cancelled">{ar ? "ملغي" : "Cancelled"}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* WhatsApp confirmation (server-side filter) */}
                    {setConfirmationFilter && (
                        <div>
                            <Label className="text-xs text-slate-500 mb-1 block">
                                {ar ? "تأكيد واتساب" : "WhatsApp confirmation"}
                            </Label>
                            <Select
                                value={confirmationFilter}
                                onValueChange={(v: string) => {
                                    setConfirmationFilter(v);
                                    onPageChange(1);
                                }}
                            >
                                <SelectTrigger className="h-9 text-sm">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CONFIRMATION_FILTERS.map((f) => (
                                        <SelectItem key={f.value} value={f.value}>
                                            {ar ? f.ar : f.en}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {/* Payment Status */}
                    <div>
                        <Label className="text-xs text-slate-500 mb-1 block">
                            {ar ? "حالة الدفع" : "Payment Status"}
                        </Label>
                        <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                            <SelectTrigger className="h-9 text-sm">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
                                <SelectItem value="pending">{ar ? "قيد الانتظار" : "Pending"}</SelectItem>
                                <SelectItem value="paid">{ar ? "مدفوع" : "Paid"}</SelectItem>
                                <SelectItem value="failed">{ar ? "فشل" : "Failed"}</SelectItem>
                                <SelectItem value="completed">{ar ? "مكتمل" : "Completed"}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Delivery Method */}
                    <div>
                        <Label className="text-xs text-slate-500 mb-1 block">
                            {ar ? "طريقة التوصيل" : "Delivery Method"}
                        </Label>
                        <Select value={deliveryMethodFilter} onValueChange={setDeliveryMethodFilter}>
                            <SelectTrigger className="h-9 text-sm">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
                                <SelectItem value="home">{ar ? "توصيل منزل" : "Home Delivery"}</SelectItem>
                                <SelectItem value="pickup">{ar ? "استلام من المتجر" : "Store Pickup"}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Payment Method */}
                    <div>
                        <Label className="text-xs text-slate-500 mb-1 block">
                            {ar ? "طريقة الدفع" : "Payment Method"}
                        </Label>
                        <Select value={paymentMethodFilter} onValueChange={setPaymentMethodFilter}>
                            <SelectTrigger className="h-9 text-sm">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
                                <SelectItem value="cash">{ar ? "كاش" : "Cash"}</SelectItem>
                                <SelectItem value="card">{ar ? "بطاقة" : "Card"}</SelectItem>
                                <SelectItem value="wallet">{ar ? "محفظة" : "Wallet"}</SelectItem>
                                <SelectItem value="vodafone_cash">{ar ? "فودافون كاش" : "Vodafone Cash"}</SelectItem>
                                <SelectItem value="paymob">{ar ? "باي موب" : "Paymob"}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Date Filter */}
                    <div>
                        <Label className="text-xs text-slate-500 mb-1 block">
                            {ar ? "التاريخ" : "Date"}
                        </Label>
                        <Select value={dateFilter} onValueChange={setDateFilter}>
                            <SelectTrigger className="h-9 text-sm">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
                                <SelectItem value="today">{ar ? "اليوم" : "Today"}</SelectItem>
                                <SelectItem value="week">{ar ? "آخر 7 أيام" : "Last 7 Days"}</SelectItem>
                                <SelectItem value="month">{ar ? "آخر 30 يوم" : "Last 30 Days"}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* ── Orders grid ──────────────────────────────────────── */}
            {filteredOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white text-center">
                    <div className="p-4 bg-slate-100 rounded-2xl mb-3">
                        <ShoppingBag className="h-7 w-7 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">
                        {hasActiveFilters 
                            ? (ar ? "لا توجد طلبات تطابق الفلاتر" : "No orders match your filters")
                            : (ar ? "لا توجد طلبات" : "No orders found")
                        }
                    </p>
                    {hasActiveFilters && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                            className="mt-3"
                        >
                            {ar ? "مسح الفلاتر" : "Clear Filters"}
                        </Button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredOrders.map((order: any) => {
                        const paymentMethodLabel = getPaymentMethodLabel(order.paymentMethod || 'cash');
                        const deliveryMethodLabel = getDeliveryMethodLabel(order.deliveryMethod === "home"
                            ? order.deliveryInfo?.address
                            : order.deliveryInfo?.pickupPoint?.stationName);

                        // هل عند الطلب رقم واتساب صالح؟
                        const hasValidPhone = Boolean(getOrderPhone(order));

                        return (
                            <div
                                key={order._id}
                                onClick={(e) => handleOrderClick(order._id, e)}
                                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden cursor-pointer hover:shadow-md hover:border-slate-300 transition-all active:scale-[0.99] group"
                            >
                                {/* ── Card header ──────────────────────────────── */}
                                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <Hash className="h-3.5 w-3.5 text-slate-400" />
                                        <span className="text-sm font-bold text-slate-800 font-mono truncate">
                                            {order.orderNumber}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {(() => {
                                            const status = effectiveConfirmationStatus(order);
                                            // Once the parcel is on its way the delivery badge says it all.
                                            if (["shipped", "delivered", "returned", "refused"].includes(status)) return null;
                                            const sentAt = order.confirmation?.sentAt;
                                            const awaiting = status === "pending_confirmation";
                                            const c = confirmationLabel(status, ar);
                                            const label = awaiting
                                                ? (sentAt
                                                    ? (ar ? "تأكيد: اتبعت — مستني رد" : "Confirm: sent, awaiting reply")
                                                    : (ar ? "تأكيد: لسه ما اتبعتش" : "Confirm: not sent"))
                                                : (ar ? `تأكيد: ${c.label}` : `Confirm: ${c.label}`);
                                            const cls = awaiting && sentAt
                                                ? "bg-sky-50 text-sky-700 border-sky-200"
                                                : c.className;
                                            return (
                                                <Badge variant="outline" className={`text-xs rounded-full px-2.5 py-0.5 font-medium border ${cls}`}>
                                                    {label}
                                                </Badge>
                                            );
                                        })()}
                                        <StatusBadge value={order.deliveryStatus || "pending"} map={deliveryStatusMap} />
                                        <ExternalLink className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500 transition-colors" />
                                    </div>
                                </div>

                                <div className="px-4 py-3 space-y-3">

                                    {/* ── Customer ─────────────────────────────── */}
                                    <div className="flex items-start gap-2">
                                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                                            <User className="h-4 w-4 text-slate-500" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <CopyText className="text-sm font-semibold text-slate-800" value={order.deliveryInfo?.fullName || order.buyer?.fullName ||
                                                    `${order.buyer?.firstName || ''} ${order.buyer?.lastName || ''}`.trim() || "N/A"} />
                                            <p className="text-xs text-slate-400 truncate">{order.buyer?.email || ""}</p>
                                        </div>
                                        <div className="shrink-0 text-xs text-slate-500">
                                            <CopyText dir="ltr" value={order.deliveryInfo?.phone || order.buyer?.phone || ""} />
                                        </div>
                                    </div>

                                    {/* ── Items ────────────────────────────────── */}
                                    <div className="space-y-2">
                                        {order.items?.map((item: any, index: number) => (
                                            <div key={index} className="flex items-center gap-2.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
                                                {/* Color-specific image takes priority over product image */}
                                                <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-slate-200 shrink-0 border border-slate-200">
                                                    <img
                                                        src={
                                                            // 1st: color snapshot image
                                                            (typeof item.color === "object" && item.color?.image)
                                                                ? item.color.image
                                                                // 2nd: item.image (set at order creation from colorImage)
                                                                : item.image
                                                                    ? item.image
                                                                    // 3rd: product images
                                                                    : item.image || getProductImage(item.product)
                                                        }
                                                        alt={item.product?.title || "Product"}
                                                        className="object-cover w-full h-full"
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-semibold text-slate-800 truncate">
                                                        {ar ? item.product?.title : item.product?.titleEn || item.product?.title}
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                                        {/* Color swatch + name — supports both string (legacy) and object (new snapshot) */}
                                                        {item.color && (
                                                            <span className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-full px-1.5 py-0.5">
                                                                <span
                                                                    className="inline-block w-3 h-3 rounded-full border border-slate-300 shrink-0"
                                                                    style={{
                                                                        backgroundColor:
                                                                            typeof item.color === "string"
                                                                                ? item.color
                                                                                : item.color.value || "#000000",
                                                                    }}
                                                                />
                                                                <span className="text-xs text-slate-600">
                                                                    {typeof item.color === "string"
                                                                        ? item.color
                                                                        : item.color.name || item.color.value}
                                                                </span>
                                                            </span>
                                                        )}
                                                        {/* Size badge */}
                                                        {item.size && (
                                                            <span className="inline-flex items-center bg-blue-50 border border-blue-100 text-[#1640a0] rounded-full px-1.5 py-0.5 text-xs font-medium">
                                                                {ar ? "م " : "S "}{item.size}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="shrink-0 flex flex-col items-end gap-1">
                                                    <span className="text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-full px-2 py-0.5">
                                                        ×{item.quantity}
                                                    </span>
                                                    {item.price && (
                                                        <span className="text-xs text-slate-400">{item.price} EGP</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* ── Seller info ──────────────────────────── */}
                                    {order.items?.some((i: any) => i.seller) && (
                                        <div className="space-y-1.5">
                                            {order.items?.map((item: any, index: number) => item.seller && (
                                                <div key={index} className="flex items-center gap-2 p-2 bg-purple-50 border border-purple-100 rounded-xl">
                                                    <Package className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs font-semibold text-purple-800 truncate">
                                                            {item.seller?.firstName && item.seller?.lastName
                                                                ? `${item.seller.firstName} ${item.seller.lastName}`
                                                                : item.seller?.fullName || "N/A"}
                                                        </p>
                                                        {item.seller?.phone && (
                                                            <p className="text-xs text-purple-600">{item.seller.phone}</p>
                                                        )}
                                                    </div>
                                                    {item.seller?.wallet && (
                                                        <span className="text-xs font-bold text-purple-700 shrink-0">
                                                            {item.seller.wallet.balance || 0} EGP
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* ── Financials ───────────────────────────── */}
                                    <div className="grid grid-cols-3 gap-1.5">
                                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-center">
                                            <p className="text-[10px] text-slate-400 uppercase tracking-wide">{ar ? "فرعي" : "Sub"}</p>
                                            <p className="text-xs font-bold text-slate-700 mt-0.5">
                                                {order.subtotal?.toFixed(2) || "0.00"}
                                            </p>
                                        </div>
                                        <div className="bg-red-50 border border-red-100 rounded-xl p-2 text-center">
                                            <p className="text-[10px] text-red-400 uppercase tracking-wide">{ar ? "خصم" : "Disc"}</p>
                                            <p className="text-xs font-bold text-red-600 mt-0.5">
                                                -{order?.discount?.toFixed(2) || "0.00"}
                                            </p>
                                        </div>
                                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-2 text-center">
                                            <p className="text-[10px] text-blue-400 uppercase tracking-wide">{ar ? "شحن" : "Ship"}</p>
                                            <p className="text-xs font-bold text-[#1a4fba] mt-0.5">
                                                {order.shippingFee?.toFixed(2) || "0.00"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Total */}
                                    <div className="flex items-center justify-between px-3 py-2.5 bg-emerald-50 border border-emerald-100 rounded-xl">
                                        <span className="text-xs font-semibold text-emerald-700">{ar ? "الإجمالي" : "Total"}</span>
                                        <span className="text-sm font-bold text-emerald-700">
                                            EGP {order.total?.toFixed(2) || "0.00"}
                                        </span>
                                    </div>
                                    {/* ── Coupon ───────────────────────────── */}
                                    {order.coupon && (
                                        <div className="flex items-center justify-between px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-xl">
                                            <div className="flex items-center gap-2">
                                                <Gift className="h-3.5 w-3.5 text-indigo-500" />
                                                <span className="text-xs font-semibold text-indigo-700">
                                                    {ar ? "كوبون مستخدم" : "Coupon Used"}
                                                </span>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-xs font-bold text-indigo-700">
                                                    {order.coupon.code}
                                                </p>
                                                <p className="text-[10px] text-indigo-500">
                                                    -{order.coupon.discountAmount} EGP
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    {/* ── Meta info grid ───────────────────────── */}
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {/* Date */}
                                        <div className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-[10px] text-slate-400">{ar ? "التاريخ" : "Date"}</p>
                                                <p className="text-xs font-medium text-slate-700 truncate">
                                                    {new Date(order.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Payment method */}
                                        <div className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                            <CreditCard className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-[10px] text-slate-400">{ar ? "الدفع" : "Payment"}</p>
                                                <p className="text-xs font-medium text-slate-700 truncate">
                                                    {ar ? paymentMethodLabel.ar : paymentMethodLabel.en}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Delivery method */}
                                        <div className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                            <Truck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-[10px] text-slate-400">{ar ? "التوصيل" : "Delivery"}</p>
                                                <p className="text-xs font-medium text-slate-700 truncate">
                                                    {order.deliveryMethod || "N/A"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Address */}
                                        <div className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-[10px] text-slate-400">{ar ? "العنوان" : "Address"}</p>
                                                <p className="text-xs font-medium text-slate-700 truncate">
                                                    {order.deliveryInfo?.address || order.deliveryInfo?.pickupPoint?.stationName}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Recipient */}
                                    <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                                        <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <CopyText className="text-xs font-semibold text-slate-700" value={order.deliveryInfo?.fullName || order.buyer?.fullName || "N/A"} />
                                            <div className="text-xs text-slate-500">
                                                <CopyText dir="ltr" value={order.deliveryInfo?.phone || order.buyer?.phone || "N/A"} />
                                            </div>
                                        </div>
                                    </div>

                                    {/* ── Status badges row ────────────────────── */}
                                    <div className="flex flex-wrap gap-1.5">
                                        {/* Preparation */}
                                        <Badge variant="outline" className={`text-xs rounded-full px-2.5 py-0.5 border ${order.isPrepared ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                                            {order.isPrepared ? (ar ? "مجهز" : "Prepared") : (ar ? "قيد التجهيز" : "Preparing")}
                                        </Badge>

                                        {/* Payout */}
                                        <Badge variant="outline" className={`text-xs rounded-full px-2.5 py-0.5 border ${order.payoutProcessed ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                                            {order.payoutProcessed ? (ar ? "تم الدفع" : "Paid Out") : (ar ? "معلق" : "Payout Pending")}
                                        </Badge>

                                        {/* Activated */}
                                        <Badge variant="outline" className={`text-xs rounded-full px-2.5 py-0.5 border ${order.wasActivated ? "bg-blue-50 text-[#1640a0] border-blue-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                                            {ar ? "تفعيل:" : "Act:"} {order.activateCount || 0}
                                        </Badge>

                                        {/* Cancelled */}
                                        <Badge variant="outline" className={`text-xs rounded-full px-2.5 py-0.5 border ${order.wasCanceled ? "bg-red-50 text-red-700 border-red-200" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                                            {ar ? "إلغاء:" : "Can:"} {order.cancelCount || 0}
                                        </Badge>
                                    </div>

                                    {/* Secret code */}
                                    <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                                        <span className="text-xs text-slate-400">{ar ? "كود التوصيل" : "Delivery Code"}</span>
                                        <code className="text-xs font-mono font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-lg">
                                            {order.secretCode}
                                        </code>
                                    </div>

                                    {/* ── Interactive controls ──────────────────── */}
                                    <div
                                        className="grid grid-cols-1 gap-2 pt-1"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {/* Payment status select */}
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-slate-400 w-24 shrink-0">
                                                {ar ? "حالة الدفع" : "Payment Status"}
                                            </span>
                                            <Select
                                                value={order.paymentStatus || "pending"}
                                                onValueChange={(value: string) => updatePaymentStatus(order._id, value)}
                                            >
                                                <SelectTrigger className="h-9 flex-1 rounded-xl border-slate-200 bg-white text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl">
                                                    <SelectItem value="pending">{ar ? "قيد الانتظار" : "Pending"}</SelectItem>
                                                    <SelectItem value="under_review">{ar ? "إيصال تحت المراجعة" : "Receipt under review"}</SelectItem>
                                                    <SelectItem value="paid">{ar ? "مدفوع" : "Paid"}</SelectItem>
                                                    <SelectItem value="failed">{ar ? "فشل" : "Failed"}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {(order.paymentMethod === "instapay" || order.paymentMethod === "wallet") && (
                                            <div className="flex items-center gap-2 text-xs">
                                                <span className="w-24 shrink-0 text-slate-400">{ar ? "تحويل" : "Transfer"}</span>
                                                <span className="font-semibold text-slate-700">
                                                    {order.paymentMethod === "instapay" ? "InstaPay" : "Vodafone Cash"}
                                                </span>
                                                {order.paymentProof?.uploadedAt ? (
                                                    <button
                                                        type="button"
                                                        onClick={async () => {
                                                            try {
                                                                const r = await manualPaymentService.getProofBlob(order._id)
                                                                const url = URL.createObjectURL(r.data as Blob)
                                                                window.open(url, "_blank", "noopener")
                                                                setTimeout(() => URL.revokeObjectURL(url), 60000)
                                                            } catch {
                                                                toast.error(ar ? "تعذر فتح الإيصال" : "Could not open the receipt")
                                                            }
                                                        }}
                                                        className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700"
                                                    >
                                                        {ar ? "عرض الإيصال" : "View receipt"}
                                                    </button>
                                                ) : (
                                                    <span className="text-amber-600">{ar ? "لم يُرفع إيصال بعد" : "No receipt yet"}</span>
                                                )}
                                            </div>
                                        )}

                                        {/* Delivery status select */}
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-slate-400 w-24 shrink-0">
                                                {ar ? "حالة التوصيل" : "Delivery Status"}
                                            </span>
                                            <Select
                                                value={order.deliveryStatus || "pending"}
                                                onValueChange={(value: string) => updateDeliveryStatus(order._id, value)}
                                            >
                                                <SelectTrigger className="h-9 flex-1 rounded-xl border-slate-200 bg-white text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl">
                                                    <SelectItem value="pending">{ar ? "قيد الانتظار" : "Pending"}</SelectItem>
                                                    <SelectItem
                                                        value="shipped"
                                                        disabled={!canShip(effectiveConfirmationStatus(order))}
                                                    >
                                                        {ar ? "تم الشحن" : "Shipped"}
                                                        {!canShip(effectiveConfirmationStatus(order))
                                                            ? (ar ? " — أكّد الطلب الأول" : " — confirm first")
                                                            : ""}
                                                    </SelectItem>
                                                    <SelectItem value="delivered">{ar ? "تم التوصيل" : "Delivered"}</SelectItem>
                                                    <SelectItem value="cancelled">{ar ? "ملغي" : "Cancelled"}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <ShipmentEditorDialog order={order} />

                                        {/* ── WhatsApp confirmation button ──────────── */}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleSendWhatsApp(order)}
                                            disabled={!hasValidPhone}
                                            title={
                                                hasValidPhone
                                                    ? (ar ? "فتح واتساب برسالة تأكيد الطلب" : "Open WhatsApp with the confirmation message")
                                                    : (ar ? "رقم هاتف العميل غير صالح" : "Customer phone number is invalid")
                                            }
                                            className={`w-full h-11 sm:h-10 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] ${hasValidPhone
                                                ? "border-green-200 text-green-700 hover:bg-green-50 hover:border-green-300 hover:text-green-800"
                                                : "border-slate-200 text-slate-400 cursor-not-allowed"
                                                }`}
                                        >
                                            <MessageCircle className="h-4 w-4 mr-1.5" />
                                            {ar ? "إرسال تأكيد واتساب" : "Send WhatsApp Confirmation"}
                                        </Button>

                                        {/* ── Status update message ─────────────────── */}
                                        <div className="space-y-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setStatusMenuFor(statusMenuFor === order._id ? null : order._id)}
                                                disabled={!hasValidPhone}
                                                className="w-full h-11 sm:h-10 rounded-xl text-sm font-semibold border-sky-200 text-sky-700 hover:bg-sky-50"
                                            >
                                                <Send className="h-4 w-4 mr-1.5" />
                                                {ar ? "أبعت تحديث الحالة" : "Send status update"}
                                            </Button>
                                            {statusMenuFor === order._id && (
                                                <div className="grid grid-cols-2 gap-2" data-interactive="true">
                                                    {(Object.keys(STATUS_MESSAGE_LABELS) as StatusMessageKey[]).map((key) => (
                                                        <Button
                                                            key={key}
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleSendStatus(order, key)}
                                                            className="h-10 rounded-xl text-xs font-semibold border-slate-200 text-slate-700 hover:bg-slate-50"
                                                        >
                                                            {ar ? STATUS_MESSAGE_LABELS[key].ar : STATUS_MESSAGE_LABELS[key].en}
                                                        </Button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* ── Confirm by phone ─────────────────────── */}
                                        {confirmByPhone && canConfirmByPhone(effectiveConfirmationStatus(order)) && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    if (window.confirm(
                                                        ar
                                                            ? "تأكيد الطلب بعد الاتصال بالعميل؟ هيتسجل اسمك ووقت التأكيد."
                                                            : "Confirm this order after calling the customer? Your name and the time will be recorded."
                                                    )) {
                                                        confirmByPhone(order._id);
                                                    }
                                                }}
                                                disabled={canShip(effectiveConfirmationStatus(order))}
                                                className={`w-full h-11 sm:h-10 rounded-xl text-sm font-semibold ${canShip(effectiveConfirmationStatus(order))
                                                    ? "border-emerald-100 bg-emerald-50/60 text-emerald-600 cursor-default"
                                                    : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                                    }`}
                                            >
                                                {canShip(effectiveConfirmationStatus(order)) ? (
                                                    <>
                                                        <ShieldCheck className="h-4 w-4 mr-1.5" />
                                                        {ar ? "مؤكد" : "Confirmed"}
                                                    </>
                                                ) : (
                                                    <>
                                                        <PhoneCall className="h-4 w-4 mr-1.5" />
                                                        {ar ? "تأكيد بالهاتف" : "Confirm by phone"}
                                                    </>
                                                )}
                                            </Button>
                                        )}

                                        {/* Complete button */}
                                        <Button
                                            variant="default"
                                            size="sm"
                                            onClick={() => orderComplete(order._id, order.secretCode)}
                                            disabled={order.deliveryStatus === "delivered"}
                                            className={`w-full h-11 sm:h-10 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] ${order.deliveryStatus === "delivered"
                                                ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                                                : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                                                }`}
                                        >
                                            {order.deliveryStatus === "delivered"
                                                ? <><CheckCircle2 className="h-4 w-4 mr-1.5" />{ar ? "مكتمل" : "Completed"}</>
                                                : <><Clock className="h-4 w-4 mr-1.5" />{ar ? "إكمال الطلب" : "Complete Order"}</>
                                            }
                                        </Button>

                                        {/* Delete button — available for all orders, with confirmation dialog */}
                                        {onDeleteOrder && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    if (window.confirm(
                                                        ar
                                                            ? `هل أنت متأكد من حذف الطلب رقم ${order.orderNumber || order._id}؟\nلا يمكن التراجع عن هذا الإجراء.`
                                                            : `Delete order ${order.orderNumber || order._id}?\nThis action cannot be undone.`
                                                    )) {
                                                        onDeleteOrder(order._id)
                                                    }
                                                }}
                                                className="w-full h-9 rounded-xl text-sm font-semibold border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 hover:text-red-700 transition-all active:scale-[0.98]"
                                            >
                                                <Trash2 className="h-4 w-4 mr-1.5" />
                                                {ar ? "حذف الطلب" : "Delete Order"}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Pagination ───────────────────────────────────────── */}
            {!loadingOrders && orders.length > 0 && (
                <PaginationControls
                    currentPage={pagination.currentPage}
                    totalPages={pagination.totalPages}
                    onPageChange={onPageChange}
                    className="justify-end pt-2"
                />
            )}
        </div>
    );
}