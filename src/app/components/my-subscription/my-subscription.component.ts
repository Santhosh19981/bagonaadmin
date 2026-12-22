import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { SidemenuComponent } from '../sidemenu/sidemenu.component';
import { HeaderComponent } from '../header/header.component';
import { openRazorpayCheckout } from '../../services/razorpay-checkout';
import { planTheme, periodLabel, inr, daysLeft, SOURCE_LABELS, STATUS_LABELS } from '../../services/subscription-ui';

@Component({
  selector: 'app-my-subscription',
  standalone: true,
  imports: [CommonModule, SidemenuComponent, HeaderComponent],
  templateUrl: './my-subscription.component.html',
  styleUrl: './my-subscription.component.scss'
})
export class MySubscriptionComponent implements OnInit {
  readonly planTheme = planTheme;
  readonly periodLabel = periodLabel;
  readonly inr = inr;
  readonly sourceLabels = SOURCE_LABELS;
  readonly statusLabels = STATUS_LABELS;

  loading = true;
  loadError = false;
  current: any = null;
  plans: any[] = [];
  history: any[] = [];
  role: number | null = null;

  confirmPlan: any = null;
  busyPlanId: number | null = null;
  stage: 'order' | 'payment' | 'verifying' | null = null;

  constructor(private api: ApiService, private toastr: ToastrService, private router: Router) { }

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.loadError = false;
    this.api.getMySubscription().subscribe({
      next: (res: any) => {
        this.apply(res?.data);
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.loadError = true;
        this.handleError(err, 'Could not load your subscription');
      }
    });
  }

  private apply(data: any) {
    this.current = data?.current || null;
    this.plans = data?.plans || [];
    this.history = data?.history || [];
    this.role = data?.role ?? null;
    // Time-based values are computed once per load (recomputing per change detection flickers).
    this.days = daysLeft(this.current?.end_date);
    this.periodUsed = this.computePeriodUsed();
  }

  private handleError(err: any, fallback: string) {
    if (err?.status === 401) {
      this.toastr.error('Your session has expired. Please log in again.');
      localStorage.clear();
      this.router.navigate(['/login']);
      return;
    }
    this.toastr.error(err?.error?.message || err?.message || fallback);
  }

  // ── Current plan ──────────────────────────────────────────────────────────
  days: number | null = null;
  /** Share of the current period already used (0-100), for the progress bar. */
  periodUsed = 0;

  get expiringSoon(): boolean {
    const d = this.days;
    return d !== null && d >= 0 && d <= 7;
  }

  private computePeriodUsed(): number {
    const c = this.current;
    if (!c?.start_date || !c?.end_date) return 0;
    const start = new Date(c.start_date).getTime();
    const end = new Date(c.end_date).getTime();
    if (!(end > start)) return 100;
    return Math.min(Math.max(((Date.now() - start) / (end - start)) * 100, 0), 100);
  }

  get renewPlan(): any {
    return this.plans.find(p => p.action === 'renew') || null;
  }

  get hasUpgrade(): boolean {
    return this.plans.some(p => p.action === 'upgrade');
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  actionLabel(p: any): string {
    switch (p.action) {
      case 'current': return 'Current plan';
      case 'renew': return `Renew · ${inr(p.price)}`;
      case 'upgrade': return `Upgrade · ${inr(p.price)}`;
      case 'switch_free': return 'Switch to this plan';
      default: return 'Lower than your plan';
    }
  }

  canAct(p: any): boolean {
    return ['renew', 'upgrade', 'switch_free'].includes(p.action);
  }

  ask(p: any) {
    if (!this.canAct(p) || this.busyPlanId) return;
    this.confirmPlan = p;
  }

  closeConfirm() {
    if (!this.busyPlanId) this.confirmPlan = null;
  }

  /** What happens to dates when this plan is bought. */
  startNote(p: any): string {
    if (p.action === 'renew' && this.current?.end_date && (this.days ?? -1) >= 0) {
      return `Adds ${periodLabel(p.duration_months)} after your current period ends.`;
    }
    if (p.action === 'upgrade' && this.current?.is_paid) {
      return `Starts today and replaces ${this.current.name}. Unused time on ${this.current.name} isn't refunded.`;
    }
    return p.duration_months ? `Starts today for 1 ${periodLabel(p.duration_months)}.` : 'Starts today, no expiry.';
  }

  async proceed() {
    const p = this.confirmPlan;
    if (!p || this.busyPlanId) return;
    this.busyPlanId = p.id;

    try {
      if (p.action === 'switch_free') {
        this.stage = 'verifying';
        const res: any = await firstValueFrom(this.api.switchToFreePlan(p.id));
        this.apply(res?.data);
        this.toastr.success(res?.message || `You're now on ${p.name}`);
        this.confirmPlan = null;
        return;
      }

      this.stage = 'order';
      const order: any = await firstValueFrom(this.api.createMySubscriptionOrder(p.id));
      this.stage = 'payment';
      const payment = await openRazorpayCheckout(order, {
        description: `${p.name} plan · ${p.action === 'renew' ? 'Renewal' : 'Upgrade'}`,
        prefill: order.prefill
      });
      this.stage = 'verifying';
      const res: any = await firstValueFrom(this.api.verifyMySubscriptionPayment(payment));
      this.apply(res?.data);
      this.confirmPlan = null;
      this.toastr.success(`${res?.message || 'Plan updated'}. Customers now see you higher in listings.`, 'Payment successful');
    } catch (err: any) {
      if (err?.dismissed) {
        this.toastr.info('Payment cancelled. Your plan has not changed.');
      } else {
        this.handleError(err, 'Payment failed');
        // Reloading applies a payment the server already recorded as paid.
        if (this.stage === 'verifying') this.load();
      }
    } finally {
      this.busyPlanId = null;
      this.stage = null;
    }
  }
}
