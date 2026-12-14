// Builds the admin's one-tap WhatsApp reply for an unavailable-product request.
// The message only repeats what the customer actually sent us, plus the status line.
import { normalizeEgyptianPhone } from "@/lib/whatsapp"

export interface RequestReplyInput {
  phone?: string | null
  guestName?: string | null
  user?: { firstName?: string | null; lastName?: string | null } | null
  productName?: string | null
  product?: { title?: string | null } | null
  brand?: string | null
  size?: string | null
  color?: string | null
  quantity?: number | null
  maxBudget?: number | null
  notes?: string | null
}

export function requestCustomerName(request: RequestReplyInput): string | null {
  const full = `${request.user?.firstName ?? ""} ${request.user?.lastName ?? ""}`.trim()
  return full || request.guestName?.trim() || null
}

export function requestProductName(request: RequestReplyInput): string | null {
  return request.productName?.trim() || request.product?.title?.trim() || null
}

// «جاري البحث» is the line the owner asked for; everything above it is the request itself.
export function buildRequestReplyText(request: RequestReplyInput): string {
  const name = requestCustomerName(request)
  const product = requestProductName(request)
  const lines: string[] = []

  lines.push(name ? `أهلاً ${name}،` : "أهلاً،")
  lines.push("بخصوص طلبك من ميرفوري:")
  if (product) lines.push(`• المنتج: ${product}`)
  if (request.brand?.trim()) lines.push(`• الماركة: ${request.brand.trim()}`)
  if (request.size?.trim()) lines.push(`• المقاس: ${request.size.trim()}`)
  if (request.color?.trim()) lines.push(`• اللون: ${request.color.trim()}`)
  if (request.notes?.trim()) lines.push(`• ملاحظاتك: ${request.notes.trim()}`)
  if (typeof request.quantity === "number" && request.quantity > 1) lines.push(`• الكمية: ${request.quantity}`)
  lines.push("الحالة: جاري البحث 🔎 هنبلغك أول ما يتوفر.")
  lines.push("شكرًا لثقتك في ميرفوري.")

  return lines.join("\n")
}

// null when the stored phone cannot be turned into a wa.me number.
export function buildRequestWhatsAppUrl(request: RequestReplyInput): string | null {
  const number = normalizeEgyptianPhone(request.phone)
  if (!number) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(buildRequestReplyText(request))}`
}
