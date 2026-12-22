import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { SidemenuComponent } from '../sidemenu/sidemenu.component';
import { HeaderComponent } from '../header/header.component';
import { PagerComponent } from '../pager/pager.component';
import {
  PLAN_THEMES, BILLING_PERIODS, planTheme, periodLabel, audienceLabel, inr, daysLeft, SOURCE_LABELS, STATUS_LABELS
} from '../../services/subscription-ui';

type Tab = 'plans' | 'partners' | 'payments';
type Audience = 'both' | 'chef' | 'vendor';

interface PlanForm {
  id: number | null;
  name: string;
  tagline: string;
  applies_to: Audience;
  isFree: boolean;
  price: number | null;
  duration_months: number | null;
  customMonths: number | null;
  useCustom: boolean;
  priority: number | null;
  features: string[];
  theme: string;
  is_popular: number;
  is_active: number;
}

@Component({
  selector: 'app-subscription-plans',
  standalone: true,
  imports: [CommonModule, FormsModule, SidemenuComponent, HeaderComponent, PagerComponent],
  templateUrl: './subscription-plans.component.html',
  styleUrl: './subscription-plans.component.scss'
})
export class SubscriptionPlansComponent implements OnInit {
  readonly themes = PLAN_THEMES;
  readonly periods = BILLING_PERIODS;
  readonly planTheme = planTheme;
  readonly periodLabel = periodLabel;
  readonly audienceLabel = audienceLabel;
  readonly inr = inr;
  readonly daysLeft = daysLeft;
  readonly sourceLabels = SOURCE_LABELS;
  readonly statusLabels = STATUS_LABELS;

  tab: Tab = 'plans';

  // Plans
  plans: any[] = [];
  loadingPlans = false;
  togglingId: number | null = null;

  // Plan modal
  showModal = false;
  isEdit = false;
  form: PlanForm = this.emptyForm();
  newFeature = '';
  errors: Record<string, string> = {};
  submitted = false;
  saving = false;

  deleteTarget: any = null;
  deleting = false;

  // Partners
  partners: any[] = [];
  loadingPartners = false;
  partnersLoaded = false;
  partnerRole: 0 | 2 | 3 = 0;
  partnerPlan: number | 'none' | 0 = 0;
  partnerSearch = '';
  partnerPage = 1;
  readonly pageSize = 10;

  // Change plan modal
  assignTarget: any = null;
  assignPlanId: number | null = null;
  assignNote = '';
  assigning = false;
  history: any[] = [];
  loadingHistory = false;

  // Payments
  payments: any[] = [];
  loadingPayments = false;
  paymentsLoaded = false;
  paymentSearch = '';
  paymentPage = 1;

  constructor(private api: ApiService, private toastr: ToastrService, private router: Router) { }

  ngOnInit() {
    this.loadPlans();
  }

  // ── Tabs ──────────────────────────────────────────────────────────────────
  setTab(tab: Tab) {
    this.tab = tab;
    if (tab === 'partners' && !this.partnersLoaded) this.loadPartners();
    if (tab === 'payments' && !this.paymentsLoaded) this.loadPayments();
  }

  // ── Errors ────────────────────────────────────────────────────────────────
  private fail(err: any, fallback: string) {
    if (err?.status === 401) {
      this.toastr.error('Your session has expired. Please log in again.');
      localStorage.clear();
      this.router.navigate(['/login']);
      return;
    }
    this.toastr.error(err?.error?.message || fallback);
  }

  // ── Plans ─────────────────────────────────────────────────────────────────
  loadPlans() {
    this.loadingPlans = true;
    this.api.getSubscriptionPlansAdmin().subscribe({
      next: (res: any) => {
        this.plans = res?.data || [];
        this.loadingPlans = false;
      },
      error: (err) => {
        this.loadingPlans = false;
        this.fail(err, 'Failed to load plans');
      }
    });
  }

  get livePlans() { return this.plans.filter(p => p.is_active); }
  get totalRevenue() { return this.plans.reduce((s, p) => s + (Number(p.revenue) || 0), 0); }
  get payingPartners() { return this.plans.filter(p => !p.is_free).reduce((s, p) => s + (p.active_subscribers || 0), 0); }
  get hasFreePlan() { return this.livePlans.some(p => p.is_free); }

  /** Partners on this plan; the free plan also counts partners with no paid plan (shown separately). */
  priceLabel(p: { price: any; is_free?: boolean }) {
    return Number(p.price) > 0 ? inr(p.price) : 'Free';
  }

