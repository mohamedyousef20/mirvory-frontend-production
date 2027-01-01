import axios, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import { clearAuth } from './api/core/auth';
import { redirectToLoginIfProtected } from './authRedirect';
// ── Base URL Strategy ────────────────────────────────────────────────────────
//
// Browser environment: use an EMPTY baseURL (same-origin requests).
//   All /api/* paths are rewritten by Next.js to the Railway backend.
//   This ensures HTTP-only cookies scoped to www.mirvory.net are included
//   automatically — fixing the Google Login → 401 cross-domain cookie bug.
//
// Server/SSR environment: use the full Railway URL directly (no browser
//   cookie policy applies; Next.js reads req.cookies server-side).
//
import { track } from './track';
const isBrowser = typeof window !== 'undefined';
const API_URL = isBrowser
  ? '' // same-origin → /api/* rewrites to Railway via next.config.mjs
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000');

// Flag to prevent multiple refresh attempts
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Send cookies on every request
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000, // 20 seconds to accommodate slower endpoints
});

// Request interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // No need to manually set token in headers
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // Even /users/me must renew an expired access cookie. Guests get one
    // failed renewal, quietly, without being redirected away from the store.
    const isRefreshEndpoint =
      originalRequest?.url?.includes('/api/auth/refresh') ||
      originalRequest?.url?.includes('/api/users/refresh-token') ||
      originalRequest?.url?.includes('/api/users/login') ||
      originalRequest?.url?.includes('/api/users/logout');
    const isMeEndpoint = originalRequest?.url?.includes('/api/users/me');
    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !isRefreshEndpoint
    ) {
      if (isRefreshing) {
        // If refresh is in progress, queue the request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;
      try {
        // Refresh the authentication cookies through the same-origin API
        await api.post('/api/auth/refresh');

        // Release queued requests
        processQueue(null, null);

        // Retry the original request
        return api(originalRequest);
      } catch (refreshError: any) {
        processQueue(refreshError, null);

        // A timeout or server error is not a logout.
        if (refreshError?.response?.status === 401) {
          clearAuth();
          if (!isMeEndpoint) redirectToLoginIfProtected();
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    // Handle validation errors
    if (error.response?.status === 422) {
      const backendErrors = (error.response.data as any)?.errors;
      if (Array.isArray(backendErrors) && backendErrors.length) {
        backendErrors.forEach((e: any) => {
          toast.error(e.message || 'خطأ في إدخال البيانات');
        });
      } else if ((error.response.data as any)?.message) {
        toast.error((error.response.data as any).message);
      }
    }

    // Handle other error statuses
    if (error.response) {
      const status = error.response.status;
      const errorMessage = String((error.response.data as any)?.message || '').toLowerCase();
      const skipLogging404 =
        status === 404 && (
          errorMessage.includes('cart not found') ||
          errorMessage.includes('no cart found') ||
          errorMessage.includes('announcement') ||
          (error.config?.url ?? '').includes('/announcements')
        );
      const skipLogging401Me =
        status === 401 && (error.config?.url ?? '').includes('/api/users/me');

      if (!skipLogging404 && !skipLogging401Me) {
        switch (status) {
          case 403:
            console.error('Forbidden: You do not have permission to access this resource');
            break;
          case 404:
            console.error('Resource not found');
            break;
          case 500:
            console.error('Server error: Please try again later');
            break;
          case 502:
          case 503:
            console.error('Service unavailable: Please try again later');
            break;
          default:
            console.error('An error occurred');
            console.error(error);
        }
      }
    } else if (error.request) {
      console.error(error);
      console.error(error.request);
      console.error('Network error: Please check your connection');
    }

    return Promise.reject(error);
  }
);

// Authentication Services
export const authService = {
  register: (userData: {
    name: string;
    email: string;
    password: string;
    role?: 'user' | 'seller';
  }) => api.post('/api/users/register', userData),

  login: (loginData: { email: string; password: string }) =>
    api.post('/api/users/login', loginData),

  logout: () => api.post('/api/users/logout'),

  // refreshToken: () => api.post('/api/users/refresh-token'),

  getMe: () => api.get('/api/users/me'),

  verifyResetCode: (code: string) =>
    api.post('/api/users/verify-reset-code', { code }),

  resetPassword: (email: string, newPassword: string) =>
    api.post('/api/users/reset-password', { email, newPassword }),

  verifyEmail: (verifyData: any) =>
    api.post('/api/users/verify-email', verifyData),

  resendVerification: (email: string) =>
    api.post('/api/users/resend-email', { email }),

  getCurrentUser: () => api.get('/api/users/profile'),

  forgotPassword: (email: string) =>
    api.post('/api/users/forgot-password', { email }),

  changePassword: (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string
  }) => api.patch('/api/users/change-password', data),

};

// Notification Service 
export const notificationService = {
  getNotifications: () => api.get('/api/notifications'),
  markAsRead: (id: string) => api.patch(`/api/notifications/read`, { id }),
  markAllAsRead: () => api.patch('/api/notifications/read-all'),
  getNotificationCount: () => api.get('/api/notifications/unread-count'),
  sendNotification: (notificationData: any) => api.post('/api/notifications', notificationData),
};


// User Services
export const userService = {
  updatePreferredSize: (preferredSize: string | null) =>
    api.patch('/api/users/preferred-size', { preferredSize }),
  getProfile: () => api.get('/api/users/profile'),

  updateProfile: (userData: {
    name?: string;
    email?: string;
    avatar?: string;
    phone?: string;
  }) => api.patch('/api/users/profile', userData),


  getUsers: (params?: {
    page?: number;
    limit?: number;
    role?: string;
    search?: string;
  }) => api.get('/api/users', { params }),

  getUserById: (id: string) => api.get(`/api/users/${id}`),

  updateUser: (id: string, userData: any) => api.put(`/api/users/${id}`, userData),
  getSellerBalance: () => api.get("/api/users/seller/balance"),
  getSellerOrders: () => api.get("/api/users/seller/orders"),
  getSellerForAdmin: (params?: any) => api.get("/api/users/admin/sellers", { params }),
  getUserForAdmin: (params?: any) => api.get("/api/users/admin/users", { params }),
  restoreUser: (id: string) => api.patch(`/api/users/restore`, { userId: id }),
  // Toggle trusted status for a seller (admin only)
  setSellerTrusted: (id: string, trusted: boolean = true) =>
    api.patch(`/api/users/admin/seller/${id}/trust`, { trusted }),
  searchUsers: (query: string, role?: string) =>
    api.get('/api/users', { params: { search: query, role } }),
  searchUsersForAdmin: (query: string, role?: string, page = 1) =>
    api.get("/api/users/admin/search", { params: { search: query, role, page, }, }),
  updateVendorBalance: (sellerId: string, balanceData: { balance?: number; pendingBalance?: number }) =>
    api.patch('/api/users/admin/vendor/balance', { sellerId, ...balanceData }),
  updateVendorStatus: (sellerId: string, statusData: { trustedSeller?: boolean; approvalStatus?: 'pending' | 'approved' | 'rejected' }) =>
    api.patch('/api/users/admin/vendor/status', { sellerId, ...statusData }),

  toggleUserActive: (userId: string, isActive: boolean) =>
    api.patch('/api/users/admin/toggle-active', { userId, isActive }),

  deleteUser: (id: string) => api.delete(`/api/users/admin/permanently-delete`, { data: { userId: id } }),
};

// Product Service (Merged & Optimized)
export const productService = {
  // Get products with filters / pagination
  getProducts: (params?: {
    page?: number;
    limit?: number;
    exclude?: string;
    category?: string;
    size?: string;
    color?: string;
    minRating?: number;
    search?: string;
    sort?: string;
    minPrice?: number;
    maxPrice?: number;
    status?: string;
  }) => api.get("/api/products", { params }),
  // get products by category with filters / pagination
  getProductsByCategory: (category: string, params?: any) =>
    api.get(`/api/products/category/${category}/products`, { params }),

  // Create new product (supports FormData)
  createProduct: (productData: FormData | any) =>
    api.post("/api/products", productData, {
      headers: productData instanceof FormData
        ? { "Content-Type": "multipart/form-data" }
        : undefined,
    }),

  // Get product by ID
  getProductById: (id: string) => api.get(`/api/products/${id}`),

  getProductForAdminEdit: (id: string) => api.get(`/api/products/admin-edit/${id}`),

  // Update product (expects ID in payload body)
  updateProduct: (
    id: string,
    updates: Record<string, any>
  ) => api.patch(`/api/products/${id}`, updates),
  // Delete product (seller: own products · admin/super_admin: any product)
  deleteProduct: (id: string | number) => api.delete(`/api/products/${id}`),
  // Legacy body-based delete (kept for older callers)
  deleteProductLegacy: (id: string | number) => api.delete("/api/products", { data: { id } }),
  // Available filter values (sizes / colors / price bounds)
  getProductFilterFacets: (params?: any) => api.get("/api/products/filters/facets", { params }),
  // Featured products
  getFeaturedProducts: () => api.get("/api/products/featured/product"),

  // New products
  getNewArrivals: () => api.get("/api/products/new/product"),

  // Admin All Products (with optional filters)
  getProductsForAdmin: (params?: any) =>
    api.get("/api/products/admin-products", { params }),

  // Seller products
  getSellerProducts: (params?: any) =>
    api.get("/api/products/seller/products", { params }),


  // Approve product (Admin)
  approveProduct: (id: string | number) =>
    api.patch(`/api/products/approve`, { id }),

  // Reject product (Admin)
  rejectProduct: (id: string, reason: string) =>
    api.patch(`/api/products/reject`, { id, reason }),

  trustProduct: (id: string | number) =>
    api.patch(`/api/products/trust`, { id }),


  // Advanced search with new endpoint
  advancedSearch: (params?: {
    q?: string;
    page?: number;
    limit?: number;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    size?: string;
    color?: string;
    minRating?: number;
    sort?: string;
    availability?: string;
  }) => api.get("/api/products/search", { params }),

  // Search suggestions/autocomplete
  getSearchSuggestions: (query: string) =>
    api.get("/api/products/search/suggestions", { params: { q: query } }),

  // Get recent searches (requires auth)
  getRecentSearches: () => api.get("/api/products/search/recent"),

  // Get trending searches (public)
  getTrendingSearches: () => api.get("/api/products/search/trending"),

  // Clear search history (requires auth)
  clearSearchHistory: () => api.delete("/api/products/search/history"),

  // Best sellers (sorted by sold count)
  getBestSellers: (limit = 8) =>
    api.get("/api/products/featured/product", { params: { sort: "sold", limit } }),

  // Trending products (new arrivals)
  getTrendingProducts: (limit = 8) =>
    api.get("/api/products/new/product", { params: { limit } }),

};

// Category Services
export const categoryService = {
  getCategories: (params?: {
    status?: 'active' | 'inactive';
    includeProducts?: boolean;
  }) => api.get('/api/categories', { params }),

  createCategory: (categoryData: FormData | any) =>
    api.post('/api/categories', categoryData, {
      headers: categoryData instanceof FormData ? {
        'Content-Type': 'multipart/form-data'
      } : undefined
    }),

  getCategoryById: (id: string) => api.get(`/api/categories/${id}`),

  updateCategory: (id: string, categoryData: FormData | any) =>
    api.put(`/api/categories/${id}`, categoryData, {
      headers: categoryData instanceof FormData ? {
        'Content-Type': 'multipart/form-data'
      } : undefined
    }),

  deleteCategory: (id: string) => api.delete(`/api/categories/${id}`),
};


// coupon services 
export const couponService = {
  // Get all coupons (admin only)
  getCoupons: () => api.get('/api/coupons'),

  // Get single coupon (admin only)
  getCoupon: (id: string) => api.get(`/api/coupons/${id}`),

  // Create coupon (admin only)
  createCoupon: (data: any) => api.post('/api/coupons', data),

  // Update coupon (admin only)
  updateCoupon: (id: string, data: any) => api.put(`/api/coupons/${id}`, data),

  // Delete coupon (admin only)
  deleteCoupon: (id: string) => api.delete(`/api/coupons/${id}`),

  // Validate coupon (public)
  validateCoupon: (code: string, cartTotal: number) =>
    api.post('/api/coupons/validate', { code, cartTotal }),

  // Remove coupon from order
  removeCouponFromCart: () =>
    api.delete(`/api/coupons/remove`),

  // Apply coupon to order
  applyCoupon: (orderId: string, code: string) =>
    api.post(`/api/orders/${orderId}/apply-coupon`, { code }),


  // Get coupon usage stats (admin only)
  getCouponStats: (couponId: string) =>
    api.get(`/api/coupons/${couponId}/stats`)
};

// Order Service 
export const orderService = {
  getOrders: (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }) => api.get("/api/orders", { params }),
  getUserOrders: () => api.get("/api/orders"),
  getSellerOrders: () => api.get("/api/orders/seller"),
  getAdminOrders: (params?: any) => api.get("/api/orders/admin/all", { params }),
  getOrderById: (id: string) => api.get(`/api/orders/${id}`),
  createOrder: (orderData: any) => api.post("/api/orders", orderData),
  updateOrder: (
    id: string,
    orderData: {
      status?: string;
      trackingNumber?: string;
    }
  ) => api.put(`/api/orders/${id}`, orderData),

  updateShipment: (data: {
    id: string; courier?: string; waybillNumber?: string; currentStation?: string; currentStatus?: string;
    courierAgent?: { name?: string; phone?: string }; branch?: { name?: string; manager?: string; phone?: string };
    route?: { label?: string; station?: string; note?: string }[];
    events?: { title: string; status?: string; description?: string; station?: string; occurredAt?: string }[];
    replaceEvents?: boolean;
  }) => api.patch('/api/orders/shipment', data),
  updateDeliveryStatus: (id: string, deliveryStatus: string) =>
    api.patch(`/api/orders/updateDelivery`, { id, deliveryStatus }),
  // «تأكيد بالهاتف» — only a confirmed order may ship
  confirmByPhone: (id: string) => api.patch(`/api/orders/${id}/confirm-phone`),
  // Records a hand-sent WhatsApp message (nothing leaves the server)
  logMessage: (id: string, kind: 'confirmation' | 'status', status?: string) =>
    api.post(`/api/orders/${id}/message-log`, { kind, status }),

  updatePaymentStatus: (orderId: string, status: string) =>
    api.patch(`/api/orders/update-payment`, {
      orderId,
      paymentStatus: status,
    }),
  confirmPreparation: (orderId: string) =>
    api.patch(`/api/orders/prepared/${orderId}`),
  confirmItemPreparation: (orderId: string, itemId: string) =>
    api.patch(`/api/orders/prepared/${orderId}/item/${itemId}`),
  printInvoice: (orderId: string) =>
    api.get(`/api/orders/${orderId}/invoice`),
  cancelOrder: (id: string) => api.patch(`/api/orders/${id}/cancel`),
  generateVerificationCode: (orderId: string | number) =>
    api.post(`/api/orders/${orderId}/verification-code`),

  verifyDelivery: (orderId: string | number, code: string) =>
    api.post(`/api/orders/${orderId}/verify`, { code }),

  toggleOrderStatus: (orderId: string, action: string) =>
    api.post(`/api/orders/toggleActivation`, { orderId, action }),


  orderComplete: (orderId: string, code: string) =>
    api.post(`/api/orders/complete`, { id: orderId, code }),

  // Delete a completed order (admin only)
  deleteOrder: (orderId: string) =>
    api.delete(`/api/orders/${orderId}`),

};

