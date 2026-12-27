"use client"
import { TierBlock } from "@/components/tier-label"
import { PrepaidNote } from "@/components/prepaid-note"
import { DELIVERY_ZONES, DELIVERY_NOTE, DELIVERY_NOTE_EN } from "@/lib/delivery-times"
import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { ProductMobile } from "@/components/stitch/ProductScreen"
import { MirrorNote } from "@/components/mirror-note"
import { Card, CardContent } from "@/components/ui/card"
import { MirvoryPageLoader } from "./MirvoryLoader"
import Image from "next/image"
import Link from "next/link"
import { TrustGuarantees } from "@/components/trust-guarantees"
import { STORE_POLICIES } from "@/lib/store-policies"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  ShoppingCart, Heart, Share2, Truck,
  ShieldCheck, RotateCcw, Minus, Plus, AlertCircle,
  Pencil,
  Loader2,
  Trash2,
  Zap,
  CheckCircle2,
  Play,
} from "lucide-react"
import { toast } from "sonner"
import { cartService, productService, ratingService, wishlistService } from "@/lib/api"
import { addToGuestCart } from "@/lib/guestCart"
import RatingStars from "@/components/Rating/RatingStars"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/contexts/AuthProvider"
import { useRouter } from "next/navigation"
import {
  findColor,
  getColorStock,
  getDefaultColor,
  getProductImage,
  getTotalStock,
} from "@/lib/productVariants"

function getYouTubeEmbedUrl(url: string): string | null {
  if (!url || typeof url !== 'string') return null
  const trimmed = url.trim()
  try {
    const u = new URL(trimmed)
    const host = u.hostname.replace(/^(www\.|m\.)/, '')

    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('?')[0].split('/')[0]
      if (id) return `https://www.youtube-nocookie.com/embed/${id}`
    }

    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`

      const embedMatch = u.pathname.match(/\/embed\/([^/?]+)/)
      if (embedMatch) return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`

      const shortsMatch = u.pathname.match(/\/shorts\/([^/?]+)/)
      if (shortsMatch) return `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}`
    }

    return null
  } catch {
    return null
  }
}

function ProductVideoEmbed({ url }: { url: string }) {
  const embedUrl = getYouTubeEmbedUrl(url)

  if (embedUrl) {
    return (
      <div className="space-y-3">
        <div className="relative w-full rounded-2xl overflow-hidden border border-[#1a4fba]/25 shadow-md bg-slate-900"
          style={{ paddingBottom: '56.25%' }}>
          <iframe
            src={embedUrl}
            title="فيديو المنتج"
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
          />
        </div>
      </div>
    )
  }

  const looksLikeUrl = /^https?:\/\//i.test(url.trim())
  if (looksLikeUrl) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
        <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
          <Play className="w-6 h-6 text-red-500 fill-red-500" />
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-xl hover:bg-red-700 transition">
          مشاهدة الفيديو على يوتيوب ↗
        </a>
      </div>
    )
  }

  return (
    <div className="py-6 text-center text-sm text-muted-foreground bg-slate-50 rounded-2xl border border-slate-200">
      رابط الفيديو غير صالح أو مفقود.
    </div>
  )
}

interface ColorSize {
  size: string
  quantity: number
}

interface ProductColor {
  name: string
  value: string
  image?: string | null
  available: boolean
  sizes?: ColorSize[]
}

interface Product {
  _id: string
  title: string
  description: string
  price: number
  discountPercentage: number
  discountedPrice: number
  quantity: number
  sold: number
  /** v5: no global images[] / sizes[]. Images, sizes and stock live inside each color. */
  colors: ProductColor[]
  ratings: {
    average: number
    count: number
    distribution: { 1: number; 2: number; 3: number; 4: number; 5: number }
  }
  category: {
    _id: string
    name: string
    nameEn: string
  }
  isFeatured: boolean
  status: 'available' | 'pending' | 'sold'
  createdAt: string
  updatedAt: string
  videoUrl?: string
}

interface Review {
  id: string
  _id?: string
  rating: number
  comment?: string
  user?: { _id?: string; fullName: string | null }
  createdAt: string
}

interface RelatedProduct {
  _id: string
  title: string
  price: number
  discountPercentage: number
  discountedPrice: number
  image?: string | null
  colors?: ProductColor[]
  ratings: { average: number; count: number }
}

