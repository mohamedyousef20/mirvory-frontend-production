"use client"

import { PREPAID_DISCOUNT_PERCENT, prepaidDiscountFor } from "@/lib/prepaid"
import { ManualPaymentCard } from "@/components/stitch/ManualPayment"
import { zoneFor } from "@/lib/delivery-times"
import { track } from "@/lib/track"
import { getProductImage } from "@/lib/productVariants"
import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { orderService, cartService, pickupPointService, shippingSettingsService } from '@/lib/api'
import { useAuth } from "@/contexts/AuthProvider"
import { loyaltyService } from "@/lib/api"
import { MIN_REDEEM_POINTS, maxRedeemPoints } from "@/lib/loyalty-rules"
import { useLanguage } from "@/components/language-provider"
import { toast } from 'sonner'
import { GREATER_CAIRO_AREA, getCitiesByGovernorate } from '@/lib/data/greater-cairo-area'
import {
    Loader2, MapPin, User, ShoppingBag, CreditCard,
    Truck, Home, Store, ArrowRight, ArrowLeft, Package,
    Banknote, CheckCircle2
} from 'lucide-react'
import Image from 'next/image'

declare global {
    interface Window {
        fbq?: (
            command: string,
            event: string,
            params?: Record<string, any>
        ) => void
    }
}

interface PickupPoint {
    _id: string
    stationName: string
    address: string
    workingHours: string
    phone?: string
}

// ── Variant types for Buy Now / cart display ──────────────────────────────────
interface BuyNowSelection {
    color?: string
    colorName?: string
    colorImage?: string | null
    size?: string
    quantity: number
    image?: string | null
}

interface DisplayItem {
    _id: string
    title: string
    image: string
    price: number
    quantity: number
    colorName?: string | null
    colorValue?: string | null
    colorImage?: string | null
    size?: string | null
}

/**
 * Parse sessionStorage buyNowItem into { items: DisplayItem[], payloadItems: any[] }.
 * Supports both new { selections[] } and legacy { quantity, color, size } formats.
 */
function parseBuyNowItem(raw: string): { items: DisplayItem[]; payloadItems: any[] } {
    try {
        const parsed = JSON.parse(raw)
        // New format: { productId, title, price, selections[] }
        if (Array.isArray(parsed.selections) && parsed.selections.length > 0) {
            const items: DisplayItem[] = parsed.selections.map((sel: BuyNowSelection, idx: number) => ({
                _id: `${parsed.productId}-${idx}`,
                title: parsed.title || 'Product',
                image: (sel.colorImage || sel.image) ?? '/placeholder.png',
                price: parsed.price ?? 0,
                quantity: sel.quantity,
                colorName: sel.colorName ?? null,
                colorValue: sel.color ?? null,
                colorImage: sel.colorImage ?? null,
                size: sel.size ?? null,
            }))
            const payloadItems = parsed.selections.map((sel: BuyNowSelection) => ({
                productId: parsed.productId,
                quantity: sel.quantity,
                color: sel.color ?? undefined,
                colorName: sel.colorName ?? undefined,
                colorImage: sel.colorImage ?? undefined,
                colorSnapshot: sel.color
                    ? { name: sel.colorName ?? sel.color, value: sel.color, image: sel.colorImage ?? undefined }
                    : undefined,
                size: sel.size ?? undefined,
                image: (sel.colorImage || sel.image) ?? undefined,
            }))
            return { items, payloadItems }
        }
        // Legacy format: { productId, quantity, color, size, image, title, price }
        const colorSnapshot = parsed.color
            ? { name: parsed.colorName ?? parsed.color, value: parsed.color, image: (parsed.colorImage || parsed.image) ?? undefined }
            : undefined
        return {
            items: [{
                _id: parsed.productId,
                title: parsed.title || 'Product',
                image: (parsed.colorImage || parsed.image) ?? '/placeholder.png',
                price: parsed.price ?? 0,
                quantity: parsed.quantity ?? 1,
                colorName: parsed.colorName ?? null,
                colorValue: parsed.color ?? null,
                colorImage: parsed.colorImage ?? null,
                size: parsed.size ?? null,
            }],
            payloadItems: [{
                productId: parsed.productId,
                quantity: parsed.quantity ?? 1,
                color: parsed.color ?? undefined,
                colorName: parsed.colorName ?? undefined,
                colorImage: parsed.colorImage ?? undefined,
                colorSnapshot,
                size: parsed.size ?? undefined,
                image: (parsed.colorImage || parsed.image) ?? undefined,
            }],
        }
    } catch {
        return { items: [], payloadItems: [] }
    }
}