// Addresses Service 
export const addressService = {
  getAddresses: () => api.get('/api/addresses'),

  getAddress: (id: string) => api.get(`/api/addresses/${id}`),

  addAddress: (data: any) => api.post('/api/addresses', data),

  updateAddress: (id: string, data: any) => api.patch('/api/addresses', { id, ...data }),

  deleteAddress: (id: string) => api.delete('/api/addresses', { data: { id } }),

  setDefaultAddress: (id: string) => api.patch('/api/addresses/set-default', { id }),
};



// Cart Services
export const cartService = {
  getCart: () => api.get('/api/carts'),

  addToCart: (data: {
    productId: string;
    quantity: number;
    sizes?: string[];
    colors?: string[];
    size?: string;
    color?: string;
  }) => { track('add_to_cart', { productId: data.productId, isAuth: true }); return api.post('/api/carts', data) },

  updateCartItem: (itemId: string, quantity: number) =>
    api.patch(`/api/carts/increase`, { itemId, quantity }),

  getCartCount: () => api.get('/api/carts/count'),

  removeFromCart: (itemId: string) => api.delete(`/api/carts/${itemId}`),

  clearCart: () => api.delete('/api/carts'),
};

// Wishlist Services
export const wishlistService = {
  getWishlist: () => api.get('/api/wishlist'),
  getWishlistCount: () => api.get('/api/wishlist/count'),
  toggleWishlist: (productId: string) => api.post(`/api/wishlist/toggle/${productId}`),
  clearWishlist: () => api.delete('/api/wishlist'),
};

