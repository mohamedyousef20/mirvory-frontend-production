'use client'

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Plus, X, Palette, Calculator, ArrowLeft, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { TierFields } from '@/components/admin/TierFields';
import { toast } from 'sonner';
import ImageUploader from '@/components/ImageUploader';
import { categoryService, productService } from '@/lib/api';
import { Textarea } from '@/components/ui/textarea';
import { ChromePicker } from 'react-color';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useAuth } from '@/contexts/AuthProvider';
import Joi from 'joi';

interface ColorSize {
  size: string;
  quantity: number;
}

interface Color {
  _id?: string;
  name: string;
  value: string;
  image: string;
  available: boolean;
  sizes: ColorSize[];
}

// ── EditColorSizeManager sub-component ───────────────────────────────────────
interface EditColorSizeManagerProps {
  color: Color;
  language: string;
  onToggleAvailability: () => void;
  onRemove: () => void;
  onAddSize: (size: string, quantity: number) => void;
  onRemoveSize: (size: string) => void;
  onUpdateQty: (size: string, quantity: number) => void;
  onEdit: (updates: Partial<Color>) => void;
  onRenameSize: (size: string, nextSize: string) => void;
  onMove: (direction: number) => void;
}

function EditColorSizeManager({ color, language, onToggleAvailability, onRemove, onAddSize, onRemoveSize, onUpdateQty, onEdit, onRenameSize, onMove }: EditColorSizeManagerProps) {
  const [newSize, setNewSize] = useState('');
  const [newQty, setNewQty] = useState(1);

  const SHOE_SIZES = ['37', '38', '39', '40', '41', '42', '43', '44', '45', '46'];
  const CLOTH_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

  const handleAdd = () => {
    const s = newSize.trim();
    if (!s) return;
    onAddSize(s, Math.max(0, newQty));
    setNewSize(''); setNewQty(1);
  };

  const totalStock = color.sizes.reduce((sum, s) => sum + s.quantity, 0);

  return (
    <div className={`border-2 rounded-xl p-4 space-y-3 transition-colors ${color.available ? 'border-green-200 bg-green-50/20' : 'border-gray-200 bg-gray-50/50'}`}>
      <div className="flex items-center gap-3 flex-wrap">
        <div className="w-9 h-9 rounded-full border-2 border-white shadow-md flex-shrink-0" style={{ backgroundColor: color.value }} />
        {color.image && <img src={color.image} alt={color.name} className="w-11 h-11 object-cover rounded-lg border-2 border-white shadow flex-shrink-0" />}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">{color.name}</p>
          <p className="text-xs text-muted-foreground font-mono">{color.value}</p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0 ms-auto">
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
            {language === 'ar' ? `إجمالي: ${totalStock}` : `Total: ${totalStock}`}
          </span>
          <button type="button" onClick={onToggleAvailability}
            className={`text-xs px-2 py-1 rounded-full border font-medium transition-colors ${color.available ? 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200' : 'bg-gray-100 text-gray-500 border-gray-300 hover:bg-gray-200'}`}>
            {color.available ? (language === 'ar' ? '✓ متاح' : '✓ Active') : (language === 'ar' ? 'غير متاح' : 'Inactive')}
          </button>
          <button type="button" onClick={onRemove}
            className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{language === 'ar' ? 'اسم اللون' : 'Color name'}<Input value={color.name} onChange={e => onEdit({ name: e.target.value })} placeholder={language === 'ar' ? 'مثال: الأحمر' : 'e.g. Red'} /></label>
        <label className="text-sm">{language === 'ar' ? 'كود اللون HEX' : 'Color HEX'}<Input dir="ltr" value={color.value} onChange={e => onEdit({ value: e.target.value })} placeholder="#a31824" /></label>
        <div className="sm:col-span-2"><p className="text-sm mb-2">{language === 'ar' ? 'استبدال صورة هذا اللون (المقاسات تفضل محفوظة)' : 'Replace color image (sizes are kept)'}</p><ImageUploader onUpload={url => onEdit({ image: url })} /></div>
        <div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => onMove(-1)}>{language === 'ar' ? 'تقديم ↑' : 'Move up'}</Button><Button type="button" variant="outline" size="sm" onClick={() => onMove(1)}>{language === 'ar' ? 'تأخير ↓' : 'Move down'}</Button></div>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
          {language === 'ar' ? 'المقاسات والكميات' : 'Sizes & Quantities'}
        </p>

        {color.sizes.length === 0 && (
          <p className="text-xs text-muted-foreground italic py-2 text-center">
            {language === 'ar' ? 'لم تُضف مقاسات — اختر من الأزرار أو أدخل يدوياً' : 'No sizes — pick presets or enter manually'}
          </p>
        )}

        {color.sizes.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
            {color.sizes.map(({ size, quantity }) => (
              <div key={size} className="flex items-center gap-1.5 bg-white rounded-lg border border-slate-200 shadow-sm p-2">
                <input aria-label={language === 'ar' ? 'اسم المقاس' : 'Size name'} placeholder="43" defaultValue={size} onBlur={e => { onRenameSize(size, e.target.value); e.target.value = size; }} className="w-14 min-w-0 text-center text-sm border rounded px-1" />
                <input type="number" min="0" value={quantity} placeholder={language === 'ar' ? 'الكمية' : 'Qty'}
                  onChange={e => onUpdateQty(size, Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-14 text-center text-sm border border-slate-200 rounded-md px-1 py-0.5 focus:ring-1 focus:ring-primary focus:outline-none" />
                <button type="button" onClick={() => onRemoveSize(size)}
                  className="text-red-300 hover:text-red-500 transition-colors">
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pt-1 space-y-2">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{language === 'ar' ? 'مقاسات الأحذية:' : 'Shoe sizes:'}</p>
            <div className="flex gap-1 flex-wrap">
              {SHOE_SIZES.map(ps => {
                const added = color.sizes.some(s => s.size === ps);
                return (
                  <button key={ps} type="button" onClick={() => !added && setNewSize(ps)}
                    className={`px-2 py-1 text-xs rounded-lg border font-medium transition-colors ${
                      added ? 'bg-green-50 text-green-600 border-green-200 cursor-default' :
                      newSize === ps ? 'bg-primary text-primary-foreground border-primary' :
                      'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}>{added ? `✓ ${ps}` : ps}</button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">{language === 'ar' ? 'مقاسات الملابس:' : 'Clothing sizes:'}</p>
            <div className="flex gap-1 flex-wrap">
              {CLOTH_SIZES.map(ps => {
                const added = color.sizes.some(s => s.size === ps);
                return (
                  <button key={ps} type="button" onClick={() => !added && setNewSize(ps)}
                    className={`px-2 py-1 text-xs rounded-lg border font-medium transition-colors ${
                      added ? 'bg-green-50 text-green-600 border-green-200 cursor-default' :
                      newSize === ps ? 'bg-primary text-primary-foreground border-primary' :
                      'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}>{added ? `✓ ${ps}` : ps}</button>
                );
              })}
            </div>
          </div>
          <div className="flex gap-2 items-center flex-wrap">
            <Input value={newSize} onChange={e => setNewSize(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
              placeholder={language === 'ar' ? 'مقاس مخصص' : 'Custom size'} className="w-28 h-9 text-sm" />
            <Input type="number" min="0" value={newQty} onChange={e => setNewQty(Math.max(0, parseInt(e.target.value) || 0))}
              placeholder={language === 'ar' ? 'الكمية' : 'Qty'} className="w-20 h-9 text-sm" />
            <Button type="button" onClick={handleAdd} size="sm" className="h-9 bg-primary hover:bg-primary/90">
              <Plus className="h-3.5 w-3.5 me-1" />{language === 'ar' ? 'إضافة مقاس' : 'Add size'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function EditProductPage() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const isAdminUser = ['admin', 'super_admin'].includes((user as any)?.role);
  const router = useRouter();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [product, setProduct] = useState<any>(null);

  const [colorInput, setColorInput] = useState({
    name: '',
    value: '#000000',
    available: true
  });

  const [colorImage, setColorImage] = useState('');
  const [showColorPicker, setShowColorPicker] = useState(false);

  const [newProduct, setNewProduct] = useState({
    title: '',
    description: '',
    price: '',
    discountPercentage: '0',
    discountedPrice: '',
    category: '',
    deletedColorImages: [] as string[],
    brand: '',
    tier: '',
    tierNote: '',
    colors: [] as Color[],
    isFeatured: false,
    isTrusted: false,
    status: 'available' as 'available' | 'pending' | 'deleted',
    tags: '',
    sellerPercentage: '0',
    isApproved: false,
    rejectionReason: '',
    needsStockReview: false,
    videoUrl: '',
  });


  /*
   * ============================================================
   * PRODUCT VALIDATION
   * ============================================================
   */

  const productValidationSchema = Joi.object({
    title: Joi.string()
      .trim()
      .min(3)
      .max(200)
      .required()
      .messages({
        'string.empty':
          language === 'ar'
            ? 'عنوان المنتج مطلوب'
            : 'Product title is required',
        'string.min':
          language === 'ar'
            ? 'اسم المنتج يجب ألا يقل عن 3 أحرف'
            : 'Title must be at least 3 characters',
        'any.required':
          language === 'ar'
            ? 'عنوان المنتج مطلوب'
            : 'Product title is required'
      }),

    description: Joi.string()
      .trim()
      .min(20)
      .max(5000)
      .required()
      .messages({
        'string.empty':
          language === 'ar'
            ? 'وصف المنتج مطلوب'
            : 'Product description is required',
        'string.min':
          language === 'ar'
            ? 'الوصف يجب ألا يقل عن 20 حرفًا'
            : 'Description must be at least 20 characters'
      }),

    price: Joi.number()
      .positive()
      .required()
      .messages({
        'number.base':
          language === 'ar'
            ? 'السعر يجب أن يكون رقمًا'
            : 'Price must be a number',
        'number.positive':
          language === 'ar'
            ? 'السعر يجب أن يكون أكبر من صفر'
            : 'Price must be greater than zero',
        'any.required':
          language === 'ar'
            ? 'السعر مطلوب'
            : 'Price is required'
      }),

    discountPercentage: Joi.number()
      .min(0)
      .max(100)
      .default(0)
      .messages({
        'number.min':
          language === 'ar'
            ? 'نسبة الخصم لا يمكن أن تقل عن 0%'
            : 'Discount cannot be less than 0%',
        'number.max':
          language === 'ar'
            ? 'نسبة الخصم لا يمكن أن تتجاوز 100%'
            : 'Discount cannot exceed 100%'
      }),

    category: Joi.string()
      .required()
      .messages({
        'any.required':
          language === 'ar'
            ? 'القسم / الفئة مطلوبة'
            : 'Category is required',
        'string.empty':
          language === 'ar'
            ? 'الرجاء اختيار الفئة'
            : 'Please select a category'
      }),

    brand: Joi.string()
      .trim()
      .max(100)
      .allow('')
      .default(''),

    tier: Joi.string().valid('', 'mirror', 'premium', 'import').allow('').default(''),
    tierNote: Joi.string().trim().max(200).allow('').default(''),

    deletedColorImages: Joi.array().items(Joi.string().trim()).default([]),

    // v5: flat sizes removed from validation

    colors: Joi.array()
      .items(
        Joi.object({
          _id: Joi.any().optional(),
          name: Joi.string()
            .trim()
            .required()
            .messages({
              'string.empty':
                language === 'ar'
                  ? 'اسم اللون مطلوب'
                  : 'Color name is required'
            }),
          value: Joi.string()
            .pattern(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
            .required()
            .messages({
              'string.pattern.base':
                language === 'ar'
                  ? 'قيمة اللون يجب أن تكون HEX صحيحة'
                  : 'Color value must be a valid HEX code'
            }),
          image: Joi.string()
            .trim()
            .required()
            .messages({
              'string.empty':
                language === 'ar'
                  ? 'صورة اللون مطلوبة'
                  : 'Color image is required'
            }),
          available: Joi.boolean()
            .default(true),
          // v5: every color owns its sizes and stock
          sizes: Joi.array()
            .items(Joi.object({
              _id: Joi.any().optional(),
              size: Joi.string().trim().required(),
              quantity: Joi.number().integer().min(0).required()
            }))
            .min(1)
            .required()
            .messages({
              'array.min':
                language === 'ar'
                  ? 'أضف مقاسًا واحدًا على الأقل لكل لون'
                  : 'Add at least one size to every color'
            })
        })
      )
      .required()
      .default([]),

    videoUrl: Joi.string().trim().allow('', null).optional(),

    isFeatured: Joi.boolean().default(false),
    isTrusted: Joi.boolean().default(false),

    status: Joi.string()
      .valid('available', 'pending', 'deleted')
      .default('available'),

    tags: Joi.string().allow('').max(5000),
    sellerPercentage: Joi.number().min(0).required(),
    isApproved: Joi.boolean(),
    rejectionReason: Joi.string().allow(''),
    needsStockReview: Joi.boolean(),
    discountedPrice: Joi.any()
  });

  /*
   * ============================================================
   * FETCH PRODUCT & CATEGORIES
   * ============================================================
   */

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productResponse, categoriesResponse] = await Promise.all([
          productService.getProductForAdminEdit(id as string),
          categoryService.getCategories()
        ]);

        setProduct(productResponse.data.product);
        setCategories(categoriesResponse.data);

        const prod = productResponse.data.product;

        const cleanedColors = (prod.colors || []).map((color: any) => ({
          _id: color._id,
          name: color.name,
          value: color.value,
          image: color.image,
          available: color.available !== false,
          // Preserve existing per-color sizes if available
          sizes: Array.isArray(color.sizes)
            ? color.sizes.map((s: any) => ({ size: String(s.size), quantity: Number(s.quantity) || 0 }))
            : []
        }));

        setNewProduct({
          title: prod.title || '',
          description: prod.description || '',
          price: prod.price?.toString() || '',
          discountPercentage: prod.discountPercentage?.toString() || '0',
          discountedPrice: prod.discountedPrice?.toString() || '',
          category: typeof prod.category === 'object' ? prod.category._id : prod.category,
          deletedColorImages: [],
          brand: prod.brand || '',
          tier: prod.tier || '',
          tierNote: prod.tierNote || '',
          // v5: flat sizes not stored in form state
          colors: cleanedColors,
          isFeatured: prod.isFeatured || false,
          isTrusted: prod.isTrusted || false,
          status: prod.status || 'available',
          tags: (prod.tags || []).join(', '),
          sellerPercentage: String(prod.sellerPercentage ?? 0),
          isApproved: Boolean(prod.isApproved),
          rejectionReason: prod.rejectionReason || '',
          needsStockReview: Boolean(prod.needsStockReview),
          videoUrl: prod.videoUrl || '',
        });
      } catch (error: any) {
        toast.error(
          language === 'ar'
            ? 'فشل في جلب بيانات المنتج'
            : 'Failed to fetch product data'
        );
        router.back();
      } finally {
        setLoading(false);
      }
    };

    if (!user) return;
    if (!isAdminUser) { setLoading(false); return; }
    fetchData();
  }, [id, language, router, user?._id, isAdminUser]);

  /*
   * ============================================================
   * CALCULATE DISCOUNTED PRICE
   * ============================================================
   */

  useEffect(() => {
    const price = parseFloat(newProduct.price) || 0;
    const discountPercentage = parseFloat(newProduct.discountPercentage) || 0;

    if (price > 0 && discountPercentage >= 0 && discountPercentage <= 100) {
      const discountAmount = price * (discountPercentage / 100);
      const calculatedDiscountedPrice = price - discountAmount;

      setNewProduct(prev => ({
        ...prev,
        discountedPrice: calculatedDiscountedPrice.toFixed(2)
      }));
    } else if (price > 0) {
      setNewProduct(prev => ({
        ...prev,
        discountedPrice: price.toFixed(2)
      }));
    }
  }, [newProduct.price, newProduct.discountPercentage]);

  /*
   * ============================================================
   * GENERAL INPUT HANDLERS
   * ============================================================
   */

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setNewProduct(prev => ({ ...prev, [name]: value }));
  };

  const handleNumberInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setNewProduct(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setNewProduct(prev => ({ ...prev, [name]: value }));
  };

  /*
   * ============================================================
   * PRODUCT IMAGE MANAGEMENT
   * ============================================================
   */



  // v5: flat sizes removed — per-color sizes handled by EditColorSizeManager

  /*
   * ============================================================
   * COLORS
   * ============================================================
   */

  const handleColorChange = (color: any) => {
    setColorInput(prev => ({ ...prev, value: color.hex }));
  };

  const addColor = () => {
    if (!colorInput.name.trim()) {
      toast.error(
        language === 'ar'
          ? 'الرجاء إدخال اسم اللون'
          : 'Please enter color name'
      );
      return;
    }

    if (!colorInput.value) {
      toast.error(
        language === 'ar'
          ? 'الرجاء اختيار لون'
          : 'Please select a color'
      );
      return;
    }

    if (!colorImage) {
      toast.error(
        language === 'ar'
          ? 'الرجاء إضافة صورة لهذا اللون'
          : 'Please add an image for this color'
      );
      return;
    }

    const colorExists = newProduct.colors.some(
      color => color.value.toLowerCase() === colorInput.value.toLowerCase()
    );

    if (colorExists) {
      toast.error(
        language === 'ar'
          ? 'هذا اللون مضاف مسبقاً'
          : 'This color already exists'
      );
      return;
    }

    const newColor: Color = {
      name: colorInput.name.trim(),
      value: colorInput.value,
      image: colorImage,
      available: colorInput.available,
      sizes: []
    };

    setNewProduct(prev => ({
      ...prev,
      colors: [...prev.colors, newColor]
    }));

    setColorInput({
      name: '',
      value: '#000000',
      available: true
    });
    setColorImage('');
    setShowColorPicker(false);

    toast.success(
      language === 'ar'
        ? 'تمت إضافة اللون بنجاح'
        : 'Color added successfully'
    );
  };

  const removeColor = (colorValue: string, colorImage: string) => {
    setNewProduct(prev => ({
      ...prev,
      colors: prev.colors.filter(color => color.value !== colorValue),
      deletedColorImages: [...prev.deletedColorImages, colorImage]
    }));
  };

  const toggleColorAvailability = (colorValue: string) => {
    setNewProduct(prev => ({
      ...prev,
      colors: prev.colors.map(color =>
        color.value === colorValue
          ? { ...color, available: !color.available }
          : color
      )
    }));
  };

  // ── Per-color size management ───────────────────────────────────────────────

  const addSizeToColor = (colorValue: string, size: string, quantity: number) => {
    if (!size.trim()) return;
    setNewProduct(prev => ({
      ...prev,
      colors: prev.colors.map(c => {
        if (c.value !== colorValue) return c;
        const existing = c.sizes.find((s: ColorSize) => s.size === size.trim());
        if (existing) {
          return { ...c, sizes: c.sizes.map((s: ColorSize) => s.size === size.trim() ? { ...s, quantity } : s) };
        }
        return { ...c, sizes: [...c.sizes, { size: size.trim(), quantity }] };
      })
    }));
  };

  const removeSizeFromColor = (colorValue: string, size: string) => {
    setNewProduct(prev => ({
      ...prev,
      colors: prev.colors.map(c =>
        c.value === colorValue ? { ...c, sizes: c.sizes.filter((s: ColorSize) => s.size !== size) } : c
      )
    }));
  };

  const updateSizeQuantity = (colorValue: string, size: string, quantity: number) => {
    setNewProduct(prev => ({
      ...prev,
      colors: prev.colors.map(c =>
        c.value === colorValue
          ? { ...c, sizes: c.sizes.map((s: ColorSize) => s.size === size ? { ...s, quantity } : s) }
          : c
      )
    }));
  };

  /*
   * ============================================================
   * SUBMIT PRODUCT UPDATE
   * ============================================================
   */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error(
        language === 'ar'
          ? 'يجب تسجيل الدخول أولاً'
          : 'Please log in first'
      );
      return;
    }

    const preparedDataToValidate = {
      ...newProduct,
      price: newProduct.price === '' ? undefined : parseFloat(newProduct.price),
      sellerPercentage: Number(newProduct.sellerPercentage),
      discountPercentage: parseFloat(newProduct.discountPercentage) || 0
    };

    const { error } = productValidationSchema.validate(preparedDataToValidate, {
      abortEarly: true
    });

    if (error) {
      toast.error(error.details[0].message);
      return;
    }

    setSaving(true);

    try {
      const productData = {
        title: newProduct.title,
        description: newProduct.description,
        price: parseFloat(newProduct.price),
        discountPercentage: parseFloat(newProduct.discountPercentage),
        discountedPrice: parseFloat(newProduct.discountedPrice) || parseFloat(newProduct.price),
        category: newProduct.category,
        brand: newProduct.brand,
        ...(isAdminUser ? { tier: newProduct.tier, tierNote: newProduct.tierNote } : {}),
        deletedColorImages: newProduct.deletedColorImages,
        colors: newProduct.colors.map(({ _id, name, value, image, available, sizes }) => ({
          ...(_id ? { _id } : {}),
          name,
          value,
          image,
          available,
          sizes: sizes ?? [],
        })),
        isFeatured: newProduct.isFeatured,
        tags: newProduct.tags.split(',').map(t => t.trim()).filter(Boolean),
        ...(isAdminUser ? {
          isTrusted: newProduct.isTrusted,
          sellerPercentage: Number(newProduct.sellerPercentage),
          isApproved: newProduct.isApproved,
          rejectionReason: newProduct.rejectionReason,
          needsStockReview: newProduct.needsStockReview,
        } : {}),
        status: newProduct.status,
        videoUrl: newProduct.videoUrl.trim(),
      };

      await productService.updateProduct(id as string, productData);

      toast.success(
        language === 'ar'
          ? 'تم تحديث المنتج بنجاح'
          : 'Product updated successfully'
      );

      router.back();
    } catch (error: any) {
      console.error('Error updating product:', error);
      toast.error(
        error.response?.data?.message ||
        (language === 'ar'
          ? 'حدث خطأ أثناء تحديث المنتج'
          : 'Error updating product')
      );
    } finally {
      setSaving(false);
    }
  };

  /*
   * ============================================================
   * UI
   * ============================================================
   */

  const editColor = (index: number, updates: Partial<Color>) => {
    setNewProduct(prev => ({ ...prev, colors: prev.colors.map((c, i) => i === index ? { ...c, ...updates } : c) }));
  };
  const renameSize = (index: number, oldSize: string, value: string) => {
    const next = value.trim();
    if (!next || next.length > 20 || newProduct.colors[index].sizes.some(s => s.size !== oldSize && s.size.toUpperCase() === next.toUpperCase())) {
      toast.error(language === 'ar' ? 'المقاس فارغ أو مكرر أو طويل' : 'Size is empty, duplicate or too long');
      return;
    }
    editColor(index, { sizes: newProduct.colors[index].sizes.map(s => s.size === oldSize ? { ...s, size: next } : s) });
  };
  const moveColor = (index: number, direction: number) => {
    setNewProduct(prev => {
      const colors = [...prev.colors], to = index + direction;
      if (to < 0 || to >= colors.length) return prev;
      [colors[index], colors[to]] = [colors[to], colors[index]];
      return { ...prev, colors };
    });
  };
  const ar = language === 'ar';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!isAdminUser) return <p className="p-8">{ar ? 'الصفحة للأدمن والسوبر أدمن فقط' : 'Admin access required'}</p>;
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl" dir={ar ? 'rtl' : 'ltr'}>
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {ar ? 'رجوع' : 'Back'}
        </Button>
        <h1 className="text-3xl font-bold text-slate-800">
          {ar ? 'تعديل المنتج' : 'Edit Product'}
        </h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {ar ? 'معلومات المنتج' : 'Product Information'}
          </CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <Label htmlFor="title">
                {ar ? 'عنوان المنتج' : 'Product Title'} *
              </Label>
              <Input
                id="title"
                name="title"
                value={newProduct.title}
                onChange={handleInputChange}
                placeholder={ar ? 'أدخل عنوان المنتج' : 'Enter product title'}
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">
                {ar ? 'وصف المنتج' : 'Product Description'} *
              </Label>
              <Textarea
                id="description"
                name="description"
                value={newProduct.description}
                onChange={handleInputChange}
                placeholder={ar ? 'أدخل وصف المنتج' : 'Enter product description'}
                rows={4}
              />
            </div>

            {/* Price */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="price">
                  {ar ? 'السعر' : 'Price'} *
                </Label>
                <Input
                  id="price"
                  name="price"
                  type="text"
                  value={newProduct.price}
                  onChange={handleNumberInputChange}
                  placeholder="0.00"
                />
              </div>

              <div>
                <Label htmlFor="discountPercentage">
                  {ar ? 'نسبة الخصم %' : 'Discount Percentage %'}
                </Label>
                <Input
                  id="discountPercentage"
                  name="discountPercentage"
                  type="text"
                  value={newProduct.discountPercentage}
                  onChange={handleNumberInputChange}
                  placeholder="0"
                />
              </div>

              <div>
                <Label htmlFor="discountedPrice">
                  {ar ? 'السعر بعد الخصم' : 'Discounted Price'}
                </Label>
                <Input
                  id="discountedPrice"
                  name="discountedPrice"
                  type="text"
                  value={newProduct.discountedPrice}
                  readOnly
                  className="bg-gray-100"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category">
                {ar ? 'الفئة' : 'Category'} *
              </Label>
              <Select
                value={newProduct.category}
                onValueChange={(value) => handleSelectChange('category', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={ar ? 'اختر الفئة' : 'Select category'} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat._id} value={cat._id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Brand */}
            <div>
              <Label htmlFor="brand">
                {ar ? 'العلامة التجارية' : 'Brand'}
              </Label>
              <Input
                id="brand"
                name="brand"
                value={newProduct.brand}
                onChange={handleInputChange}
                placeholder={ar ? 'أدخل العلامة التجارية' : 'Enter brand'}
              />
            </div>

            {isAdminUser && <TierFields ar={ar} tier={newProduct.tier} tierNote={newProduct.tierNote} onChange={(v) => setNewProduct(prev => ({ ...prev, ...v }))} />}

            <div><Label htmlFor="tags">{ar ? 'كلمات البحث (بفاصلة إنجليزية)' : 'Tags (comma separated)'}</Label><Input id="tags" name="tags" value={newProduct.tags} onChange={handleInputChange} /></div>
            {/* Video URL (optional) */}
            <div>
              <Label htmlFor="videoUrl">{ar ? 'رابط الفيديو (اختياري)' : 'Video URL (optional)'}</Label>
              <input
                id="videoUrl"
                type="url"
                value={newProduct.videoUrl}
                onChange={(e) => setNewProduct(prev => ({ ...prev, videoUrl: e.target.value }))}
                placeholder="https://www.youtube.com/watch?v=..."
                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {ar ? 'روابط YouTube — سيظهر الفيديو في صفحة المنتج' : 'YouTube links — video will appear on the product page'}
              </p>
            </div>

            {/* v5: flat sizes removed — sizes are managed per-color in EditColorSizeManager below */}

            {/* Colors */}
            <div>
              <Label>{ar ? 'الألوان' : 'Colors'}</Label>
              <div className="space-y-4">
                {/* Stacks on mobile: the name field takes the full width instead of collapsing to a sliver beside the uploader, and the add button says what it does. */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-2">
                  <div className="order-1 w-full sm:order-none sm:flex-1">
                    <Label className="mb-1 block text-xs sm:hidden">{ar ? 'اسم اللون' : 'Color name'}</Label>
                    <Input
                      value={colorInput.name}
                      onChange={(e) => setColorInput(prev => ({ ...prev, name: e.target.value }))}
                      placeholder={ar ? 'اسم اللون — مثال: الأحمر' : 'Color name — e.g. Red'}
                      className="w-full"
                    />
                  </div>
                  <div className="order-3 flex items-start gap-2 sm:order-none">
                    <Popover open={showColorPicker} onOpenChange={setShowColorPicker}>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-12 h-10 shrink-0"
                          style={{ backgroundColor: colorInput.value }}
                          title={ar ? 'اختر كود اللون' : 'Pick the colour'}
                        />
                      </PopoverTrigger>
                      <PopoverContent>
                        <ChromePicker
                          color={colorInput.value}
                          onChange={handleColorChange}
                        />
                      </PopoverContent>
                    </Popover>
                    <Button type="button" onClick={addColor} className="shrink-0 gap-1">
                      <Plus className="h-4 w-4" />
                      <span className="text-xs sm:hidden">{ar ? 'إضافة اللون' : 'Add colour'}</span>
                    </Button>
                  </div>
                  <div className="order-2 w-full sm:order-none sm:w-auto">
                    <ImageUploader
                      onUpload={(url) => setColorImage(url)}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  {newProduct.colors.map((color, index) => (
                    <EditColorSizeManager
                      key={index}
                      color={color}
                      language={language}
                      onEdit={updates => editColor(index, updates)}
                      onRenameSize={(oldSize, next) => renameSize(index, oldSize, next)}
                      onMove={direction => moveColor(index, direction)}
                      onToggleAvailability={() => toggleColorAvailability(color.value)}
                      onRemove={() => removeColor(color.value, color.image)}
                      onAddSize={(size, qty) => addSizeToColor(color.value, size, qty)}
                      onRemoveSize={(size) => removeSizeFromColor(color.value, size)}
                      onUpdateQty={(size, qty) => updateSizeQuantity(color.value, size, qty)}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Admin-specific fields */}
            <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
              <h3 className="font-semibold text-blue-800">
                {ar ? 'خيارات الأدمن' : 'Admin Options'}
              </h3>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isFeatured"
                  checked={newProduct.isFeatured}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, isFeatured: e.target.checked }))}
                  className="w-4 h-4"
                />
                <Label htmlFor="isFeatured">
                  {ar ? 'منتج مميز' : 'Featured Product'}
                </Label>
              </div>

              {isAdminUser && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isTrusted"
                  checked={newProduct.isTrusted}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, isTrusted: e.target.checked }))}
                  className="w-4 h-4"
                />
                <Label htmlFor="isTrusted">
                  {ar ? 'منتج موثوق' : 'Trusted Product'}
                </Label>
              </div>
              )}

              <div>
                <Label htmlFor="status">
                  {ar ? 'الحالة' : 'Status'}
                </Label>
                <Select
                  value={newProduct.status}
                  onValueChange={(value) => setNewProduct(prev => ({ ...prev, status: value as any, isApproved: value === 'available' }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">{ar ? 'متاح' : 'Available'}</SelectItem>
                    <SelectItem value="pending">{ar ? 'قيد المراجعة' : 'Pending'}</SelectItem>
                    <SelectItem value="deleted">{ar ? 'محذوف (إخفاء المنتج)' : 'Deleted (hidden)'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <section className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
              <h3 className="font-bold md:col-span-2">{ar ? 'الموافقة والعائد والمراجعة' : 'Approval, payout and review'}</h3>
              <label className="text-sm">{ar ? 'عائد البائع بالجنيه (المبلغ لكل قطعة، مش نسبة %)' : 'Seller payout per item (EGP, not %)'}{/* step="any": the stored payout is computed from the price and can carry more than two decimals
                (the 9060 sits at 1725.504), and a 0.01 step made the browser reject the whole form. */}
              <Input type="number" min="0" step="any" name="sellerPercentage" value={newProduct.sellerPercentage} onChange={handleInputChange} /></label>
              <label className="flex gap-2 items-center"><input type="checkbox" checked={newProduct.isApproved} onChange={e => setNewProduct(prev => ({ ...prev, isApproved: e.target.checked, status: e.target.checked ? 'available' : 'pending' }))} />{ar ? 'موافق عليه ومنشور' : 'Approved and published'}</label>
              <label className="text-sm md:col-span-2">{ar ? 'سبب الرفض / ملاحظة المراجعة' : 'Rejection / review reason'}<Textarea name="rejectionReason" value={newProduct.rejectionReason} onChange={handleInputChange} /></label>
              <label className="flex gap-2 items-center"><input type="checkbox" checked={newProduct.needsStockReview} onChange={e => setNewProduct(prev => ({ ...prev, needsStockReview: e.target.checked }))} />{ar ? 'يحتاج مراجعة المخزون' : 'Needs stock review'}</label>
              <p className="text-sm text-muted-foreground md:col-span-2">{ar ? 'السعر بعد الخصم وإجمالي المخزون بيتحسبوا تلقائيًا. ترتيب الألوان بيحدد الصورة الأساسية: أول لون متاح. الصور القديمة مش بتتمسح من التخزين تلقائيًا.' : 'Discounted price and total stock are calculated. First available color sets the main image. Old image assets are not deleted automatically.'}</p>
              <p className="text-sm text-muted-foreground md:col-span-2">{ar ? 'للقراءة فقط: البائع ومعرف المنتج والتواريخ والمبيعات والتقييمات، لأنها مرتبطة بالحسابات والطلبات والمراجعات.' : 'Read-only: seller, ID, timestamps, sales and ratings, which belong to account/order/review history.'}</p>
              <div className="text-xs break-all md:col-span-2">ID: {String(id)} | {ar ? 'البائع' : 'Seller'}: {product?.seller?.vendorProfile?.storeName || product?.seller?.firstName || product?.seller?._id || '—'} | {ar ? 'المبيعات' : 'Sold'}: {product?.sold ?? 0} | {ar ? 'التقييم' : 'Rating'}: {product?.ratings?.average ?? 0} ({product?.ratings?.count ?? 0})</div>
            </section>
            {/* Submit buttons */}
            <div className="flex gap-4">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {ar ? 'جاري الحفظ...' : 'Saving...'}
                  </>
                ) : (
                  (ar ? 'حفظ التعديلات' : 'Save Changes')
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
              >
                {ar ? 'إلغاء' : 'Cancel'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