function CheckoutInner() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const isBuyNow = searchParams.get('mode') === 'buyNow'
    const { user } = useAuth()
    const { language } = useLanguage()
    const isAr = language === 'ar'

    const [loading, setLoading] = useState(false)
    const [loadingData, setLoadingData] = useState(true)
    const [fullName, setFullName] = useState('')
    const [phone, setPhone] = useState('')
    const [deliveryMethod, setDeliveryMethod] = useState<'home' | 'pickup'>('home')
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'instapay' | 'wallet'>('cash')
    const [address, setAddress] = useState({
        governorate: '',
        city: '',
        addressLine: '',
    })
    const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>([])
    const [selectedPickupPointId, setSelectedPickupPointId] = useState('')


    const [cartItems, setCartItems] = useState<any[]>([])
    const [buyNowItems, setBuyNowItems] = useState<DisplayItem[]>([])
    const [buyNowPayload, setBuyNowPayload] = useState<any[]>([])
    const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
    const [subtotal, setSubtotal] = useState(0)
    const [shippingSettings, setShippingSettings] = useState<any>(null)

    const shippingFee = useMemo(() => {
        if (!shippingSettings) return 70;
        
        let fee = shippingSettings.shippingFee;
        
        // Free shipping based on minimum order
        if (shippingSettings.freeShippingEnabled && subtotal >= shippingSettings.freeShippingMinimum) {
            fee = 0;
        }
        
        // Free pickup shipping
        if (shippingSettings.freePickupShipping && deliveryMethod === 'pickup') {
            fee = 0;
        }
        
        if (shippingSettings.freeMetroShipping && address.addressLine) {
            const isMetro = shippingSettings.metroAreas?.some((area: string) =>
                address.addressLine.toLowerCase().includes(area.toLowerCase())
            );

            if (isMetro) {
                fee = 0;
            }
        }
        
        return fee;
    }, [subtotal, deliveryMethod, address.addressLine, shippingSettings])
        
    // Loyalty points: the server recomputes and validates the discount at order time.
    const [pointsBalance, setPointsBalance] = useState(0)
    const [usePoints, setUsePoints] = useState(false)
    useEffect(() => {
        if (!user) return
        loyaltyService.getMyLoyalty()
            .then((r: any) => setPointsBalance(Number(r?.data?.loyalty?.points) || 0))
            .catch(() => setPointsBalance(0))
    }, [user])
    const redeemablePoints = useMemo(
        () => maxRedeemPoints(subtotal - (appliedCoupon?.discountAmount || 0), pointsBalance),
        [subtotal, appliedCoupon, pointsBalance]
    )
    const canRedeem = redeemablePoints >= MIN_REDEEM_POINTS
    const pointsToUse = usePoints && canRedeem ? redeemablePoints : 0
    const pointsDiscount = pointsToUse * 0.05

    const prepaidDiscount = prepaidDiscountFor(
        paymentMethod,
        subtotal - (appliedCoupon?.discountAmount || 0) - pointsDiscount
    );
    const total = useMemo(() => {
        let finalTotal = subtotal + shippingFee;
        if (appliedCoupon?.discountAmount) {
            finalTotal -= appliedCoupon.discountAmount;
        }
        return Math.max(0, finalTotal - pointsDiscount - prepaidDiscount);
    }, [subtotal, shippingFee, appliedCoupon, pointsDiscount, prepaidDiscount]);


    const availableCities = useMemo(() => {
        if (!address.governorate) return []
        return getCitiesByGovernorate(address.governorate)
    }, [address.governorate])

    useEffect(() => {
        const loadCheckoutData = async () => {
            try {
                setLoadingData(true)

                let items: any[] = []
                let couponData: any = null

                if (isBuyNow) {
                    // ── Buy Now mode: read item(s) from sessionStorage ──
                    try {
                        const raw = sessionStorage.getItem('buyNowItem')
                        if (raw) {
                            const { items: parsedItems, payloadItems } = parseBuyNowItem(raw)
                            setBuyNowItems(parsedItems)
                            setBuyNowPayload(payloadItems)
                            // Build synthetic cart items for subtotal calc
                            items = parsedItems.map(pi => ({
                                _id: pi._id,
                                product: { _id: pi._id, title: pi.title, images: [pi.image], discountedPrice: pi.price },
                                quantity: pi.quantity,
                                price: pi.price,
                                color: pi.colorValue,
                                colorName: pi.colorName,
                                colorImage: pi.colorImage,
                                size: pi.size,
                            }))
                        }
                    } catch {
                        // sessionStorage read failed — fall back to cart
                    }
                } else {
                    const cartRes = await cartService.getCart();
                    items = cartRes?.data?.items || []
                    couponData = cartRes?.data?.appliedCoupon || null;
                }

                setCartItems(items);
                setAppliedCoupon(couponData);

                const sub = items.reduce(
                    (acc: number, item: any) =>
                        acc + ((item?.product?.discountedPrice ?? item?.price ?? 0) * (item?.quantity ?? 1)),
                    0
                )
                setSubtotal(sub)

                // Load shipping settings
                try {
                    const shippingRes = await shippingSettingsService.getShippingSettings();
                    setShippingSettings(shippingRes.data || shippingRes);
                } catch (sErr) {
                    console.error("Shipping settings fetch error", sErr)
                }

                try {
                    const pickupRes = await pickupPointService.getPickupPoints();
                    setPickupPoints(pickupRes?.data || [])
                    if (pickupRes?.data?.[0]) setSelectedPickupPointId(pickupRes.data[0]._id)
                } catch (pErr) {
                    console.error("Pickup points fetch error", pErr)
                }

                if (user) {
                    setFullName(`${user.firstName || ''} ${user.lastName || ''}`.trim())
                    setPhone(user.phone || '')
                    if (user?.address) {
                        setAddress({
                            governorate: user.address.governorate || '',
                            city: user.address.city || '',
                            addressLine: user.address.addressLine || '',
                        })
                    }
                }
            } catch (err) {
                console.error('Failed to load checkout data:', err)
                toast.error(isAr ? 'فشل تحميل البيانات' : 'Failed to load data')
            } finally {
                setLoadingData(false)
            }
        }
        loadCheckoutData()
    }, [user, isAr])

    const handleSubmit = useCallback(async () => {
        if (!fullName.trim()) {
            toast.error(isAr ? 'الرجاء إدخال الاسم بالكامل' : 'Please enter your full name')
            return
        }

        const phoneRegex = /^01[0125][0-9]{8}$/
        let finalPhone = phone.trim()

        if (!finalPhone || !phoneRegex.test(finalPhone)) {
            toast.error(isAr ? 'الرجاء إدخال رقم هاتف محمول صحيح' : 'Please enter a valid phone number')
            return
        }

        let finalAddressStr = undefined
        let finalFullName = fullName.trim()

        if (deliveryMethod === 'home') {
            if (
                !address.governorate ||
                !address.city ||
                !address.addressLine
            ) {
                toast.error(
                    isAr
                        ? 'الرجاء إدخال بيانات العنوان كاملة'
                        : 'Please complete address information'
                )
                return
            }

            finalAddressStr = `${address.addressLine}, ${address.city}, ${address.governorate}`
        } else if (deliveryMethod === 'pickup' && !selectedPickupPointId) {
            toast.error(isAr ? 'الرجاء اختيار نقطة الاستلام المعتمدة' : 'Please select a pickup point')
            return
        }

        try {
            setLoading(true)

            // In Buy Now mode, send the item directly without touching the cart
            let buyNowOrderItems: any[] | undefined
            if (isBuyNow) {
                try {
                    // Use parsed payload stored in state (already handles selections[] + legacy)
                    if (buyNowPayload.length > 0) {
                        buyNowOrderItems = buyNowPayload
                    } else {
                        // Fallback: re-parse from sessionStorage
                        const raw = sessionStorage.getItem('buyNowItem')
                        if (raw) {
                            const { payloadItems } = parseBuyNowItem(raw)
                            buyNowOrderItems = payloadItems
                        }
                    }
                } catch { /* ignore */ }
            }

            const orderPayload: any = {
                deliveryMethod,
                paymentMethod,
                deliveryInfo: {
                    fullName: finalFullName,
                    phone: finalPhone,
                    address: finalAddressStr,
                    pickupPoint: deliveryMethod === 'pickup' ? selectedPickupPointId : undefined
                },
            }
            if (buyNowOrderItems) orderPayload.items = buyNowOrderItems
            if (pointsToUse > 0) orderPayload.redeemPoints = pointsToUse

            const response = await orderService.createOrder(orderPayload)
            if (response.data) {
                const orderId =
                    response.data?.data?._id ||
                    response.data?._id ||
                    response.data?.order?._id

                // Clean up Buy Now sessionStorage after successful order
                if (isBuyNow) {
                    try { sessionStorage.removeItem('buyNowItem') } catch { /* ignore */ }
                }

                track('purchase', { isAuth: true })
                // Meta Pixel - Purchase Event
                if (typeof window !== 'undefined' && window.fbq) {
                    window.fbq('track', 'Purchase', {
                        value: total,
                        currency: 'EGP',
                    })
                }

                toast.success(
                    isAr
                        ? 'تم تسجيل طلبك بنجاح'
                        : 'Order placed successfully'
                )

                router.push(`/orders/${orderId}`)
            }
        } catch (error: any) {
            console.error("Order creation failed error response:", error?.response?.data)
            toast.error(error?.response?.data?.message || (isAr ? 'فشل في إنشاء الطلب، حاول ثانية' : 'Failed to process order'))
        } finally {
            setLoading(false)
        }
    }, [fullName, phone, deliveryMethod, paymentMethod, address, selectedPickupPointId, isAr, router, buyNowPayload, isBuyNow])

    if (loadingData) {
        return (
            <>
                <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap'); * { font-family: 'Cairo', sans-serif !important; }`}</style>
                <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center" dir={isAr ? "rtl" : "ltr"}>
                    <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-8 w-8 animate-spin text-[#1a4fba]" />
                        <p className="text-sm text-slate-500 font-medium">{isAr ? "جاري التحميل..." : "Loading..."}</p>
                    </div>
                </div>
            </>
        )
    }

    // Show empty-cart screen only in normal cart mode (not Buy Now)
    if (!isBuyNow && cartItems.length === 0) {
        return (
            <>
                <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap'); * { font-family: 'Cairo', sans-serif !important; }`}</style>
                <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center px-4" dir={isAr ? "rtl" : "ltr"}>
                    <div className="text-center space-y-4 max-w-sm bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
                        <ShoppingBag className="h-10 w-10 text-slate-400 mx-auto" />
                        <h2 className="text-xl font-black text-slate-900">{isAr ? "سلة التسوق فارغة" : "Cart is empty"}</h2>
                        <Button onClick={() => router.push('/products')} className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1a4fba] text-white text-sm font-semibold rounded-xl hover:bg-[#1640a0] transition shadow-md shadow-blue-200 h-12">
                            {isAr ? "العودة للتسوق" : "Back to shop"}
                        </Button>
                    </div>
                </div>
            </>
        )
    }

    return (
        <>
            <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap'); * { font-family: 'Cairo', sans-serif !important; }`}</style>
            <section className="min-h-screen bg-[#f4f6fb] py-8 lg:py-12 antialiased" dir={isAr ? "rtl" : "ltr"}>
                <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-lg overflow-hidden flex flex-col lg:flex-row min-h-[80vh]">

                        {/* Left Column - Forms (Order Details) */}
                        <div className="w-full lg:w-10/12 p-6 lg:p-10 bg-white">

                            {/* Header */}
                            <button
                                onClick={() => router.back()}
                                className="flex items-center gap-2 text-gray-800 hover:text-[#1a4fba] transition-colors font-medium text-lg mb-6"
                            >
                                {isAr ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
                                {isAr ? "مواصلة التسوق" : "Continue shopping"}
                            </button>

                            <hr className="mb-6 border-gray-200" />

                            <div className="mb-6 flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-black text-slate-900">{isAr ? "إتمام الطلب" : "Checkout"}</h2>
                                    <p className="text-gray-500 text-sm mt-1">{isAr ? `لديك ${cartItems.length} عناصر في السلة` : `You have ${cartItems.length} items in your cart`}</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {/* 1. Customer Information Card */}
                                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
                                    <h3 className="font-bold flex items-center gap-2 mb-4 text-slate-800">
                                        <User className="w-5 h-5 text-[#1a4fba]" />
                                        {isAr ? "معلومات الاتصال" : "Contact Information"}
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <Label className="text-xs text-slate-500 mb-1 block">{isAr ? "الاسم الكامل" : "Full Name"}</Label>
                                            <Input
                                                value={fullName}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFullName(e.target.value)}
                                                placeholder={isAr ? "الاسم الأول واللقب" : "John Doe"}
                                                className="h-12 bg-slate-50 rounded-xl border-slate-200"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-xs text-slate-500 mb-1 block">{isAr ? "رقم الهاتف" : "Phone"}</Label>
                                            <Input
                                                value={phone}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                                                placeholder="01XXXXXXXXX"
                                                className="h-12 bg-slate-50 rounded-xl border-slate-200 text-left"
                                                dir="ltr"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* 2. Delivery Method Card */}
                                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
                                    <h3 className="font-bold flex items-center gap-2 mb-4 text-slate-800">
                                        <Truck className="w-5 h-5 text-[#1a4fba]" />
                                        {isAr ? "طريقة التوصيل" : "Delivery Method"}
                                    </h3>

                                    <RadioGroup
                                        value={deliveryMethod}
                                        onValueChange={(v: string) => setDeliveryMethod(v as 'home' | 'pickup')}
                                        className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5"
                                    >
                                        <Label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${deliveryMethod === 'home' ? 'border-[#1a4fba] bg-blue-50/50 ring-1 ring-[#1a4fba]' : 'border-slate-200 hover:border-[#1a4fba]'}`}>
                                            <RadioGroupItem value="home" id="home" className="sr-only" />
                                            <Home className={`w-6 h-6 ${deliveryMethod === 'home' ? 'text-[#1a4fba]' : 'text-slate-400'}`} />
                                            <div>
                                                <p className="font-bold text-sm text-slate-800">{isAr ? "توصيل للمنزل (طلب العنوان)" : "Home Delivery (Ask for Address)"}</p>
                                            </div>
                                        </Label>
                                        <Label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${deliveryMethod === 'pickup' ? 'border-[#1a4fba] bg-blue-50/50 ring-1 ring-[#1a4fba]' : 'border-slate-200 hover:border-[#1a4fba]'}`}>
                                            <RadioGroupItem value="pickup" id="pickup" className="sr-only" />
                                            <Store className={`w-6 h-6 ${deliveryMethod === 'pickup' ? 'text-[#1a4fba]' : 'text-slate-400'}`} />
                                            <div>
                                                <p className="font-bold text-sm text-slate-800">{isAr ? "استلام من نقطة استلام" : "Store Pickup (Show Pickup Points)"}</p>
                                            </div>
                                        </Label>
                                    </RadioGroup>
                                    {deliveryMethod === 'home' && (
                                        <div className="mt-4 bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
                                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                                <MapPin className="w-5 h-5 text-[#1a4fba]" />
                                                {isAr ? "عنوان التوصيل" : "Delivery Address"}
                                            </h3>

                                            {/* Governorate */}
                                            <div>
                                                <Label className="text-xs text-slate-500 mb-1 block">
                                                    {isAr ? "المحافظة" : "Governorate"}
                                                </Label>
                                                <select
                                                    value={address.governorate}
                                                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                                                        setAddress({
                                                            governorate: e.target.value,
                                                            city: '',
                                                            addressLine: address.addressLine
                                                        })
                                                    }
                                                    className="w-full h-12 bg-slate-50 rounded-xl px-3 border border-slate-200"
                                                >
                                                    <option value="">
                                                        {isAr ? "اختر المحافظة" : "Select governorate"}
                                                    </option>

                                                    {GREATER_CAIRO_AREA.map((gov: any) => (
                                                        <option key={gov.id} value={gov.id}>
                                                            {isAr ? gov.nameAr : gov.nameEn}
                                                        </option>
                                                    ))}
                                                </select>
                                                {zoneFor(address.governorate) && (
                                                    <p className="mt-1.5 text-xs font-bold text-[#004ac6]">
                                                        {isAr ? `التوصيل المتوقع خلال ${zoneFor(address.governorate)!.hours} (تقديري من شركة الشحن)` : `Estimated delivery: ${zoneFor(address.governorate)!.hoursEn} (by the shipping company)`}
                                                    </p>
                                                )}
                                            </div>

                                            {/* City */}
                                            <div>
                                                <Label className="text-xs text-slate-500 mb-1 block">
                                                    {isAr ? "المدينة" : "City"}
                                                </Label>
                                                <select
                                                    value={address.city}
                                                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                                                        setAddress(prev => ({
                                                            ...prev,
                                                            city: e.target.value
                                                        }))
                                                    }
                                                    className="w-full h-12 bg-slate-50 rounded-xl px-3 border border-slate-200"
                                                    disabled={!address.governorate}
                                                >
                                                    <option value="">
                                                        {isAr ? "اختر المدينة" : "Select city"}
                                                    </option>

                                                    {availableCities.map((city: any) => (
                                                        <option key={city.id} value={city.id}>
                                                            {isAr ? city.nameAr : city.nameEn}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* Address Line */}
                                            <div>
                                                <Label className="text-xs text-slate-500 mb-1 block">
                                                    {isAr ? "تفاصيل العنوان" : "Street Address"}
                                                </Label>
                                                <Input
                                                    value={address.addressLine}
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                        setAddress(prev => ({
                                                            ...prev,
                                                            addressLine: e.target.value
                                                        }))
                                                    }
                                                    placeholder={isAr ? "الشارع، رقم المنزل..." : "Street, building no..."}
                                                    className="h-12 bg-slate-50 rounded-xl border-slate-200"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Pickup Details - Shown dynamically when Store Pickup is selected */}
                                    {deliveryMethod === 'pickup' && (
                                        <div className="mt-4 space-y-3 animate-in fade-in">
                                            <Label className="text-xs text-slate-500 mb-2 block">{isAr ? "اختر نقطة الاستلام المناسبة لك:" : "Select your preferred pickup point:"}</Label>
                                            {pickupPoints.length === 0 ? (
                                                <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-xl text-center">
                                                    {isAr ? "لا توجد نقاط استلام متاحة حالياً" : "No pickup points available currently"}
                                                </p>
                                            ) : (
                                                pickupPoints.map((point) => (
                                                    <div
                                                        key={point._id}
                                                        onClick={() => setSelectedPickupPointId(point._id)}
                                                        className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedPickupPointId === point._id ? 'border-[#1a4fba] bg-blue-50/30 ring-1 ring-[#1a4fba]' : 'border-slate-200 hover:border-[#1a4fba]'}`}
                                                    >
                                                        <div className="flex justify-between items-start">
                                                            <h4 className="font-bold text-slate-800 text-sm">{point.stationName}</h4>
                                                            {selectedPickupPointId === point._id && <CheckCircle2 className="w-4 h-4 text-[#1a4fba]" />}
                                                        </div>
                                                        <p className="text-xs text-slate-500 mt-1">{point.address}</p>
                                                        {point.workingHours && (
                                                            <p className="text-[11px] text-slate-400 mt-1">{isAr ? `مواعيد العمل: ${point.workingHours}` : `Working Hours: ${point.workingHours}`}</p>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* 3. Payment Method Card */}
                                <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
                                    <h3 className="font-bold flex items-center gap-2 mb-4 text-slate-800">
                                        <CreditCard className="w-5 h-5 text-[#1a4fba]" />
                                        {isAr ? "طريقة الدفع" : "Payment"}
                                    </h3>
                                    <RadioGroup
                                        value={paymentMethod}
                                        onValueChange={(v: string) => setPaymentMethod(v as 'cash' | 'instapay' | 'wallet')}
                                        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                                    >
                                        {/* <Label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'card' ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600' : 'border-gray-200 hover:border-blue-300'}`}>
                                        <RadioGroupItem value="card" id="card" className="sr-only" />
                                        <CreditCard className={`w-6 h-6 ${paymentMethod === 'card' ? 'text-[#1a4fba]' : 'text-gray-400'}`} />
                                        <div>
                                            <p className="font-bold text-sm text-gray-800">{isAr ? "بطاقة ائتمانية" : "Card Payment"}</p>
                                        </div>
                                    </Label> */}
                                        <Label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'cash' ? 'border-[#1a4fba] bg-blue-50/50 ring-1 ring-[#1a4fba]' : 'border-slate-200 hover:border-[#1a4fba]'}`}>
                                            <RadioGroupItem value="cash" id="cash" className="sr-only" />
                                            <Banknote className={`w-12 h-12${paymentMethod === 'cash' ? 'text-[#1a4fba]' : 'text-slate-400'}`} />
                                            <div>
                                                <p className="font-bold text-sm text-slate-800">{isAr ? "الدفع عند الاستلام" : "Cash on Delivery"}</p>
                                                <p className="text-xs font-bold text-emerald-700">{isAr ? `ادفع أونلاين بإنستا باي أو فودافون كاش واوفّر ${PREPAID_DISCOUNT_PERCENT}%` : `Pay online by InstaPay or Vodafone Cash and save ${PREPAID_DISCOUNT_PERCENT}%`}</p>
                                            </div>
                                        </Label>

                                        <Label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'instapay' ? 'border-[#1a4fba] bg-blue-50/50 ring-1 ring-[#1a4fba]' : 'border-slate-200 hover:border-[#1a4fba]'}`}>
                                            <RadioGroupItem value="instapay" id="instapay" className="sr-only" />
                                            <span className="material-symbols-outlined text-[24px] text-[#004ac6]">account_balance</span>
                                            <div>
                                                <p className="font-bold text-sm text-slate-800">{isAr ? "إنستا باي" : "InstaPay"}</p>
                                                <p className="text-xs text-slate-500">{isAr ? "تحويل ورفع الإيصال" : "Transfer and upload the receipt"}</p>
                                                <p className="text-xs font-bold text-emerald-700">{isAr ? `وفّر ${PREPAID_DISCOUNT_PERCENT}% على المنتجات` : `Save ${PREPAID_DISCOUNT_PERCENT}% on products`}</p>
                                            </div>
                                        </Label>
                                        <Label className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer transition-all ${paymentMethod === 'wallet' ? 'border-[#1a4fba] bg-blue-50/50 ring-1 ring-[#1a4fba]' : 'border-slate-200 hover:border-[#1a4fba]'}`}>
                                            <RadioGroupItem value="wallet" id="wallet" className="sr-only" />
                                            <span className="material-symbols-outlined text-[24px] text-[#ba1a1a]">wallet</span>
                                            <div>
                                                <p className="font-bold text-sm text-slate-800">{isAr ? "فودافون كاش" : "Vodafone Cash"}</p>
                                                <p className="text-xs text-slate-500">{isAr ? "تحويل ورفع الإيصال" : "Transfer and upload the receipt"}</p>
                                                <p className="text-xs font-bold text-emerald-700">{isAr ? `وفّر ${PREPAID_DISCOUNT_PERCENT}% على المنتجات` : `Save ${PREPAID_DISCOUNT_PERCENT}% on products`}</p>
                                            </div>
                                        </Label>
                                    </RadioGroup>
                                    {paymentMethod !== 'cash' && <ManualPaymentCard method={paymentMethod} amount={total} />}
                                </div>
                            </div>

                        </div>

                        {/* Right Column - Order Summary */}
                        <div className="w-full lg:w-5/12 bg-[#0d2f75] text-white p-6 lg:p-10 flex flex-col justify-between rounded-t-[2rem] lg:rounded-t-none lg:rounded-s-[2rem] rtl:lg:rounded-s-none rtl:lg:rounded-e-[2rem] shadow-2xl z-10 -mt-6 lg:mt-0 lg:-ms-6 rtl:lg:ms-0 rtl:lg:-me-6">

                            <div>
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="text-xl font-bold">{isAr ? "تفاصيل الطلب" : "Order Summary"}</h3>
                                    <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                                        <Package className="w-6 h-6 text-white" />
                                    </div>
                                </div>

                                {/* Cart Items Summary */}
                                <div className="max-h-[35vh] overflow-y-auto custom-scrollbar pe-2 space-y-4 mb-6">
                                    {(isBuyNow ? buyNowItems : cartItems).map((item: any, idx: number) => {
                                        const product = item.product || {};
                                        // For buy-now DisplayItems, price is at root; for cart items, it's nested
                                        const unitPrice = (item.price ?? item.product?.discountedPrice ?? 0)
                                        const itemTotal = (item.quantity || 0) * unitPrice
                                        // colorImage priority: DisplayItem.colorImage → item.colorImage → product.images[0]
                                        const displayImage = item.colorImage || item.image || getProductImage(product) || '/placeholder.png'
                                        // Color: DisplayItem uses colorValue; cart items use item.color or item.colors[0]
                                        const colorValue = item.colorValue || item.color || (item.colors?.length > 0 ? item.colors[0] : null)
                                        const colorLabel = item.colorName || colorValue
                                        const size = item.size || (item.sizes?.length > 0 ? item.sizes[0] : null)
                                        const title = item.title || product.title || 'Product'
                                        return (
                                            <div
                                                key={item._id || idx}
                                                className="flex gap-4 items-center bg-white/10 p-3 rounded-xl border border-white/20"
                                            >
                                                {/* IMAGE — colorImage takes priority */}
                                                <div className="w-16 h-16 bg-white rounded-lg overflow-hidden shrink-0 relative">
                                                    <Image
                                                        src={displayImage}
                                                        alt={title}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>

                                                {/* DETAILS */}
                                                <div className="flex-1 min-w-0">
                                                    <h5 className="font-medium text-sm text-white truncate">
                                                        {title}
                                                    </h5>

                                                    <p className="text-blue-200 text-xs mt-1">
                                                        {isAr ? "الكمية:" : "Qty:"} {item.quantity}
                                                    </p>

                                                    {/* COLOR swatch + name */}
                                                    {colorValue && (
                                                        <p className="text-blue-200 text-xs mt-1 flex items-center gap-1">
                                                            <span className="inline-block w-2.5 h-2.5 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: colorValue }} />
                                                            {colorLabel}
                                                        </p>
                                                    )}

                                                    {/* SIZE badge */}
                                                    {size && (
                                                        <p className="text-blue-200 text-xs mt-1">
                                                            {isAr ? "م " : "S "}{size}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* PRICE */}
                                                <div className="text-white font-bold whitespace-nowrap">
                                                    ج.م {itemTotal.toFixed(2)}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {appliedCoupon && (
                                    <div className="p-3 rounded-xl bg-green-500/10 border border-green-400/30 text-green-200">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm">
                                                {isAr ? "كوبون مطبق:" : "Coupon Applied:"} {appliedCoupon.code}
                                            </span>
                                            <span className="font-bold">
                                                -{appliedCoupon.discountAmount} ج.م
                                            </span>
                                        </div>
                                        <div className="text-xs mt-1 text-green-100/80">
                                            {isAr
                                                ? `قبل الخصم: ${appliedCoupon.originalTotal} ج.م`
                                                : `Before discount: ${appliedCoupon.originalTotal} EGP`}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div>
                                <hr className="border-blue-400/50 mb-4" />

                                <div className="flex justify-between items-center mb-3">
                                    <p className="text-blue-100 font-medium">{isAr ? "المجموع الفرعي" : "Subtotal"}</p>
                                    <p className="font-bold">ج.م{subtotal.toFixed(2)}</p>
                                </div>

                                {user && canRedeem && (
                                    <label className="flex items-center justify-between gap-3 mb-3 p-3 rounded-xl bg-white/10 border border-white/20 cursor-pointer">
                                        <span className="text-sm text-blue-50">
                                            {isAr
                                                ? `استخدم نقاطي (${redeemablePoints} نقطة = ${(redeemablePoints * 0.05).toFixed(2)} ج.م)`
                                                : `Use my points (${redeemablePoints} pts = EGP ${(redeemablePoints * 0.05).toFixed(2)})`}
                                        </span>
                                        <input type="checkbox" className="h-5 w-5" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} />
                                    </label>
                                )}
                                {pointsToUse > 0 && (
                                    <div className="flex justify-between items-center mb-3">
                                        <p className="text-blue-100 font-medium">{isAr ? "خصم النقاط" : "Points discount"}</p>
                                        <p className="font-bold">-ج.م{pointsDiscount.toFixed(2)}</p>
                                    </div>
                                )}

                                {prepaidDiscount > 0 && (
                                    <div className="flex justify-between items-center mb-3">
                                        <p className="text-blue-100 font-medium">{isAr ? "خصم الدفع أونلاين (5%)" : "Online payment discount (5%)"}</p>
                                        <p className="font-bold">-ج.م{prepaidDiscount.toFixed(2)}</p>
                                    </div>
                                )}

                                <div className="flex justify-between items-center mb-3">
                                    <p className="text-blue-100 font-medium">{isAr ? "الشحن" : "Shipping"}</p>
                                    <p className="font-bold">{shippingFee === 0 ? (isAr ? 'مجاني' : 'Free') : `ج.م${shippingFee.toFixed(2)}`}</p>
                                </div>

                                <div className="flex justify-between items-center mb-6">
                                    <p className="text-white font-bold text-lg">{isAr ? "الإجمالي" : "Total"}</p>
                                    <p className="text-white font-bold text-xl">ج.م{total.toFixed(2)}</p>
                                </div>

                                <Button
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="w-full h-14 bg-white hover:bg-blue-50 text-[#0d2f75] border border-white rounded-2xl text-lg font-black flex justify-between items-center px-6 transition-transform active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 shadow-[0_4px_14px_0_rgba(0,0,0,0.08)]"
                                >
                                    <span>ج.م{total.toFixed(2)}</span>
                                    <span className="flex items-center gap-2">
                                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isAr ? "إتمام الطلب" : "Checkout")}
                                    </span>
                                </Button>
                            </div>

                        </div>
                    </div>
                </div>
            </section>
        </>
    )
}

export default function Checkout() {
  return (
    <Suspense>
      <CheckoutInner />
    </Suspense>
  )
}