// Rating Services
export const ratingService = {
  createRating: (productId: string, payload: {
    rating: number;
    comment?: string;
  }) => api.post(`/api/products/${productId}/ratings`, payload),

  getProductRatings: (productId: string, params?: {
    page?: number;
    limit?: number;
  }) => api.get(`/api/products/${productId}/ratings`, { params }),

  updateRating: (productId: string, ratingId: string, payload: {
    rating?: number;
    comment?: string;
  }) => api.patch(`/api/products/${productId}/ratings/${ratingId}`, payload),

  deleteRating: (productId: string, ratingId: string) =>
    api.delete(`/api/products/${productId}/ratings/${ratingId}`),

  getUserRating: (productId: string) =>
    api.get(`/api/products/${productId}/ratings/user`),
};

// Announcement Services
export const announcementService = {
  getMainAnnouncements: () => api.get('/api/announcements/main'),

  getAnnouncements: () => api.get('/api/announcements'),

  getAnnouncementById: (id: string) => api.get(`/api/announcements/${id}`),

  getAllAnnouncementsForAdmin: () => api.get('/api/announcements/all'),

  createAnnouncement: (announcementData: {
    title: string;
    titleEn: string;
    content: string;
    contentEn: string;
    image?: string;
    isMain?: boolean;
    startDate: string | Date;
    endDate: string | Date;
    status?: 'active' | 'inactive';
    link?: string;
  }) => api.post('/api/announcements', announcementData),

  updateAnnouncement: (id: string, announcementData: {
    title?: string;
    content?: string;
    image?: string;
    isMain?: boolean;
    startDate?: string | Date;
    endDate?: string | Date;
    status?: 'active' | 'inactive';
    link?: string;
  }) => api.patch(`/api/announcements/${id}`, announcementData),

  deleteAnnouncement: (id: string) => api.delete(`/api/announcements/${id}`),
  toggleAnnouncementStatus: (id: string) => api.patch(`/api/announcements/${id}/toggle-status`)

};
// Offer Services
export const offerService = {
  // Get all offers (admin only)
  getOffers: (params?: {
    page?: number;
    limit?: number;
    status?: 'active' | 'expired' | 'inactive';
    type?: 'percentage' | 'fixed';
  }) => api.get('/api/offers', { params }),

  // Get active offers for users
  getActiveOffers: () =>
    api.get('/api/offers/active'),

  // Get offer by ID
  getOfferById: (id: string) =>
    api.get(`/api/offers/${id}`),

  // Create new offer (admin only)
  createOffer: (offerData: FormData) =>
    api.post('/api/offers', offerData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),

  // Update offer (admin only)
  updateOffer: (
    id: string,
    offerData: FormData
  ) => api.patch(`/api/offers/${id}`, offerData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),

  // Delete offer (admin only)
  deleteOffer: (id: string) =>
    api.delete(`/api/offers/${id}`),

  // Toggle offer active status (admin only)
  toggleOfferStatus: (id: string) =>
    api.patch(`/api/offers/${id}/toggle-status`),
};
// Shipping Settings Service
export const shippingSettingsService = {
  // Get current shipping settings
  getShippingSettings: () =>
    api.get('/api/shipping-settings'),

  // Update shipping settings (admin only)
  updateShippingSettings: (data: {
    freeShippingEnabled?: boolean;
    freeShippingMinimum?: number;
    shippingFee?: number;
    freePickupShipping?: boolean;
    freeMetroShipping?: boolean;
  }) =>
    api.put('/api/shipping-settings', data),

  // Calculate shipping fee based on current backend rules
  calculateShippingFee: (data: {
    subtotal: number;
    deliveryMethod: 'home' | 'pickup';
    address?: string;
    isMetro?: boolean;
  }) =>
    api.post('/api/shipping-settings/calculate', data),
};
// pickup point service
export const pickupPointService = {
  getPickupPoints: () => api.get("/api/pickup"),
  createPickupPoint: (pickupPoint: any) => api.post("/api/pickup", pickupPoint),
  updatePickupPoint: (id: string, pickupPoint: any) => api.put(`/api/pickup/${id}`, pickupPoint),
  deletePickupPoint: (id: string) => api.delete(`/api/pickup/${id}`),
};
// return services
export const returnService = {
  createReturnRequest: (returnData: {
    orderId: string; itemId: string; reason: string; images?: string[];
    type?: 'return' | 'exchange'; exchangeSize?: string; exchangeColor?: string;
    refundMethod?: 'instapay' | 'e_wallet' | 'cash'; refundAccount?: string;
    preferredSlot?: 'morning' | 'evening'; pickupAddress?: string; notes?: string;
  }) =>
    api.post('/api/returns', returnData),
  getReturnRequests: (params?: any) => api.get('/api/returns', { params }),
  getReturnRequestById: (id: string) => api.get(`/api/returns/${id}`),
  getReturnRequestsForAdmin: (params?: any) => api.get('/api/returns/admin', { params }),
  updateReturnRequest: (returnData: {
    returnId: string;
    status: string;
    rejectionReason?: string;
  }) => api.patch(`/api/returns`, returnData),

  deleteReturnRequest: (returnId: string) => api.delete('/api/returns', {
    data: { id: returnId }
  }),
};