const ProductDetail = ({ productId, initialProduct }: { productId: string; initialProduct?: Product | null }) => {
  const { language } = useLanguage()
  const { user, cookiesReady } = useAuth()
  const isLoggedIn = Boolean(user)
  const router = useRouter()

  const [product, setProduct] = useState<Product | null>(initialProduct ?? null)
  // With server-provided data the page renders its content in the HTML instead of a loader.
  const [isLoading, setIsLoading] = useState(!initialProduct)
  const [mainImage, setMainImage] = useState(
    initialProduct ? (getDefaultColor(initialProduct)?.image || getProductImage(initialProduct)) : ''
  )
  // The server already sent this product, so the first color is chosen from the start
  // and the HTML carries the sizes and price instead of an empty shell.
  const initialColorValue = initialProduct ? (getDefaultColor(initialProduct)?.value || '') : ''
  const [selectedColor, setSelectedColor] = useState<string>(initialColorValue)
  const [selectedSize, setSelectedSize] = useState<string>('')
  const [selectedSizes, setSelectedSizes] = useState<string[]>([''])
  const [selectedColors, setSelectedColors] = useState<string[]>(initialColorValue ? [initialColorValue] : [''])
  // Which product the server data has already been applied for.
  const appliedServerIdRef = useRef<string | null>(initialProduct?._id ? String(initialProduct._id) : null)

  const [quantity, setQuantity] = useState(1)
  const [relatedProducts, setRelatedProducts] = useState<RelatedProduct[]>([])
  const [isFavorite, setIsFavorite] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [userRatingId, setUserRatingId] = useState<string | null>(null)
  const [ratingInput, setRatingInput] = useState(0)
  const [commentInput, setCommentInput] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const [isLoadingReviews, setIsLoadingReviews] = useState(false)
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null)
  const userId = user?._id || null
  const reviewFormRef = useRef<HTMLFormElement | null>(null)

  // v5: a color's sizes are ONLY the sizes stored inside that color
  const getSizesForColor = useCallback(
    (colorValue: string): ColorSize[] => {
      if (!product) return []
      return findColor(product, colorValue)?.sizes ?? []
    },
    [product]
  )

  const activeSizes: ColorSize[] = useMemo(
    () => (selectedColor ? getSizesForColor(selectedColor) : []),
    [selectedColor, getSizesForColor]
  )

  // Available quantity = stock of the selected color + size (0 until a size is chosen)
  const maxQty: number = useMemo(() => {
    if (!selectedSize) return 0
    return activeSizes.find(s => s.size === selectedSize)?.quantity ?? 0
  }, [selectedSize, activeSizes])

  // Server data arrives as a prop. Apply it whenever it is for a product the page is not
  // already showing, so a client-side move between products never waits on a refetch.
  useEffect(() => {
    if (!initialProduct?._id) return
    const sid = String(initialProduct._id)
    if (appliedServerIdRef.current === sid) return
    appliedServerIdRef.current = sid
    const pd = initialProduct as Product
    const firstColor = getDefaultColor(pd)
    setProduct(pd)
    setMainImage(firstColor?.image || getProductImage(pd))
    setSelectedColor(firstColor?.value || '')
    setSelectedColors([firstColor?.value || ''])
    setSelectedSize('')
    setSelectedSizes([''])
    setQuantity(1)
    setError(null)
    setIsLoading(false)
  }, [initialProduct])

  const handleReload = useCallback(() => {
    setIsLoading(true)
    setProduct(null)
    setError(null)
  }, [])

  useEffect(() => {
    const fetchProduct = async () => {
      // The HTML already carries this product. Refetching it here is what put the loading
      // screen back on screen for the length of the request, so only load the related items.
      if (appliedServerIdRef.current === productId) {
        const categoryId = initialProduct?.category?._id
        if (categoryId) fetchRelatedProducts(String(categoryId))
        return
      }
      try {
        setIsLoading(true)
        setError(null)

        const response = await productService.getProductById(productId)
        if (response.data && response.data.product) {
          const pd = response.data.product as Product
          setProduct(pd)

          const firstColor = getDefaultColor(pd)
          setMainImage(firstColor?.image || getProductImage(pd))

          if (firstColor) {
            setSelectedColor(firstColor.value)
            setSelectedColors([firstColor.value])
          } else {
            setSelectedColor('')
            setSelectedColors([''])
          }
          setSelectedSize('')
          setSelectedSizes([''])
          setQuantity(1)

          if (pd.category?._id) {
            fetchRelatedProducts(pd.category._id)
          }
        } else {
          const msg = language === 'ar' ? 'حدث خطأ أثناء تحميل المنتج' : 'Error loading product'
          setError(msg)
          toast.error(msg)
        }
      } catch (err) {
        console.error('Error fetching product:', err)
        const msg = language === 'ar' ? 'حدث خطأ أثناء تحميل المنتج' : 'Error loading product'
        setError(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    }

    const fetchRelatedProducts = async (categoryId: string) => {
      try {
        const response = await productService.getProducts({ category: categoryId, limit: 4, exclude: productId })
        if (response.data?.data) setRelatedProducts(response.data.data)
      } catch {
        setRelatedProducts([])
      }
    }

    if (productId) fetchProduct()
  }, [productId, language, initialProduct])

  useEffect(() => {
    const checkFavorite = async () => {
      try {
        const response = await wishlistService.getWishlist()
        const items = response.data?.items || response.data?.products || []
        setIsFavorite(items.some((item: { product?: { _id?: string } | string }) =>
          (typeof item.product === 'object' ? item.product?._id : item.product) === productId
        ))
      } catch {
        setIsFavorite(false)
      }
    }
    if (productId && product && isLoggedIn) checkFavorite()
    else setIsFavorite(false)
  }, [productId, product, isLoggedIn])

  const handleColorSelect = useCallback((colorValue: string) => {
    setSelectedColor(colorValue)
    setSelectedColors([colorValue])
    setSelectedSize('')
    setSelectedSizes([''])
    setQuantity(1)

    if (product) {
      // The main image is ALWAYS the selected color's own image
      const colorObj = findColor(product, colorValue)
      if (colorObj?.image) setMainImage(colorObj.image)
    }
  }, [product])

  const handleSizeSelect = useCallback((sizeValue: string) => {
    setSelectedSize(sizeValue)
    setSelectedSizes([sizeValue])
    setQuantity(1)
  }, [])

  const handleQuantityChange = useCallback((value: number) => {
    const next = Math.max(1, maxQty > 0 ? Math.min(value, maxQty) : 1)
    setQuantity(next)
  }, [maxQty])

  const validateSelections = useCallback((): boolean => {
    if (!product) return false

    if (!selectedColor) {
      toast.error(language === 'ar' ? 'يرجى اختيار اللون' : 'Please select a color')
      return false
    }
    if (!selectedSize) {
      toast.error(language === 'ar' ? 'يرجى اختيار المقاس' : 'Please select a size')
      return false
    }
    if (maxQty === 0) {
      toast.error(language === 'ar' ? 'هذا المقاس غير متوفر حالياً' : 'This size is currently out of stock')
      return false
    }
    if (quantity > maxQty) {
      toast.error(language === 'ar' ? `الكمية المتاحة ${maxQty} فقط` : `Only ${maxQty} available`)
      return false
    }
    return true
  }, [product, selectedColor, selectedSize, maxQty, quantity, language])

  const addToCartHandler = useCallback(async () => {
    if (!validateSelections()) return
    if (!product) return

    const colorObj = findColor(product, selectedColor)
    const colorImage = colorObj?.image || null

    try {
      if (isLoggedIn) {
        if (!cookiesReady) await new Promise(r => setTimeout(r, 1500))

        await cartService.addToCart({
          productId,
          quantity,
          sizes: selectedSizes,
          colors: selectedColors,
        })
        toast.success(language === 'ar' ? 'تم إضافة المنتج إلى السلة بنجاح' : 'Product added to cart successfully')
      } else {
        addToGuestCart({
          productId,
          quantity,
          size: selectedSize || null,
          color: selectedColor || null,
          colorName: colorObj?.name ?? null,
          colorImage,
          title: product.title,
          image: colorImage,
          price: product.discountedPrice || product.price,
          maxQuantity: maxQty,
        })
        toast.success(language === 'ar' ? 'تم إضافة المنتج إلى السلة بنجاح' : 'Product added to cart successfully')
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (language === 'ar' ? 'فشل إضافة المنتج إلى السلة' : 'Failed to add product to cart')
      toast.error(msg)
    }
  }, [validateSelections, product, selectedColor, selectedSize, selectedColors, selectedSizes, productId, quantity, isLoggedIn, cookiesReady, language])

  const handleBuyNow = useCallback(() => {
    if (!validateSelections()) return
    if (!product) return

    const buyNowItem = {
      productId,
      quantity,
      color: selectedColor || null,
      size: selectedSize || null,
      colorName: findColor(product, selectedColor)?.name ?? null,
      image: findColor(product, selectedColor)?.image ?? null,
      title: product.title,
      price: product.discountedPrice ?? product.price,
    }

    try {
      sessionStorage.setItem('buyNowItem', JSON.stringify(buyNowItem))
    } catch {
      toast.error(language === 'ar' ? 'تعذر تخزين البيانات — يُرجى إضافة المنتج للسلة' : 'Could not store data — please add to cart instead')
      return
    }

    router.push(isLoggedIn ? '/checkout?mode=buyNow' : '/guest-checkout?mode=buyNow')
  }, [validateSelections, product, productId, quantity, selectedColor, selectedSize, isLoggedIn, language, router])

  const toggleWishlist = useCallback(async () => {
    if (!isLoggedIn) {
      toast.error(language === 'ar' ? 'يجب تسجيل الدخول لإضافة المنتج إلى المفضلة' : 'Please log in to add products to your favorites')
      return
    }
    try {
      await wishlistService.toggleWishlist(productId)
      setIsFavorite(p => !p)
      toast.success(!isFavorite
        ? (language === 'ar' ? 'تمت الإضافة إلى المفضلة' : 'Added to favorites')
        : (language === 'ar' ? 'تمت الإزالة من المفضلة' : 'Removed from favorites')
      )
    } catch {
      toast.error(language === 'ar' ? 'فشل تحديث المفضلة' : 'Failed to update favorites')
    }
  }, [productId, isFavorite, language, isLoggedIn])

  const fetchRatings = useCallback(async () => {
    try {
      setIsLoadingReviews(true)
      const res = await ratingService.getProductRatings(productId)
      setReviews(res?.data?.data || [])
    } catch {
      toast.error(language === 'ar' ? 'فشل تحميل التقييمات' : 'Failed to load reviews')
    } finally {
      setIsLoadingReviews(false)
    }
  }, [productId, language])

  useEffect(() => { if (productId) fetchRatings() }, [productId, fetchRatings])

  useEffect(() => {
    if (!userId) { setUserRatingId(null); setRatingInput(0); setCommentInput(''); return }
    const existing = reviews.find(r => r?.user?._id === userId)
    if (existing) {
      setUserRatingId(existing._id || null)
      setRatingInput(existing.rating)
      setCommentInput(existing.comment || '')
    } else {
      setUserRatingId(null); setRatingInput(0); setCommentInput('')
    }
  }, [userId, reviews])

  const handleEditReview = useCallback((review: Review) => {
    if (!review._id) { toast.error(language === 'ar' ? 'تعذر العثور على التقييم' : 'Could not find review'); return }
    setUserRatingId(review._id)
    setRatingInput(review.rating)
    setCommentInput(review.comment || '')
    reviewFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    toast.info(language === 'ar' ? 'يمكنك الآن تعديل تقييمك' : 'You can now edit your review')
  }, [language])

  const handleSubmitReview = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user) { toast.error(language === 'ar' ? 'يرجى تسجيل الدخول' : 'Please log in'); return }
    if (!ratingInput) { toast.error(language === 'ar' ? 'يرجى اختيار تقييم' : 'Please select a rating'); return }
    setIsSubmittingReview(true)
    try {
      const payload = { rating: ratingInput, comment: commentInput.trim() || undefined }
      if (userRatingId) {
        await ratingService.updateRating(productId, userRatingId, payload)
        toast.success(language === 'ar' ? 'تم تحديث تقييمك' : 'Review updated')
      } else {
        await ratingService.createRating(productId, payload)
        toast.success(language === 'ar' ? 'تم إضافة تقييمك' : 'Review submitted')
      }
      await fetchRatings()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (language === 'ar' ? 'فشل حفظ التقييم' : 'Failed to save review')
      toast.error(msg)
    } finally {
      setIsSubmittingReview(false)
    }
  }

  const handleDeleteReview = useCallback(async (ratingId?: string) => {
    const targetId = ratingId || userRatingId
    if (!targetId) { toast.error(language === 'ar' ? 'لم يتم العثور على التقييم' : 'Review not found'); return }
    if (!confirm(language === 'ar' ? 'هل أنت متأكد من حذف هذا التقييم؟' : 'Delete this review?')) return
    setDeletingReviewId(targetId)
    try {
      await ratingService.deleteRating(productId, targetId)
      toast.success(language === 'ar' ? 'تم حذف التقييم' : 'Review deleted')
      if (targetId === userRatingId) { setRatingInput(0); setCommentInput(''); setUserRatingId(null) }
      await fetchRatings()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (language === 'ar' ? 'فشل حذف التقييم' : 'Failed to delete review')
      toast.error(msg)
    } finally {
      setDeletingReviewId(null)
    }
  }, [userRatingId, productId, language, fetchRatings])

  if (isLoading) return <MirvoryPageLoader text={language === "ar" ? "جاري التحميل..." : "Loading..."} />

  if (error || !product) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
        <p className="text-red-500 mb-4">{language === "ar" ? "لم يتم العثور على المنتج أو حدث خطأ" : "Product not found or an error occurred"}</p>
        <Button onClick={handleReload}>{language === "ar" ? "إعادة المحاولة" : "Try Again"}</Button>
      </div>
    )
  }

  const hasDiscount = product.discountPercentage > 0
  const finalPrice = hasDiscount ? product.discountedPrice : product.price
  const isOutOfStock = getTotalStock(product) === 0 || product.status === 'sold'
  const selectedColorObj = product.colors?.find(c => c.value === selectedColor)

  // v5: the gallery IS the colors — one photo per color
  const colorThumbnails = (product.colors ?? []).filter(c => c.image && c.available !== false)

  const scrollToVideoSection = () => {
    const videoTabEl = document.getElementById("product-video-section")
    if (videoTabEl) {
      videoTabEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  return (
    <>
      <ProductMobile
        product={product as any}
        mainImage={mainImage}
        onMainImage={setMainImage}
        selectedColor={selectedColor}
        selectedSize={selectedSize}
        activeSizes={activeSizes}
        quantity={quantity}
        maxQty={maxQty}
        isFavorite={isFavorite}
        isOutOfStock={isOutOfStock}
        reviews={reviews}
        onColor={handleColorSelect}
        onSize={handleSizeSelect}
        onQuantity={handleQuantityChange}
        onAddToCart={addToCartHandler}
        onBuyNow={handleBuyNow}
        onToggleFavorite={toggleWishlist}
        onWriteReview={() => document.getElementById("m3-review-form")?.scrollIntoView({ behavior: "smooth", block: "center" })}
      />
      <form id="m3-review-form" dir="rtl" onSubmit={handleSubmitReview} className="md:hidden mx-m3-margin mb-24 bg-m3-surface-container-lowest rounded-2xl p-m3-space-md shadow-sm flex flex-col gap-m3-space-sm">
        <h3 className="font-m3-headline-md text-m3-headline-md text-m3-on-surface">{userRatingId ? "تعديل تقييمك" : "أضف تقييمك"}</h3>
        {!isLoggedIn ? (
          <p className="font-m3-body-sm text-m3-body-sm text-m3-on-surface-variant">سجّل الدخول لإضافة تقييمك.</p>
        ) : (
          <>
            <div className="flex gap-1 text-amber-500">
              {[1, 2, 3, 4, 5].map((i) => (
                <button type="button" key={i} aria-label={`${i} نجوم`} onClick={() => setRatingInput(i)}>
                  <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: `'FILL' ${i <= ratingInput ? 1 : 0}` }}>star</span>
                </button>
              ))}
            </div>
            <textarea value={commentInput} onChange={(e) => setCommentInput(e.target.value)} rows={3} placeholder="اكتب رأيك (اختياري)" className="w-full rounded-xl bg-m3-surface-container-low p-3 font-m3-body-md text-m3-body-md text-m3-on-surface outline-none" />
            <div className="flex gap-2">
              <button type="submit" disabled={isSubmittingReview} className="flex-1 h-11 rounded-xl bg-m3-primary text-m3-on-primary font-m3-label-lg text-m3-label-lg font-bold disabled:opacity-60">{isSubmittingReview ? "جارٍ الحفظ..." : "حفظ التقييم"}</button>
              {userRatingId && (
                <button type="button" onClick={() => handleDeleteReview()} className="h-11 px-4 rounded-xl bg-m3-error-container text-m3-on-error-container font-m3-label-md text-m3-label-md font-bold">حذف</button>
              )}
            </div>
          </>
        )}
      </form>
      <div className="hidden md:block">
    <div className="container mx-auto px-4 py-8" dir={language === "ar" ? "rtl" : "ltr"}>
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="/">{language === "ar" ? "الرئيسية" : "Home"}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink href="/products">{language === "ar" ? "المنتجات" : "Products"}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink>{language === "ar" ? product.category?.name : product.category?.nameEn}</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbLink>{product.title}</BreadcrumbLink></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* ── Left Side: Images & Small Video Button ─────────────────────── */}
        <div className="space-y-4">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-gray-100 shadow">
            {(mainImage || selectedColorObj?.image) && (
              <Image src={selectedColorObj?.image || mainImage} alt={`${product.title}${selectedColorObj ? ' - ' + selectedColorObj.name : ''}`} fill className="object-cover" priority />
            )}
            {hasDiscount && (
              <div className="absolute top-3 start-3">
                <Badge variant="destructive" className="text-sm font-bold px-2 py-1">
                  -{Math.round(product.discountPercentage)}%
                </Badge>
              </div>
            )}
          </div>

          {/* 🌟 زر فيديو المنتج مصغر وأنيق في الجانب الأيسر تحت الصور */}
          {product.videoUrl && (
            <button
              onClick={scrollToVideoSection}
              className="w-full flex items-center justify-between p-2.5 px-4 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl text-red-700 transition shadow-sm group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition">
                  <Play className="w-4 h-4 fill-white" />
                </div>
                <div className="text-start">
                  <span className="block text-xs font-bold leading-tight">
                    {language === "ar" ? "فيديو معاينة المنتج" : "Watch Product Video"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {language === "ar" ? "انقر للمشاهدة السريعة" : "Click to view"}
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-red-600 underline">
                {language === "ar" ? "عرض" : "Play"}
              </span>
            </button>
          )}

          {colorThumbnails.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {colorThumbnails.map((colorItem) => (
                <button
                  key={colorItem.value}
                  onClick={() => handleColorSelect(colorItem.value)}
                  title={colorItem.name}
                  className={`relative h-16 w-16 rounded-xl overflow-hidden border-2 transition-all duration-200 flex-shrink-0 ${selectedColor === colorItem.value
                    ? 'border-primary shadow-lg scale-105'
                    : 'border-transparent hover:border-gray-300'
                    }`}
                >
                  <Image src={colorItem.image!} alt={colorItem.name} fill className="object-cover" />
                  {selectedColor === colorItem.value && (
                    <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                    </div>
                  )}
                </button>
              ))}

            </div>
          )}
        </div>

        {/* ── Right Side: Product info ─────────────────────────────────────── */}
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold leading-snug">{product.title}</h1>
            {(product.ratings?.count || 0) > 0 && (
              <div className="flex items-center gap-2 mt-1">
                <RatingStars rating={product.ratings?.average || 0} />
                <span className="text-sm text-muted-foreground">
                  ({product.ratings?.count} {language === "ar" ? "تقييم" : "reviews"})
                </span>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">
                {finalPrice.toLocaleString()} {language === "ar" ? "ج.م" : "EGP"}
              </span>
              {hasDiscount && (
                <span className="text-base text-muted-foreground line-through">
                  {product.price.toLocaleString()} {language === "ar" ? "ج.م" : "EGP"}
                </span>
              )}
            </div>
            <TierBlock product={product} className="my-2" />
            {!isOutOfStock ? (
              <span className="text-sm text-green-600 font-medium">● {language === "ar" ? "متوفر" : "In Stock"}</span>
            ) : (
              <span className="text-sm text-red-500 font-medium">● {language === "ar" ? "نفد من المخزون" : "Out of Stock"}</span>
            )}
          </div>

          <p className="text-muted-foreground text-sm leading-relaxed">{product.description}</p>

          <MirrorNote product={product} className="mt-3" />

          {product.colors?.length > 0 && (
            <div className="space-y-2">
              <Label className="font-semibold">
                {language === "ar" ? "اللون" : "Color"}
                {selectedColorObj && (
                  <span className="font-normal text-muted-foreground ms-2">— {selectedColorObj.name}</span>
                )}
              </Label>
              <div className="flex gap-2 flex-wrap">
                {product.colors.filter(c => c.available !== false).map(color => (
                  <button
                    key={color.value}
                    onClick={() => color.available && handleColorSelect(color.value)}
                    title={getColorStock(color) === 0 ? `${color.name} — ${language === 'ar' ? 'نفد' : 'sold out'}` : color.name}
                    aria-label={color.name}
                    disabled={!color.available}
                    className={`relative h-9 w-9 rounded-full border-2 transition-all duration-200 ${selectedColor === color.value
                      ? 'border-primary scale-110 shadow-md'
                      : color.available
                        ? 'border-gray-300 hover:border-gray-500'
                        : 'border-gray-200 opacity-40 cursor-not-allowed'
                      } ${getColorStock(color) === 0 ? 'opacity-50' : ''}`}
                    style={{ backgroundColor: color.value }}
                  >
                    {selectedColor === color.value && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <CheckCircle2 className="h-4 w-4" style={{ color: color.value === '#FFFFFF' || color.value === '#ffffff' ? '#000' : '#fff' }} />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Show size prompt when no color is selected yet */}
          {product.colors?.length > 0 && !selectedColor && (
            <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
              {language === "ar" ? "اختر اللون أولاً لرؤية المقاسات المتاحة" : "Select a color to see available sizes"}
            </p>
          )}

          {/* Show sizes only when a color is selected AND it has sizes */}
          {activeSizes.length > 0 && (
            <div className="space-y-2">
              <Label className="font-semibold">
                {language === "ar" ? "المقاس" : "Size"}
                {selectedSize && (
                  <span className="font-normal text-muted-foreground ms-2">— {selectedSize}</span>
                )}
              </Label>
              <Link href="/size-guide" className="text-xs font-semibold text-primary underline-offset-2 hover:underline">
                {language === "ar" ? "دليل المقاسات" : "Size guide"}
              </Link>
              <div className="flex gap-2 flex-wrap">
                {activeSizes.map(({ size, quantity: qty }) => {
                  const isUnavailable = qty === 0
                  const isLow = qty > 0 && qty <= 3
                  const isSelected = selectedSize === size

                  return (
                    <button
                      key={size}
                      onClick={() => !isUnavailable && handleSizeSelect(size)}
                      disabled={isUnavailable}
                      className={`relative px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all duration-200 ${isSelected
                        ? 'border-primary bg-primary text-primary-foreground shadow-md'
                        : isUnavailable
                          ? 'border-gray-200 text-gray-400 line-through cursor-not-allowed bg-gray-50'
                          : 'border-gray-300 hover:border-primary hover:text-primary'
                        }`}
                    >
                      {size}
                      {isLow && !isUnavailable && (
                        <span className="absolute -top-1.5 -end-1.5 h-3 w-3 rounded-full bg-[#ab0b1c] border border-white" title={`${qty} left`} />
                      )}
                    </button>
                  )
                })}
              </div>
              {!selectedSize && (
                <p className="text-xs text-muted-foreground">
                  {language === "ar" ? "اختر المقاس المناسب" : "Please select a size"}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            <Label className="font-semibold">{language === "ar" ? "الكمية" : "Quantity"}</Label>
            <div className="flex items-center border rounded-lg overflow-hidden">
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-none" onClick={() => handleQuantityChange(quantity - 1)} disabled={quantity <= 1}>
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                className="w-14 text-center border-0 h-9 rounded-none focus-visible:ring-0"
                value={quantity}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleQuantityChange(Number(e.target.value))}
                type="number"
                min="1"
                max={maxQty}
              />
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-none" onClick={() => handleQuantityChange(quantity + 1)} disabled={maxQty > 0 ? quantity >= maxQty : true}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <PrepaidNote />

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              className="flex-1 bg-[#004ac6] hover:bg-[#003ea8] text-white min-w-[140px]"
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              size="lg"
            >
              <Zap className="me-2 h-4 w-4" />
              {language === "ar" ? "اشترِ الآن" : "Buy Now"}
            </Button>

            <Button
              variant="outline"
              className="flex-1 min-w-[140px] border-[#1a4fba] font-bold text-[#1a4fba] hover:bg-[#eff4ff]"
              onClick={addToCartHandler}
              disabled={isOutOfStock}
              size="lg"
            >
              <ShoppingCart className="me-2 h-4 w-4" />
              {language === "ar" ? "أضف إلى السلة" : "Add to Cart"}
            </Button>

            <Button variant="outline" size="icon" className="h-11 w-11" onClick={toggleWishlist} disabled={isOutOfStock}>
              <Heart className={`h-5 w-5 ${isFavorite ? 'text-red-500 fill-red-500' : ''}`} />
            </Button>
            <Button variant="outline" size="icon" className="h-11 w-11">
              <Share2 className="h-5 w-5" />
            </Button>
          </div>

          <TrustGuarantees isArabic={language === "ar"} className="pt-2" />

          <div className="grid grid-cols-3 gap-2 pt-2 border-t">
            <div className="flex flex-col items-center text-center gap-1 p-2">
              <Truck className="h-5 w-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{language === "ar" ? "شحن سريع" : "Fast Shipping"}</span>
            </div>
            <div className="flex flex-col items-center text-center gap-1 p-2">
              <RotateCcw className="h-5 w-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{language === "ar" ? "إرجاع سهل" : "Easy Returns"}</span>
            </div>
            <div className="flex flex-col items-center text-center gap-1 p-2">
              <ShieldCheck className="h-5 w-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{language === "ar" ? "ضمان الجودة" : "Quality Guarantee"}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12" id="product-video-section">
        <Tabs defaultValue={product.videoUrl ? "video" : "description"} className={language === "ar" ? "dir-rtl" : "dir-ltr"}>
          <TabsList className={`grid w-full ${product.videoUrl ? 'grid-cols-4' : 'grid-cols-3'}`}>
            <TabsTrigger value="description">{language === "ar" ? "الوصف" : "Description"}</TabsTrigger>
            <TabsTrigger value="specifications">{language === "ar" ? "المواصفات" : "Specifications"}</TabsTrigger>
            <TabsTrigger value="reviews">{language === "ar" ? "التقييمات" : "Reviews"}</TabsTrigger>
            {product.videoUrl && (
              <TabsTrigger value="video" className="flex items-center gap-1.5 text-red-600 font-bold data-[state=active]:bg-red-50">
                <Play className="w-4 h-4 fill-red-500 text-red-500" />
                {language === "ar" ? "فيديو المنتج" : "Product Video"}
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="description">
            <div className="p-4 prose prose-slate max-w-none">
              <p className="whitespace-pre-line leading-relaxed">{product.description}</p>
            </div>
          </TabsContent>

          {product.videoUrl && (
            <TabsContent value="video">
              <div className="p-4 md:p-6 bg-red-50/40 rounded-2xl border border-red-100">
                <div className="max-w-3xl mx-auto">
                  <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Play className="w-5 h-5 text-red-500 fill-red-500" />
                    {language === "ar" ? "عرض فيديو المنتج التفصيلي" : "Detailed Product Video"}
                  </h3>
                  <ProductVideoEmbed url={product.videoUrl} />
                </div>
              </div>
            </TabsContent>
          )}

          <TabsContent value="specifications">
            <div className="p-4">
              <div className="space-y-2">
                <div className="flex border-b py-2">
                  <span className="font-medium w-1/3">{language === "ar" ? "الفئة" : "Category"}</span>
                  <span className="text-muted-foreground">{language === "ar" ? product.category?.name : product.category?.nameEn}</span>
                </div>
                <div className="flex border-b py-2">
                  <span className="font-medium w-1/3">{language === "ar" ? "الحالة" : "Status"}</span>
                  <span className="text-muted-foreground">
                    {product.status === 'available' ? (language === "ar" ? "متاح" : "Available") : (language === "ar" ? "مباع" : "Sold")}
                  </span>
                </div>
                <div className="flex border-b py-2">
                  <span className="font-medium w-1/3">{language === "ar" ? "الكمية المباعة" : "Sold"}</span>
                  <span className="text-muted-foreground">{product.sold}</span>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="reviews">
            <div className="p-4 space-y-8">
              <div className="grid gap-4 md:grid-cols-[1fr_1.5fr]">
                <Card className="bg-muted/40">
                  <CardContent className="p-6 space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">{language === "ar" ? "متوسط التقييم" : "Average rating"}</p>
                      <div className="flex items-center gap-3">
                        <span className="text-4xl font-bold">{(product.ratings?.average || 0).toFixed(1)}</span>
                        <RatingStars rating={product.ratings?.average || 0} size={20} showEmptyStars className="text-yellow-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <form ref={reviewFormRef} className="space-y-4" onSubmit={handleSubmitReview}>
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium">
                          {userRatingId
                            ? (language === "ar" ? "تعديل تقييمك" : "Update your review")
                            : (language === "ar" ? "أضف تقييمك" : "Add your review")}
                        </h3>
                        {userRatingId && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => handleDeleteReview()}
                            disabled={!!deletingReviewId} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                            {deletingReviewId ? (language === "ar" ? "جاري الحذف..." : "Deleting...") : (language === "ar" ? "حذف التقييم" : "Delete review")}
                          </Button>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>{language === "ar" ? "تقييمك" : "Your rating"}</Label>
                        <RatingStars rating={ratingInput} interactive onChange={(v: number) => setRatingInput(v)} size={32} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="review-comment">{language === "ar" ? "تعليقك" : "Your comment"}</Label>
                        <Textarea
                          id="review-comment"
                          placeholder={language === "ar" ? "شارك تجربتك" : "Share your experience"}
                          value={commentInput}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCommentInput(e.target.value)}
                          rows={4}
                        />
                      </div>
                      <Button type="submit" disabled={isSubmittingReview || isLoadingReviews} className="w-full">
                        {isSubmittingReview
                          ? (language === "ar" ? "جاري الحفظ..." : "Saving...")
                          : userRatingId
                            ? (language === "ar" ? "تحديث التقييم" : "Update review")
                            : (language === "ar" ? "إرسال التقييم" : "Submit review")}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold mb-6">{language === "ar" ? "منتجات ذات صلة" : "Related Products"}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {relatedProducts.map(rp => (
              <Card key={rp._id} className="overflow-hidden">
                <CardContent className="p-0">
                  <Link href={`/products/${rp._id}`} className="block">
                    <div className="relative aspect-square rounded-t-lg overflow-hidden bg-gray-100">
                      <Image src={getProductImage(rp)} alt={rp.title} fill className="object-cover hover:scale-105 transition-transform duration-300" />
                    </div>
                    <div className="p-4">
                      <h3 className="font-medium text-sm mb-2 line-clamp-2">{rp.title}</h3>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{rp.discountedPrice.toLocaleString()} {language === "ar" ? "ج.م" : "EGP"}</span>
                      </div>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Delivery & returns accordion */}
      <Accordion type="single" collapsible className="mt-6 rounded-2xl border px-4">
        <AccordionItem value="delivery">
          <AccordionTrigger className="text-sm font-bold">
            {language === "ar" ? "التوصيل والمعاينة" : "Delivery & inspection"}
          </AccordionTrigger>
          <AccordionContent className="space-y-1.5 text-sm text-muted-foreground">
            {DELIVERY_ZONES.map((z) => (
              <p key={z.key} className="flex justify-between gap-3"><span>{language === "ar" ? z.label : z.labelEn}</span><span className="font-semibold text-foreground">{language === "ar" ? z.hours : z.hoursEn}</span></p>
            ))}
            <p className="text-xs">{language === "ar" ? DELIVERY_NOTE : DELIVERY_NOTE_EN}</p>
            <p>{language === "ar" ? `معاينة المنتج لمدة ${STORE_POLICIES.inspectionMinutes} دقيقة مع المندوب قبل الاستلام.` : `Inspect the item for ${STORE_POLICIES.inspectionMinutes} minutes with the courier before accepting.`}</p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns" className="border-b-0">
          <AccordionTrigger className="text-sm font-bold">
            {language === "ar" ? "الإرجاع والاستبدال" : "Returns & exchanges"}
          </AccordionTrigger>
          <AccordionContent className="space-y-1.5 text-sm text-muted-foreground">
            <p>{language === "ar" ? `يمكنك طلب الإرجاع أو الاستبدال خلال ${STORE_POLICIES.returnDays} يومًا من الاستلام.` : `Request a return or exchange within ${STORE_POLICIES.returnDays} days of delivery.`}</p>
            <Link href="/size-guide" className="font-semibold text-primary">{language === "ar" ? "راجع دليل المقاسات قبل الطلب" : "Check the size guide before ordering"}</Link>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Sticky mobile buy bar */}
      {!isOutOfStock && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t bg-background/95 p-3 backdrop-blur md:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="shrink-0">
              <p className="text-[11px] text-muted-foreground">{language === "ar" ? "السعر" : "Price"}</p>
              <p className="text-base font-extrabold">{finalPrice.toLocaleString()} {language === "ar" ? "ج.م" : "EGP"}</p>
            </div>
            <Button className="h-11 flex-1 font-bold" onClick={addToCartHandler}>
              <ShoppingCart className="me-2 h-4 w-4" />
              {language === "ar" ? "أضف إلى السلة" : "Add to Cart"}
            </Button>
          </div>
        </div>
      )}
    </div>
      </div>
    </>
  )
}

export default ProductDetail