  toggleStatus(p: any) {
    this.togglingId = p.id;
    this.api.setSubscriptionPlanStatus(p.id, p.is_active ? 0 : 1).subscribe({
      next: (res: any) => {
        this.togglingId = null;
        this.toastr.success(res?.message || 'Updated');
        this.loadPlans();
      },
      error: (err) => {
        this.togglingId = null;
        this.fail(err, 'Could not update the plan');
      }
    });
  }

  askDelete(p: any) { this.deleteTarget = p; }
  cancelDelete() { if (!this.deleting) this.deleteTarget = null; }

  confirmDelete() {
    if (!this.deleteTarget) return;
    this.deleting = true;
    this.api.deleteSubscriptionPlan(this.deleteTarget.id).subscribe({
      next: (res: any) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toastr.success(res?.message || 'Plan deleted');
        this.loadPlans();
      },
      error: (err) => {
        this.deleting = false;
        this.fail(err, 'Could not delete the plan');
      }
    });
  }

  // ── Plan modal ────────────────────────────────────────────────────────────
  emptyForm(): PlanForm {
    return {
      id: null, name: '', tagline: '', applies_to: 'both', isFree: false, price: null,
      duration_months: 1, customMonths: null, useCustom: false, priority: null,
      features: [], theme: 'orange', is_popular: 0, is_active: 1,
    };
  }

  openAddModal() {
    this.isEdit = false;
    this.form = this.emptyForm();
    // Suggest a rank above the current top plan so a new tier lands on top.
    const top = this.plans.reduce((m, p) => Math.max(m, Number(p.priority) || 0), 0);
    this.form.priority = this.plans.length ? top + 10 : 0;
    if (!this.plans.length) { this.form.isFree = true; this.form.price = 0; this.form.duration_months = null; this.form.theme = 'slate'; }
    this.resetModalState();
  }

  openEditModal(p: any) {
    this.isEdit = true;
    const preset = BILLING_PERIODS.some(b => b.months === p.duration_months);
    this.form = {
      id: p.id, name: p.name, tagline: p.tagline || '', applies_to: p.applies_to, isFree: !!p.is_free,
      price: Number(p.price), duration_months: preset ? p.duration_months : null,
      customMonths: preset ? null : p.duration_months, useCustom: !preset,
      priority: Number(p.priority) || 0, features: [...(p.features || [])], theme: p.theme,
      is_popular: p.is_popular ? 1 : 0, is_active: p.is_active ? 1 : 0,
    };
    this.resetModalState();
  }

  private resetModalState() {
    this.newFeature = '';
    this.errors = {};
    this.submitted = false;
    this.showModal = true;
  }

  closeModal() {
    if (!this.saving) this.showModal = false;
  }

  setFree(isFree: boolean) {
    this.form.isFree = isFree;
    if (isFree) {
      this.form.price = 0;
      this.form.duration_months = null;
      this.form.useCustom = false;
    } else {
      if (!this.form.price) this.form.price = null;
      if (this.form.duration_months === null && !this.form.useCustom) this.form.duration_months = 1;
    }
    this.revalidate();
  }

  setPeriod(months: number | null) {
    this.form.useCustom = false;
    this.form.duration_months = months;
    this.revalidate();
  }

  useCustomPeriod() {
    this.form.useCustom = true;
    this.form.customMonths = this.form.customMonths || 2;
    this.revalidate();
  }

  get effectiveMonths(): number | null {
    return this.form.useCustom ? (Number(this.form.customMonths) || null) : this.form.duration_months;
  }

  addFeature() {
    const f = this.newFeature.trim();
    if (!f) return;
    if (this.form.features.length >= 20) { this.errors['features'] = 'Add at most 20 features.'; return; }
    if (this.form.features.some(x => x.toLowerCase() === f.toLowerCase())) { this.newFeature = ''; return; }
    this.form.features = [...this.form.features, f.slice(0, 120)];
    this.newFeature = '';
    this.revalidate();
  }

  removeFeature(i: number) {
    this.form.features = this.form.features.filter((_, idx) => idx !== i);
    this.revalidate();
  }

  moveFeature(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= this.form.features.length) return;
    const list = [...this.form.features];
    [list[i], list[j]] = [list[j], list[i]];
    this.form.features = list;
  }

  onFeatureKey(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addFeature();
    }
  }

  /** Other plans with the same listing rank (they would tie in customer listings). */
  get rankClash(): any[] {
    const r = Number(this.form.priority);
    return this.plans.filter(p => p.id !== this.form.id && Number(p.priority) === r);
  }

  get previewPlan() {
    return {
      name: this.form.name || 'Plan name',
      tagline: this.form.tagline,
      price: this.form.isFree ? 0 : (Number(this.form.price) || 0),
      is_free: this.form.isFree,
      duration_months: this.effectiveMonths,
      features: this.form.features,
      theme: this.form.theme,
      is_popular: this.form.is_popular,
      applies_to: this.form.applies_to,
    };
  }

  /** Where this plan will sit in customer listings among the live plans. */
  get rankPreview(): string {
    const r = Number(this.form.priority) || 0;
    const others = this.livePlans.filter(p => p.id !== this.form.id);
    const above = others.filter(p => Number(p.priority) > r).length;
    if (!others.length) return 'Only plan';
    if (above === 0) return 'Listed first';
    return `Listed after ${above} plan${above > 1 ? 's' : ''}`;
  }

  revalidate() {
    if (this.submitted) this.errors = this.validate();
  }

  validate(): Record<string, string> {
    const e: Record<string, string> = {};
    const f = this.form;
    if (!f.name.trim()) e['name'] = 'Plan name is required.';
    else if (f.name.trim().length > 60) e['name'] = 'Keep the name under 60 characters.';
    else if (this.plans.some(p => p.id !== f.id && p.name.trim().toLowerCase() === f.name.trim().toLowerCase()
      && (p.applies_to === 'both' || f.applies_to === 'both' || p.applies_to === f.applies_to))) {
      e['name'] = 'A plan with this name already exists.';
    }
    if (f.tagline.length > 160) e['tagline'] = 'Keep the tagline under 160 characters.';
    if (!f.isFree) {
      const price = Number(f.price);
      if (f.price === null || !Number.isFinite(price) || price < 1) e['price'] = 'Enter a price of at least ₹1, or make the plan free.';
      else if (price > 1000000) e['price'] = 'Price is too high.';
    }
    if (f.useCustom) {
      const m = Number(f.customMonths);
      if (!Number.isInteger(m) || m < 1 || m > 120) e['duration'] = 'Enter 1 to 120 months.';
    }
    const r = Number(f.priority);
    if (f.priority === null || !Number.isInteger(r) || r < 0 || r > 1000) e['priority'] = 'Enter a whole number from 0 to 1000.';
    return e;
  }

  savePlan() {
    this.submitted = true;
    this.errors = this.validate();
    if (Object.keys(this.errors).length) return;

    const f = this.form;
    const payload = {
      name: f.name.trim(),
      tagline: f.tagline.trim(),
      applies_to: f.applies_to,
      price: f.isFree ? 0 : Number(f.price),
      duration_months: f.isFree ? null : this.effectiveMonths,
      priority: Number(f.priority),
      features: f.features,
      theme: f.theme,
      is_popular: f.is_popular,
      is_active: f.is_active,
    };
    this.saving = true;
    const req = this.isEdit && f.id ? this.api.updateSubscriptionPlan(f.id, payload) : this.api.createSubscriptionPlan(payload);
    req.subscribe({
      next: (res: any) => {
        this.saving = false;
        this.showModal = false;
        this.toastr.success(res?.message || (this.isEdit ? 'Plan updated' : 'Plan created'));
        this.loadPlans();
        if (this.partnersLoaded) this.loadPartners();
      },
      error: (err) => {
        this.saving = false;
        if (err?.error?.errors) {
          const map: Record<string, string> = { ...err.error.errors };
          if (map['duration_months']) map['duration'] = map['duration_months'];
          this.errors = map;
        }
        this.fail(err, 'Could not save the plan');
      }
    });
  }

  // ── Partners ──────────────────────────────────────────────────────────────
  loadPartners() {
    this.loadingPartners = true;
    this.api.getPartnerSubscriptions().subscribe({
      next: (res: any) => {
        this.partners = res?.data || [];
        this.partnersLoaded = true;
        this.loadingPartners = false;
      },
      error: (err) => {
        this.loadingPartners = false;
        this.fail(err, 'Failed to load partners');
      }
    });
  }

  get filteredPartners(): any[] {
    const q = this.partnerSearch.trim().toLowerCase();
    return this.partners.filter(u => {
      if (this.partnerRole && u.role !== this.partnerRole) return false;
      if (this.partnerPlan === 'none' && u.subscription) return false;
      if (typeof this.partnerPlan === 'number' && this.partnerPlan && u.subscription?.plan_id !== this.partnerPlan) return false;
      if (!q) return true;
      return [u.name, u.businessname, u.email, u.mobile].some(v => String(v || '').toLowerCase().includes(q));
    });
  }

  get partnerTotalPages() { return Math.max(Math.ceil(this.filteredPartners.length / this.pageSize), 1); }
  get pagedPartners() {
    const page = Math.min(this.partnerPage, this.partnerTotalPages);
    return this.filteredPartners.slice((page - 1) * this.pageSize, page * this.pageSize);
  }

  partnerCount(role: 0 | 2 | 3) {
    return role ? this.partners.filter(u => u.role === role).length : this.partners.length;
  }

  onPartnerFilter() { this.partnerPage = 1; }

  approvalLabel(u: any): { label: string; cls: string } {
    const s = Number(u.isapproved);
    if (s === 1) return { label: 'Approved', cls: 'bg-green-50 text-green-600' };
    if (s === 2) return { label: 'Rejected', cls: 'bg-red-50 text-red-500' };
    return { label: 'Pending', cls: 'bg-amber-50 text-amber-600' };
  }

  expiryText(sub: any): string {
    if (!sub) return '—';
    if (!sub.end_date) return sub.is_fallback ? 'Default plan' : 'No expiry';
    const d = daysLeft(sub.end_date);
    if (d === null) return '—';
    return d < 0 ? 'Expired' : d === 0 ? 'Ends today' : `${d} day${d === 1 ? '' : 's'} left`;
  }

  plansForRole(role: number) {
    const key = role === 2 ? 'chef' : 'vendor';
    return this.plans.filter(p => p.applies_to === 'both' || p.applies_to === key);
  }

  openAssign(u: any) {
    this.assignTarget = u;
    this.assignPlanId = u.subscription?.is_fallback ? null : (u.subscription?.plan_id ?? null);
    this.assignNote = '';
    this.history = [];
    this.loadingHistory = true;
    this.api.getPartnerSubscriptionHistory(u.user_id).subscribe({
      next: (res: any) => { this.history = res?.data || []; this.loadingHistory = false; },
      error: () => { this.loadingHistory = false; }
    });
  }

  closeAssign() {
    if (!this.assigning) this.assignTarget = null;
  }

  confirmAssign() {
    if (!this.assignTarget || !this.assignPlanId) return;
    this.assigning = true;
    this.api.assignPartnerPlan(this.assignTarget.user_id, { plan_id: this.assignPlanId, note: this.assignNote.trim() }).subscribe({
      next: (res: any) => {
        this.assigning = false;
        this.assignTarget = null;
        this.toastr.success(res?.message || 'Plan updated');
        this.loadPartners();
        this.loadPlans();
      },
      error: (err) => {
        this.assigning = false;
        this.fail(err, 'Could not change the plan');
      }
    });
  }

  // ── Payments ──────────────────────────────────────────────────────────────
  loadPayments() {
    this.loadingPayments = true;
    this.api.getSubscriptionPayments().subscribe({
      next: (res: any) => {
        this.payments = res?.data || [];
        this.paymentsLoaded = true;
        this.loadingPayments = false;
      },
      error: (err) => {
        this.loadingPayments = false;
        this.fail(err, 'Failed to load payments');
      }
    });
  }

  get filteredPayments(): any[] {
    const q = this.paymentSearch.trim().toLowerCase();
    if (!q) return this.payments;
    return this.payments.filter(p =>
      [p.user_name, p.businessname, p.payer_name, p.email, p.plan_name, p.razorpay_payment_id].some(v => String(v || '').toLowerCase().includes(q)));
  }

  get paymentTotalPages() { return Math.max(Math.ceil(this.filteredPayments.length / this.pageSize), 1); }
  get pagedPayments() {
    const page = Math.min(this.paymentPage, this.paymentTotalPages);
    return this.filteredPayments.slice((page - 1) * this.pageSize, page * this.pageSize);
  }

  get paymentsTotal() { return this.filteredPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0); }

  purposeLabel(p: string) {
    return p === 'registration' ? 'Registration' : p === 'renewal' ? 'Renewal' : 'Upgrade';
  }
}