// Add to your existing services in api.ts
export const platformEarningsService = {
  getSummary: () => api.get('/api/platform-earnings/admin/summary'),
  getMonthlyEarnings: (year?: number) => {
    const params = year ? { year } : {};
    return api.get('/api/platform-earnings/admin/monthly', { params });
  },
  getEarningsBySeller: (sellerId?: string) => {
    const params = sellerId ? { sellerId } : {};
    return api.get('/api/platform-earnings/admin/sellers', { params });
  }
};
// Seller Dashboard Services
export const paymentService = {
  // Fetch available payment methods (CARD, VODAFONE_CASH, WALLET, INSTAPAY, etc.)
  getPaymentMethods: () => api.get('/api/payments/methods'),
  // Create a Paymob payment session for the given order and method
  createPaymentSession: (payload: { orderId: string; amount?: number; paymentMethod?: string; walletPhone?: string }) =>
    api.post('/api/payments/create-session', payload),
};

export const sellerDashboardService = {
  getCounters: () => api.get('/api/dashboard/seller/counters'),
  getAnalytics: () => api.get('/api/analytics/seller'),
  getTransactions: (params?: any) => api.get('/api/transactions/seller', { params }),
  getOrderActivity: (orderId: string | number, params?: any) => api.get(`/api/orders/${orderId}/activity`, { params }),
};

