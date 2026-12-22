import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { config } from '../config';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = config.apiUrl;

  constructor(private http: HttpClient) { }

  loginUser(credentials: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, credentials);
  }

  getImageUrl(path: string | null): string | null {
    if (typeof path !== 'string') return null;
    path = path.trim();
    // Ignore junk values ("", "undefined", "null") so callers fall back to a default image
    if (!path || path === 'undefined' || path === 'null' || path === 'NaN') return null;
    if (path.startsWith('data:')) return path;
    if (path.startsWith('/')) {
      return `${this.baseUrl}${path}`;
    }
    return path;
  }

  getEvents() {
    return this.http.get(`${this.baseUrl}/events`);
  }

  createEvent(formData: FormData) {
    return this.http.post(`${this.baseUrl}/events/create`, formData);
  }

  updateEvent(id: any, formData: FormData) {
    return this.http.put(`${this.baseUrl}/events/update/${id}`, formData);
  }

  deleteEvent(id: any) {
    return this.http.delete(`${this.baseUrl}/events/delete/${id}`);
  }

  getServices(): Observable<any> {
    return this.http.get(`${this.baseUrl}/services`);
  }

  /** Create new service */
  createService(formData: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/services/create`, formData);
  }

  /** Update service */
  updateService(id: any, formData: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/services/update/${id}`, formData);
  }

  /** Delete service */
  deleteService(id: any): Observable<any> {
    return this.http.delete(`${this.baseUrl}/services/delete/${id}`);
  }


  /** Get all menu items */
  getMenuItems(): Observable<any> {
    return this.http.get(`${this.baseUrl}/menu-items`);
  }

  /** Get veg or non-veg items  */
  filterMenuItems(type: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/menu-items/filter?type=${type}`);
  }

  /** Create new menu item */
  createMenuItem(formData: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/menu-items/create`, formData);
  }

  /** Update menu item */
  updateMenuItem(id: number, formData: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/menu-items/update/${id}`, formData);
  }

  /** Delete menu item */
  deleteMenuItem(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/menu-items/delete/${id}`);
  }

  getServiceItems(search?: string): Observable<any> {
    let url = `${this.baseUrl}/service-items`;
    if (search) {
      url += `?search=${encodeURIComponent(search)}`;
    }
    return this.http.get(url);
  }

  createServiceItem(fd: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/service-items/create`, fd);
  }

  updateServiceItem(id: number, fd: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/service-items/update/${id}`, fd);
  }

  deleteServiceItem(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/service-items/delete/${id}`);
  }


  // USER APPROVALS API CALLS (Updated)
  getAllUsers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/approvals/all`);
  }

  getPendingUsers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/approvals/pending`);
  }

  getApprovedUsers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/approvals/approved`);
  }

  getRejectedUsers(): Observable<any> {
    return this.http.get(`${this.baseUrl}/approvals/rejected`);
  }

  approveUser(id: number): Observable<any> {
    return this.http.put(`${this.baseUrl}/approvals/approve/${id}`, {});
  }

  rejectUser(id: number): Observable<any> {
    return this.http.put(`${this.baseUrl}/approvals/reject/${id}`, {});
  }

  getCustomers(): Observable<any> {
    return this.http.get(this.baseUrl + "/profiles/customers");
  }

  getChefs(): Observable<any> {
    return this.http.get(this.baseUrl + "/profiles/chefs");
  }

  getVendors(): Observable<any> {
    return this.http.get(this.baseUrl + "/profiles/vendors");
  }

  updateActiveStatus(id: number, isactive: number): Observable<any> {
    return this.http.put(this.baseUrl + `/profiles/status/${id}`, { isactive });
  }

  updateVendor(id: number, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/profiles/update-vendor/${id}`, data);
  }

  registerChef(formData: any): Observable<any> {
    // Assuming /addUser handles registration as provided in the backend snippet
    return this.http.post(`${this.baseUrl}/addUser`, formData);
  }

  updateChefProfile(id: number, chefData: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/profiles/update-chef/${id}`, chefData);
  }

  deleteChef(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/profiles/delete-chef/${id}`);
  }

  getPaymentHistory(userId?: number): Observable<any> {
    let url = `${this.baseUrl}/payments/history`;
    if (userId) {
      url += `?userId=${userId}`;
    }
    return this.http.get(url);
  }

  // MENU CATEGORY API
  getMenuCategories(): Observable<any> {
    return this.http.get(`${this.baseUrl}/menu-categories`);
  }

  createMenuCategory(formData: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/menu-categories/create`, formData);
  }

  updateMenuCategory(id: any, formData: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/menu-categories/update/${id}`, formData);
  }

  deleteMenuCategory(id: any): Observable<any> {
    return this.http.delete(`${this.baseUrl}/menu-categories/delete/${id}`);
  }

  // MENU SUBCATEGORY API
  getMenuSubcategories(): Observable<any> {
    return this.http.get(`${this.baseUrl}/menu-subcategories`);
  }

  getMenuSubcategoriesByCategory(categoryId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/menu-subcategories/category/${categoryId}`);
  }

  createMenuSubcategory(formData: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/menu-subcategories/create`, formData);
  }

  updateMenuSubcategory(id: any, formData: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/menu-subcategories/update/${id}`, formData);
  }

  deleteMenuSubcategory(id: any): Observable<any> {
    return this.http.delete(`${this.baseUrl}/menu-subcategories/delete/${id}`);
  }

  // ---- Meal plans (meal slots + combos for multi-day event menus) ----

  getMealPlanAdmin(): Observable<any> {
    return this.http.get(`${this.baseUrl}/meal-plans/admin`);
  }

  createMealSlot(body: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/meal-plans/slots`, body);
  }

  updateMealSlot(id: any, body: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/meal-plans/slots/${id}`, body);
  }

  setMealSlotCourses(id: any, courseIds: number[]): Observable<any> {
    return this.http.patch(`${this.baseUrl}/meal-plans/slots/${id}/courses`, { course_ids: courseIds });
  }

  setMealSlotStatus(id: any, status: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/meal-plans/slots/${id}/status`, { status });
  }

  saveMealSlotOrder(ids: number[]): Observable<any> {
    return this.http.put(`${this.baseUrl}/meal-plans/slots-order`, { ids });
  }

  deleteMealSlot(id: any): Observable<any> {
    return this.http.delete(`${this.baseUrl}/meal-plans/slots/${id}`);
  }

  createMealCombo(body: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/meal-plans/combos`, body);
  }

  updateMealCombo(id: any, body: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/meal-plans/combos/${id}`, body);
  }

  setMealComboStatus(id: any, status: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/meal-plans/combos/${id}/status`, { status });
  }

  deleteMealCombo(id: any): Observable<any> {
    return this.http.delete(`${this.baseUrl}/meal-plans/combos/${id}`);
  }

  getBookingMealPlan(bookingId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/meal-plans/booking/${bookingId}`);
  }

  // VENDOR SERVICE & ITEM MANAGEMENT
  getServiceItemsByService(serviceId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/customer/service-items/${serviceId}`);
  }

  getVendorSetup(vendorId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/vendors/my-setup/${vendorId}`);
  }

  syncVendorServices(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/vendors/services/sync`, payload);
  }

  syncVendorItems(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/vendors/items/sync`, payload);
  }

  getVendorServicesList(vendorId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/vendors/services/${vendorId}`);
  }

  /** Master items for a service (menu items for catering) with the vendor's picks and prices. */
  getVendorCatalog(vendorId: number, serviceId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/vendor-catalog/${vendorId}/services/${serviceId}`);
  }

  /** Replaces the vendor's picked items for a service. price_override null = platform price. */
  saveVendorCatalog(vendorId: number, serviceId: number, items: { item_id: number; price_override: number | null }[]): Observable<any> {
    return this.http.put(`${this.baseUrl}/vendor-catalog/${vendorId}/services/${serviceId}`, { items });
  }

  /** Every platform dish with the Bhagona cooking price and this chef's picks / own cooking prices. */
  getChefCatalog(chefId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/chef-catalog/${chefId}`);
  }

  /** Replaces the dishes a chef cooks. price_override null = Bhagona default cooking price. */
  saveChefCatalog(chefId: number, items: { item_id: number; price_override: number | null }[]): Observable<any> {
    return this.http.put(`${this.baseUrl}/chef-catalog/${chefId}`, { items });
  }

  getVendorServiceItemsMaster(vendorId: number, serviceId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/vendors/service-items/${vendorId}/${serviceId}`);
  }

  // --- NEW: PROFILE, BANNERS & REVIEWS ---

  getUserProfile(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/profiles/user/${id}`);
  }

  updateProfile(id: number, fd: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/profiles/user/${id}`, fd);
  }

  getBanners(vendorId?: number): Observable<any> {
    let url = `${this.baseUrl}/banners`;
    if (vendorId) url += `?vendor_id=${vendorId}`;
    return this.http.get(url);
  }

  // --- HOME PAGE HERO BANNERS (admin) ---
  getHeroBannersAll(): Observable<any> {
    return this.http.get(`${this.baseUrl}/hero-banners/all`);
  }

  createHeroBanner(fd: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/hero-banners`, fd);
  }

  updateHeroBanner(id: number, fd: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/hero-banners/${id}`, fd);
  }

  setHeroBannerStatus(id: number, isActive: number, actor: { actor_id: number; actor_role: number }): Observable<any> {
    return this.http.patch(`${this.baseUrl}/hero-banners/${id}/status`, { ...actor, is_active: isActive });
  }

  reorderHeroBanners(ids: number[], actor: { actor_id: number; actor_role: number }): Observable<any> {
    return this.http.put(`${this.baseUrl}/hero-banners/reorder`, { ...actor, ids });
  }

  deleteHeroBanner(id: number, actor: { actor_id: number; actor_role: number }): Observable<any> {
    return this.http.delete(`${this.baseUrl}/hero-banners/${id}`, { params: { ...actor } as any });
  }

  getVendorBanners(vendorId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/banners/vendor/${vendorId}`);
  }

  addBanner(fd: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/banners`, fd);
  }

  deleteBanner(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/banners/${id}`);
  }

  updateBanner(id: number, fd: FormData): Observable<any> {
    return this.http.put(`${this.baseUrl}/banners/${id}`, fd);
  }

  getVendorReviews(vendorId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/reviews/vendor/${vendorId}`);
  }

  // --- OFFERS MANAGEMENT ---
  getOffersByVendor(vendorId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/offers/vendor/${vendorId}`);
  }

  getActiveOffers(vendorId: number, serviceId?: number): Observable<any> {
    let url = `${this.baseUrl}/offers/active/${vendorId}`;
    if (serviceId) url += `?service_id=${serviceId}`;
    return this.http.get(url);
  }

  addOffer(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/offers`, data);
  }

  updateOffer(id: number, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/offers/${id}`, data);
  }

  deleteOffer(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/offers/${id}`);
  }

  // --- DISCOUNT RULES (guest count / bill amount) ---
  getDiscounts(actor: { actor_id: number; actor_role: number }): Observable<any> {
    return this.http.get(`${this.baseUrl}/discounts`, { params: actor as any });
  }

  createDiscount(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/discounts`, data);
  }

  updateDiscount(id: number, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/discounts/${id}`, data);
  }

  setDiscountStatus(id: number, isActive: number, actor: { actor_id: number; actor_role: number }): Observable<any> {
    return this.http.patch(`${this.baseUrl}/discounts/${id}/status`, { ...actor, is_active: isActive });
  }

  deleteDiscount(id: number, actor: { actor_id: number; actor_role: number }): Observable<any> {
    return this.http.delete(`${this.baseUrl}/discounts/${id}`, { params: actor as any });
  }

  // --- ORDER MANAGEMENT ---
  getOrders(userId?: number, role?: number): Observable<any> {
    let url = `${this.baseUrl}/orders`;
    if (userId && role) {
      url += `?userId=${userId}&role=${role}`;
    }
    return this.http.get(url);
  }

  getOrderDetail(bookingId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/bookings/${bookingId}`);
  }

  updateOrderStatus(orderId: number, statusData: any): Observable<any> {
    return this.http.patch(`${this.baseUrl}/orders/${orderId}/status`, statusData);
  }

  // --- VENDOR BANK ACCOUNTS ---
  getVendorAccounts(vendorId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/vendor-accounts/list/${vendorId}`);
  }

  addVendorAccount(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/vendor-accounts/add`, data);
  }

  updateVendorAccount(accountId: number, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/vendor-accounts/update/${accountId}`, data);
  }

  setDefaultAccount(accountId: number, vendorUserId: number): Observable<any> {
    return this.http.put(`${this.baseUrl}/vendor-accounts/set-default/${accountId}`, { vendor_user_id: vendorUserId });
  }

  deleteVendorAccount(accountId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/vendor-accounts/delete/${accountId}`);
  }

  // --- PAYOUT MANAGEMENT ---
  getPendingPayouts(): Observable<any> {
    return this.http.get(`${this.baseUrl}/orders/payouts/pending`);
  }

  confirmPayout(orderId: number, data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/orders/payouts/confirm/${orderId}`, data);
  }
  
  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.baseUrl}/dashboard/stats`);
  }

  // --- ORDER COMPLETION PROOFS ---
  getOrderProofs(orderId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/order-proofs/${orderId}`);
  }

  uploadOrderProofs(orderId: string, formData: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/order-proofs/${orderId}/upload`, formData);
  }

  deleteOrderProof(orderId: string, proofId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/order-proofs/${orderId}/${proofId}`);
  }

  getOrderProofCount(orderId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/order-proofs/${orderId}/count`);
  }

  // --- SUBSCRIPTION PLANS (sends the login token: plans and payments need a verified user) ---
  private authOptions(params?: any) {
    const token = localStorage.getItem('token') || '';
    return { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }), params };
  }

  // Admin
  getSubscriptionPlansAdmin(): Observable<any> {
    return this.http.get(`${this.baseUrl}/subscriptions/admin/plans`, this.authOptions());
  }

  createSubscriptionPlan(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/subscriptions/admin/plans`, data, this.authOptions());
  }

  updateSubscriptionPlan(id: number, data: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/subscriptions/admin/plans/${id}`, data, this.authOptions());
  }

  setSubscriptionPlanStatus(id: number, isActive: number): Observable<any> {
    return this.http.patch(`${this.baseUrl}/subscriptions/admin/plans/${id}/status`, { is_active: isActive }, this.authOptions());
  }

  deleteSubscriptionPlan(id: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/subscriptions/admin/plans/${id}`, this.authOptions());
  }

  getPartnerSubscriptions(role?: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/subscriptions/admin/partners`, this.authOptions(role ? { role } : undefined));
  }

  assignPartnerPlan(userId: number, data: { plan_id: number; note?: string }): Observable<any> {
    return this.http.put(`${this.baseUrl}/subscriptions/admin/partners/${userId}`, data, this.authOptions());
  }

  getPartnerSubscriptionHistory(userId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/subscriptions/admin/partners/${userId}/history`, this.authOptions());
  }

  getSubscriptionPayments(): Observable<any> {
    return this.http.get(`${this.baseUrl}/subscriptions/admin/payments`, this.authOptions());
  }

  // Chef / vendor
  getMySubscription(): Observable<any> {
    return this.http.get(`${this.baseUrl}/subscriptions/me`, this.authOptions());
  }

  createMySubscriptionOrder(planId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/subscriptions/me/order`, { plan_id: planId }, this.authOptions());
  }

  verifyMySubscriptionPayment(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/subscriptions/me/verify`, data, this.authOptions());
  }

  switchToFreePlan(planId: number): Observable<any> {
    return this.http.post(`${this.baseUrl}/subscriptions/me/switch-free`, { plan_id: planId }, this.authOptions());
  }

}
