"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ShoppingCart, Heart, Star, Package } from "lucide-react"
import { toast } from 'sonner';
import { cartService, wishlistService } from "@/lib/api"
import { normalizeImageUrl } from "@/src/lib/normalizeImageUrl"
import { useAuth } from "@/contexts/AuthProvider"
import { addToGuestCart } from "@/lib/guestCart"
import {
  getActiveColors,
  getColorStock,
  getDefaultColor,
  getProductImage,
  getSizeStock,
  getTotalStock,
  type VariantColor,
} from "@/lib/productVariants"

type ProductColorOption = VariantColor

type ProductRatings =
  | number
  | {
    average?: number
    count?: number
    rounded?: number | null
    distribution?: Record<number, number>
  }

type ProductCardProduct = {
  _id: string
  title: string
  /** Main image added by the API (image of the first active color). */
  image?: string | null
  price: number
  discountPercentage?: number
  discountedPrice?: number
  quantity: number
  totalStock?: number
  colors?: ProductColorOption[]
  category?: {
    name?: string
    nameEn?: string
  }
  ratings?: ProductRatings
  sold?: number
  isFeatured?: boolean
  isTrusted?: boolean
  isFavorite?: boolean
}

interface ProductCardProps {
  product: ProductCardProduct
  language: string
  onAddToCart?: (productId: string) => void
  onToggleWishlist?: (productId: string) => Promise<void> | void
  isFavorite?: boolean
}