export const adminDashboardService = {
  getCounters: () => api.get('/api/dashboard/admin/counters'),
  getAnalytics: () => api.get('/api/analytics/admin'),
  getTransactions: (params?: any) => api.get('/api/transactions/admin', { params }),
};
// Complaint Services
export const complaintService = {
  createComplaint: (data: any) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      return api.post('/api/complaints', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post('/api/complaints', data); // JSON
  },
  // Get all complaints for the current user
  getMyComplaints: (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }) => api.get('/api/complaints/user', { params }),
  // Get all complaints for admin
  getAllComplaintsAdmin: (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }) => api.get('/api/complaints/admin', { params }),
  // Get all complaints (legacy endpoint)
  getAllComplaints: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    userId?: string;
    orderId?: string;
    search?: string;
    sort?: string;
  }) => api.get('/api/complaints', { params }),
  // Get a single complaint by ID
  getComplaintById: (id: string) => api.get(`/api/complaints/${id}`),
  // Update complaint status (admin only)
  updateComplaintStatus: (id: string, status: 'open' | 'in_progress' | 'resolved') =>
    api.patch(`/api/complaints/status`, { status, id }),
  // Add admin reply to complaint
  addAdminReply: (id: string, adminReply: string) =>
    api.post(`/api/complaints/reply`, { adminReply, id }),
  // Delete a complaint (user can delete if not resolved)
  deleteComplaint: (id: string) => api.delete('/api/complaints', { data: { id } }),
  // Get complaint statistics (admin only)
  getComplaintStats: () => api.get('/api/complaints/stats'),
  // Get unresolved complaints count (admin only)
  getUnresolvedCount: () => api.get('/api/complaints/unresolved-count'),
};
// ─── Guest Cart Service ───────────────────────────────────────────────────────
// Guest cart items live in localStorage (lib/guestCart.ts).
// These API calls hit public (no-auth) backend endpoints.

