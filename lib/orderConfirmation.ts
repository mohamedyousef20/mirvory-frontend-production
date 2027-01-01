// lib/orderConfirmation.ts
// One place for the WhatsApp confirmation status labels/colours used by the
// admin panel. Mirrors utils/whatsappConfirmationStatus.js on the backend.

export const CONFIRMATION_STATUS = {
  PENDING: "pending_confirmation",
  CONFIRMED: "confirmed",
  CANCELLED_BY_CUSTOMER: "cancelled_by_customer",
  NO_RESPONSE: "no_response",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  RETURNED: "returned",
  REFUSED: "refused",
} as const;

export type ConfirmationStatus = (typeof CONFIRMATION_STATUS)[keyof typeof CONFIRMATION_STATUS];

export const CONFIRMATION_STATUS_MAP: Record<
  string,
  { ar: string; en: string; className: string }
> = {
  pending_confirmation: {
    ar: "بانتظار التأكيد",
    en: "Awaiting confirmation",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  confirmed: {
    ar: "مؤكد",
    en: "Confirmed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  cancelled_by_customer: {
    ar: "ألغى العميل",
    en: "Cancelled by customer",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  no_response: {
    ar: "لا يوجد رد",
    en: "No response",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  shipped: {
    ar: "تم الشحن",
    en: "Shipped",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  delivered: {
    ar: "تم التوصيل",
    en: "Delivered",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  returned: {
    ar: "مرتجع",
    en: "Returned",
    className: "bg-violet-50 text-violet-700 border-violet-200",
  },
  refused: {
    ar: "مرفوض عند الاستلام",
    en: "Refused",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function confirmationLabel(status?: string | null, isArabic = true) {
  const cfg = CONFIRMATION_STATUS_MAP[String(status || "pending_confirmation")];
  if (!cfg) return { label: status || "", className: "bg-slate-100 text-slate-600 border-slate-200" };
  return { label: isArabic ? cfg.ar : cfg.en, className: cfg.className };
}

/**
 * Orders created before this feature have no confirmationStatus. Derive the
 * badge from deliveryStatus so an old delivered order never shows as "awaiting".
 */
export function effectiveConfirmationStatus(order: {
  confirmationStatus?: string | null;
  deliveryStatus?: string | null;
}): string {
  if (order?.confirmationStatus) return order.confirmationStatus;
  switch (order?.deliveryStatus) {
    case "shipped":
      return CONFIRMATION_STATUS.SHIPPED;
    case "delivered":
      return CONFIRMATION_STATUS.DELIVERED;
    case "cancelled":
      return CONFIRMATION_STATUS.REFUSED;
    default:
      return CONFIRMATION_STATUS.PENDING;
  }
}

/** Only a confirmed order may be shipped (the API enforces this too). */
export function canShip(status?: string | null) {
  return status === CONFIRMATION_STATUS.CONFIRMED;
}

/** A customer can still change their answer until the parcel ships. */
export function canConfirmByPhone(status?: string | null) {
  return !["shipped", "delivered", "returned"].includes(String(status || ""));
}

export const CONFIRMATION_FILTERS = [
  { value: "all", ar: "كل التأكيدات", en: "All confirmations" },
  { value: "awaiting", ar: "مستني رد العميل", en: "Awaiting reply" },
  { value: "pending_confirmation", ar: "بانتظار التأكيد", en: "Pending" },
  { value: "confirmed", ar: "مؤكد", en: "Confirmed" },
  { value: "no_response", ar: "لا يوجد رد", en: "No response" },
  { value: "cancelled_by_customer", ar: "ألغى العميل", en: "Cancelled" },
] as const;