const ProductCardComponent = function ProductCard({ product, language, onAddToCart, onToggleWishlist, isFavorite: isFavoriteProp }: ProductCardProps) {
  const { user, cookiesReady } = useAuth()
  const isLoggedIn = Boolean(user)
  const [isFavorite, setIsFavorite] = useState(product.isFavorite || false)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [selectedColor, setSelectedColor] = useState<string | null>(null)

  const computedDiscountedPrice = useMemo(() => {
    if (product.discountedPrice && product.discountedPrice > 0) {
      return product.discountedPrice
    }
    if (product.discountPercentage && product.discountPercentage > 0) {
      const discountAmount = product.price * (product.discountPercentage / 100)
      return Number((product.price - discountAmount).toFixed(2))
    }
    return product.price
  }, [product.discountedPrice, product.discountPercentage, product.price])

  const hasDiscount = computedDiscountedPrice < product.price

  // v5: image, sizes and stock all come from the COLOR currently shown on the card.
  const activeColors = getActiveColors(product)
  const defaultColor = getDefaultColor(product)
  const currentColor: ProductColorOption | null =
    activeColors.find((c) => c.value === selectedColor) ?? defaultColor
  const colorSizes = currentColor?.sizes ?? []
  const hasSizes = colorSizes.length > 0
  const hasColors = activeColors.length > 0

  const totalStock = getTotalStock(product)
  const isOutOfStock = totalStock === 0
  const isLowStock = totalStock > 0 && totalStock <= 5

  // The image always belongs to the shown color — never to another one.
  const displayedImage = currentColor?.image || getProductImage(product)

  useEffect(() => {
    if (typeof isFavoriteProp === "boolean") {
      setIsFavorite(isFavoriteProp)
    } else {
      setIsFavorite(product.isFavorite || false)
    }
  }, [isFavoriteProp, product.isFavorite])


  // Toggle Favorite Handler - للزر العلوي (إضافة/إزالة)
  const toggleWishlistHandler = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (onToggleWishlist) {
      setIsTogglingFavorite(true)
      try {
        await onToggleWishlist(product._id)
      } finally {
        setIsTogglingFavorite(false)
      }
      return
    }

    setIsTogglingFavorite(true)
    try {
      await wishlistService.toggleWishlist(product._id)

      const newFavoriteStatus = !isFavorite
      setIsFavorite(newFavoriteStatus)

      toast.success(
        newFavoriteStatus
          ? (language === "ar" ? "تمت الإضافة إلى المفضلة" : "Added to favorites")
          : (language === "ar" ? "تم الحذف من المفضلة" : "Removed from favorites")
      )
    } catch (error) {
      console.error('Toggle favorite error:', error)
      toast.error(language === "ar" ? "فشل تحديث المفضلة" : "Failed to update favorites")
    } finally {
      setIsTogglingFavorite(false)
    }
  }, [onToggleWishlist, product._id, isFavorite, language])

  const addToCartHandler = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (isOutOfStock) {
      toast.error(language === "ar" ? "المنتج غير متوفر" : "Product is out of stock")
      return
    }

    // The size must be picked explicitly (it belongs to the color shown on the card)
    if (!currentColor || !selectedSize) {
      toast.error(language === "ar" ? "يرجى اختيار المقاس أولاً" : "Please select a size first")
      return
    }
    const sizeStock = getSizeStock(currentColor, selectedSize)
    if (sizeStock <= 0) {
      toast.error(language === "ar" ? "هذا المقاس نفد من المخزون" : "This size is out of stock")
      return
    }

    setIsAddingToCart(true)
    try {
      if (isLoggedIn) {
        // If cookies aren't ready yet (Google OAuth race condition), wait briefly
        if (!cookiesReady) {
          await new Promise(resolve => setTimeout(resolve, 1500));
        }
        await cartService.addToCart({
          productId: product._id,
          quantity: 1,
          sizes: [selectedSize],
          colors: [currentColor.value]
        })
      } else {
        addToGuestCart({
          productId: product._id,
          quantity: 1,
          size: selectedSize,
          color: currentColor.value,
          colorName: currentColor.name,
          colorImage: currentColor.image,
          title: product.title,
          image: currentColor.image,
          price: computedDiscountedPrice,
          maxQuantity: sizeStock,
        })
      }
      toast.success(language === "ar" ? "تمت الإضافة إلى السلة" : "Added to cart")
      window.dispatchEvent(new Event("cart-updated"))
    } catch (error) {
      console.error('Add to cart error:', error)
      toast.error(language === "ar" ? "فشل إضافة المنتج إلى السلة" : "Failed to add product to cart")
    } finally {
      setIsAddingToCart(false)
    }
  }, [product._id, product.title, isOutOfStock, currentColor, selectedSize, computedDiscountedPrice, isLoggedIn, cookiesReady, language])




  return (
    <Link href={`/products/${product._id}`} className="block" dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="group relative overflow-hidden rounded-2xl border border-[#e9eef6] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
        {/* Product Image */}
        <div className="aspect-square relative">
          <Image
            src={normalizeImageUrl(displayedImage)}
            alt={product.title}
            fill
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.src = "/placeholder.svg";
            }}
            className="object-cover transition-all duration-300 group-hover:scale-105"
          />

          {/* Badges and Wishlist Button */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {hasDiscount && (
              <span className="bg-red-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                {language === "ar" ? "خصم" : "-"}{" "}
                {product.discountPercentage || Math.round(((product.price - computedDiscountedPrice) / product.price) * 100)}%
              </span>
            )}
            {product.isFeatured && (
              <span className="bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded">
                {language === "ar" ? "مميز" : "Featured"}
              </span>
            )}
            {product.isTrusted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                {language === "ar" ? "بائع موثوق ✓" : "Trusted seller ✓"}
              </span>
            )}
            <span className="inline-flex items-center rounded-full bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white">
              {language === "ar" ? "ضمان 14 يوم" : "14-day guarantee"}
            </span>
            {isLowStock && (
              <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white">
                {language === "ar" ? `باقي ${totalStock} فقط` : `Only ${totalStock} left`}
              </span>
            )}
            {isOutOfStock && (
              <span className="bg-gray-800 text-white text-xs font-bold px-2 py-1 rounded">
                {language === "ar" ? "نفذت الكمية" : "Out of Stock"}
              </span>
            )}
          </div>

          {/* Wishlist Button - Top Right */}
          <button
            className={`absolute top-2 right-2 p-1.5 rounded-full transition-all ${isFavorite
              ? 'bg-red-500 text-white opacity-100 scale-110'
              : 'bg-white/90 opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:bg-white hover:scale-110'
              }`}
            onClick={toggleWishlistHandler}
            disabled={isTogglingFavorite}
            title={isFavorite ?
              (language === "ar" ? "إزالة من المفضلة" : "Remove from favorites") :
              (language === "ar" ? "إضافة إلى المفضلة" : "Add to favorites")
            }
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-white' : 'text-gray-700'}`} />
          </button>
        </div>

        {/* Product Info */}
        <div className="p-3">
          {/* Category */}
          <p className="text-xs text-gray-500 mb-1">
            {language === "ar" ? product.category?.name : product.category?.nameEn}
          </p>

          {/* Title */}
          <h3 className="text-sm font-medium text-gray-900 line-clamp-1 mb-1">
            {product.title}
          </h3>

          {/* Rating & Sold */}
          <div className="flex items-center gap-3 mb-2">
            <div className="flex items-center">
              <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
              <span className="ml-1 text-xs text-gray-600">
                {(typeof product?.ratings === "number"
                  ? product.ratings
                  : product?.ratings?.average ?? product?.ratings?.rounded ?? 0
                ).toFixed(2)}
              </span>
              {typeof product?.ratings === "object" && !!product?.ratings?.count && (
                <span className="ml-0.5 text-xs text-gray-400">
                  ({product.ratings.count})
                </span>
              )}
            </div>
            {(product.sold ?? 0) > 0 && (
              <div className="flex items-center text-xs text-gray-500">
                <Package className="h-3.5 w-3.5 mr-1" />
                {product.sold ?? 0} {language === "ar" ? "مباع" : "sold"}
              </div>
            )}
          </div>

          {/* Color Selection — each swatch shows the color's own photo */}
          {hasColors && (
            <div className="mb-2">
              <p className="text-xs text-gray-600 mb-1">
                {language === "ar" ? "اللون:" : "Color:"}{" "}
                <span className="font-medium text-gray-800">{currentColor?.name}</span>
              </p>
              <div className="flex gap-2 flex-wrap">
                {activeColors.slice(0, 6).map((color: ProductColorOption) => {
                  const soldOut = getColorStock(color) === 0
                  const isCurrent = currentColor?.value === color.value
                  return (
                    <button
                      key={color.value}
                      type="button"
                      aria-label={color.name}
                      aria-pressed={isCurrent}
                      className={`relative h-8 w-8 overflow-hidden rounded-full border-2 transition-transform ${isCurrent
                        ? 'border-blue-500 scale-110'
                        : 'border-gray-300 hover:scale-105'
                        } ${soldOut ? 'opacity-40' : ''}`}
                      style={{ backgroundColor: color.value }}
                      title={soldOut ? `${color.name} — ${language === "ar" ? "نفد" : "sold out"}` : color.name}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setSelectedColor(color.value)
                        setSelectedSize(null) // sizes belong to the color: start fresh for the new one
                      }}
                    >
                      {color.image && (
                        <img src={normalizeImageUrl(color.image, 'thumbnail')} alt="" className="h-full w-full object-cover" />
                      )}
                    </button>
                  )
                })}
                {activeColors.length > 6 && (
                  <span className="text-xs px-1.5 py-0.5 text-gray-500">
                    +{activeColors.length - 6}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Size Selection — only the sizes of the color shown above */}
          {hasSizes && (
            <div className="mb-2">
              <p className="text-xs text-gray-600 mb-1">
                {language === "ar" ? "المقاس:" : "Size:"}
              </p>
              <div className="flex gap-1 flex-wrap">
                {colorSizes.slice(0, 6).map((entry) => {
                  const soldOut = entry.quantity <= 0
                  return (
                    <button
                      key={entry.size}
                      type="button"
                      disabled={soldOut}
                      aria-pressed={selectedSize === entry.size}
                      className={`text-xs px-2 py-1 rounded border transition-colors ${soldOut
                        ? 'bg-gray-50 text-gray-300 border-gray-200 line-through cursor-not-allowed'
                        : selectedSize === entry.size
                          ? 'bg-blue-500 text-white border-blue-500'
                          : 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200'
                        }`}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        if (!soldOut) setSelectedSize(entry.size)
                      }}
                    >
                      {entry.size}
                    </button>
                  )
                })}
                {colorSizes.length > 6 && (
                  <span className="text-xs px-1.5 py-0.5 text-gray-500">
                    +{colorSizes.length - 6}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Price */}
          <div className="flex items-center gap-2 mb-2">
            {hasDiscount ? (
              <>
                <span className="text-base font-bold text-[#1a4fba]">
                  {computedDiscountedPrice.toFixed(2)} {language === "ar" ? "ج.م" : "EGP"}
                </span>
                <span className="text-xs text-gray-400 line-through">
                  {product.price.toFixed(2)}
                </span>
                <span className="text-[11px] font-semibold text-emerald-600">
                  {language === "ar" ? `وفر ${Math.round(product.price - computedDiscountedPrice)} ج.م` : `Save EGP ${Math.round(product.price - computedDiscountedPrice)}`}
                </span>
              </>
            ) : (
              <span className="text-base font-bold text-[#1a4fba]">
                {product.price.toFixed(2)} {language === "ar" ? "ج.م" : "EGP"}
              </span>
            )}
          </div>

          {/* Payment method and the per-colour size caveat, right where the price is read. */}
          <div className="mb-1 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              <span className="material-symbols-outlined text-[12px]">payments</span>
              {language === "ar" ? "دفع عند الاستلام" : "Cash on delivery"}
            </span>
            {(activeColors?.length ?? 0) > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                <span className="material-symbols-outlined text-[12px]">straighten</span>
                {language === "ar" ? "مقاسات حسب اللون" : "Sizes per colour"}
              </span>
            )}
          </div>

          {/* Buttons Container */}
          <div className="flex gap-2 mt-2">
            {/* Add to Cart Button */}
            <Button
              className="flex-1"
              size="sm"
              disabled={isOutOfStock || isAddingToCart}
              onClick={addToCartHandler}
            >
              {isAddingToCart ? (
                <>
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-1" />
                  {language === "ar" ? "جاري الإضافة..." : "Adding..."}
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4 mr-1" />
                  {isOutOfStock
                    ? (language === "ar" ? "نفذت الكمية" : "Out of Stock")
                    : (language === "ar" ? "أضف للسلة" : "Add to Cart")
                  }
                </>
              )}
            </Button>

            {/* Wishlist Button - Bottom */}
            <Button
              variant="outline"
              size="sm"
              className="px-3"
              onClick={toggleWishlistHandler}
              disabled={isTogglingFavorite}
              title={isFavorite ?
                (language === "ar" ? "إزالة من المفضلة" : "Remove from favorites") :
                (language === "ar" ? "إضافة إلى المفضلة" : "Add to favorites")
              }
            >
              {isTogglingFavorite ? (
                <div className="h-4 w-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
              )}
            </Button>
          </div>
        </div>
      </div>
    </Link>
  )
}

export const ProductCard = React.memo(ProductCardComponent)