export const guestCartService = {
  /**
   * Validate guest cart items against the backend.
   * Returns enriched items: current price, title, image, stock status.
   * POST /api/guest-cart/validate
   */
  validateCart: (
    items: Array<{
      productId: string;
      quantity: number;
      size?: string | null;
      color?: string | null;
    }>
  ) => api.post('/api/guest-cart/validate', { items }),

  /**
   * Place a guest order (no auth required).
   * POST /api/guest-orders
   */
  createOrder: (payload: {
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    deliveryMethod: 'home' | 'pickup';
    paymentMethod: 'cash' | 'instapay' | 'wallet';
    deliveryInfo: { address?: string; pickupPoint?: string };
    items: Array<{
      productId: string;
      quantity: number;
      size?: string | null;
      color?: string | null;
    }>;
  }) => api.post('/api/guest-orders', payload),

  /**
   * Track a guest order by its tracking token.
   * GET /api/guest-orders/track/:token
   */
  trackOrder: (token: string) =>
    api.get(`/api/guest-orders/track/${encodeURIComponent(token)}`),
};

// ─── Unavailable Product Request Service ─────────────────────────────────────
export const unavailableProductRequestService = {
  /**
   * Create a request for unavailable product (public - auth optional)
   * POST /api/unavailable-product-requests
   */
  createRequest: (data: {
    imageUrl?: string;
    productName?: string;
    brand?: string;
    maxBudget?: number;
    notes?: string;
    phone: string;
    size?: string;
    guestName?: string;
    guestEmail?: string;
  }) =>
    api.post('/api/unavailable-product-requests', data),    

  /**
   * Get user's own requests (authenticated only)
   * GET /api/unavailable-product-requests/my-requests
   */
  getMyRequests: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get('/api/unavailable-product-requests/my-requests', { params }),

  /**
   * Get all requests (admin only)
   * GET /api/unavailable-product-requests/admin
   */
  getAllRequests: (params?: { page?: number; limit?: number; status?: string; search?: string }) =>
    api.get('/api/unavailable-product-requests/admin', { params }),

  /**
   * Get single request by ID (admin only)
   * GET /api/unavailable-product-requests/admin/:id
   */
  getRequestById: (id: string) =>
    api.get(`/api/unavailable-product-requests/admin/${id}`),

  /**
   * Update request status (admin only)
   * PATCH /api/unavailable-product-requests/admin/:id/status
   */
  updateStatus: (id: string, data: { status: string; adminNotes?: string }) =>
    api.patch(`/api/unavailable-product-requests/admin/${id}/status`, data),

  /**
   * Delete request (admin only)
   * DELETE /api/unavailable-product-requests/admin/:id
   */
  deleteRequest: (id: string) =>
    api.delete(`/api/unavailable-product-requests/admin/${id}`),
};

// ─── Loyalty Service ─────────────────────────────────────────────────────────
export const loyaltyService = {
  /**
   * Get user loyalty information
   * GET /api/loyalty/my-loyalty
   */
  getMyLoyalty: () => api.get('/api/loyalty/my-loyalty'),

  /**
   * Get user loyalty transaction history
   * GET /api/loyalty/my-loyalty/transactions
   */
  getMyTransactions: (params?: { page?: number; limit?: number; type?: string }) =>
    api.get('/api/loyalty/my-loyalty/transactions', { params }),

  /**
   * Redeem points for discount
   * POST /api/loyalty/redeem
   */
  redeemPoints: (data: { points: number; orderId?: string }) =>
    api.post('/api/loyalty/redeem', data),

  /**
   * Get all users loyalty info (admin only)
   * GET /api/loyalty/admin/users
   */
  getAllUsersLoyalty: (params?: { page?: number; limit?: number; tier?: string; search?: string }) =>
    api.get('/api/loyalty/admin/users', { params }),

  /**
   * Get user loyalty transactions (admin only)
   * GET /api/loyalty/admin/users/:userId/transactions
   */
  getUserTransactionsAdmin: (userId: string, params?: { page?: number; limit?: number; type?: string }) =>
    api.get(`/api/loyalty/admin/users/${userId}/transactions`, { params }),

  /**
   * Manual points adjustment (admin only)
   * POST /api/loyalty/admin/adjust
   */
  adjustPoints: (data: { userId: string; points: number; notes?: string }) =>
    api.post('/api/loyalty/admin/adjust', data),
};

// ── Product reviews (public write, admin moderation + blocks) ───────────────
export const reviewService = {
  // Public: approved reviews + average/count for one product
  getProductReviews: (productId: string) => api.get(`/api/reviews/product/${productId}`),

  // Public: a visitor leaves a review; it stays pending until an admin approves it
  createReview: (data: { productId: string; name: string; contact?: string; rating: number; comment: string }) =>
    api.post('/api/reviews', data),

  // Admin
  listReviews: (params?: { status?: string; page?: number; limit?: number }) => api.get('/api/reviews', { params }),
  pendingCount: () => api.get('/api/reviews/pending-count'),
  setStatus: (id: string, status: 'pending' | 'approved' | 'rejected') => api.patch(`/api/reviews/${id}`, { status }),
  remove: (id: string) => api.delete(`/api/reviews/${id}`),
  block: (id: string, reason: string) => api.post(`/api/reviews/${id}/block`, { reason }),
  listBlocks: () => api.get('/api/reviews/blocks'),
  unblock: (id: string) => api.delete(`/api/reviews/blocks/${id}`),
};

// Export all services
export const apiServices = {
  api,
  authService,
  userService,
  productService,
  categoryService,
  orderService,
  cartService,
  guestCartService,
  wishlistService,
  ratingService,
  announcementService,
  offerService,
  shippingSettingsService,
  pickupPointService,
  returnService,
  platformEarningsService,
  sellerDashboardService,
  adminDashboardService,
  complaintService,
  unavailableProductRequestService,
  loyaltyService,
  reviewService
};

export default apiServices;
// Manual payment (InstaPay / Vodafone Cash transfer + receipt upload, admin confirms)
export interface PaymentInfo {
  instapay: { link: string; address: string }
  wallet: { provider: string; number: string }
}
export const manualPaymentService = {
  getInfo: () => api.get<{ data: PaymentInfo }>("/api/guest-orders/payment-info"),
  // Admin only: the receipt is streamed by the server and never has a public URL.
  getProofBlob: (orderId: string) => api.get(`/api/orders/${orderId}/payment-proof`, { responseType: "blob" }),
  uploadProof: (orderId: string, file: File) => {
    const fd = new FormData()
    fd.append("image", file)
    return api.post(`/api/orders/${orderId}/payment-proof`, fd, { headers: { "Content-Type": "multipart/form-data" }, timeout: 60000 })
  },
  uploadGuestProof: (orderNumber: string, phone: string, file: File) => {
    const fd = new FormData()
    fd.append("image", file)
    fd.append("orderNumber", orderNumber)
    fd.append("phone", phone)
    return api.post("/api/guest-orders/payment-proof", fd, { headers: { "Content-Type": "multipart/form-data" }, timeout: 60000 })
  },
}
