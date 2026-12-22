import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { ToastrService } from 'ngx-toastr';
import { SidemenuComponent } from '../sidemenu/sidemenu.component';
import { HeaderComponent } from '../header/header.component';

interface ChefDish {
  item_id: number;
  name: string;
  description?: string;
  category_name: string;
  display_url?: string | null;
  /** Bhagona default cooking price per person (null = not set by Bhagona). */
  base_price: number | null;
  is_selected: number;
  /** What the chef typed; null/'' = use the Bhagona default. */
  priceInput: number | string | null;
}

const MAX_PRICE = 1000000;

/**
 * Chef > My Menu & Prices
 * Same flow as a catering vendor's "Items & Prices": the chef picks the dishes they cook from
 * the Bhagona menu and can change the cooking price per person for each one.
 */
@Component({
  selector: 'app-chef-menu',
  standalone: true,
  imports: [CommonModule, FormsModule, SidemenuComponent, HeaderComponent],
  templateUrl: './chef-menu.component.html'
})
export class ChefMenuComponent implements OnInit {
  chefId: number | null = null;
  isChef = false;

  items: ChefDish[] = [];
  categories: string[] = [];
  loading = false;
  saving = false;
  search = '';
  categoryFilter = 'all';
  view: 'all' | 'selected' = 'all';
  errors: Record<number, string> = {};
  bulkPercent: number | null = null;
  private initialSnapshot = '';

  constructor(private apiService: ApiService, private toastr: ToastrService) { }

  ngOnInit() {
    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      this.chefId = user?.id ? Number(user.id) : null;
      this.isChef = Number(user?.role) === 2;
    } catch {
      this.chefId = null;
    }
    if (this.chefId && this.isChef) this.load();
  }

  // ── Data ─────────────────────────────────────────────────────────────────
  load() {
    if (!this.chefId) return;
    this.loading = true;
    this.apiService.getChefCatalog(this.chefId).subscribe({
      next: (res: any) => {
        this.items = (res?.data?.items || []).map((i: any) => ({
          item_id: Number(i.item_id),
          name: i.name,
          description: i.description,
          category_name: i.category_name || 'Other',
          display_url: this.apiService.getImageUrl(i.display_url || i.image_url),
          base_price: i.base_price === null || i.base_price === undefined ? null : Number(i.base_price),
          is_selected: Number(i.is_selected) ? 1 : 0,
          priceInput: i.price_override !== null && i.price_override !== undefined ? Number(i.price_override) : null
        }));
        this.categories = [...new Set(this.items.map(i => i.category_name))];
        this.errors = {};
        this.initialSnapshot = this.snapshot();
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.toastr.error(err?.error?.message || 'Could not load the menu');
      }
    });
  }

  trackItem(_: number, item: ChefDish) {
    return item.item_id;
  }

  // ── Filtering ────────────────────────────────────────────────────────────
  get filteredItems(): ChefDish[] {
    const q = this.search.toLowerCase().trim();
    return this.items.filter(i =>
      (!q || i.name.toLowerCase().includes(q) || i.category_name.toLowerCase().includes(q)) &&
      (this.categoryFilter === 'all' || i.category_name === this.categoryFilter) &&
      (this.view === 'all' || i.is_selected)
    );
  }

  selectedInCategory(cat: string): number {
    return this.items.filter(i => i.is_selected && i.category_name === cat).length;
  }

  get allVisibleSelected(): boolean {
    const v = this.filteredItems;
    return v.length > 0 && v.every(i => i.is_selected);
  }

  // ── Selection & prices ───────────────────────────────────────────────────
  toggleItem(item: ChefDish) {
    item.is_selected = item.is_selected ? 0 : 1;
    if (!item.is_selected) delete this.errors[item.item_id];
    else this.validateItem(item);
  }

  toggleAllVisible() {
    const target = this.allVisibleSelected ? 0 : 1;
    this.filteredItems.forEach(i => {
      i.is_selected = target;
      if (target) this.validateItem(i); else delete this.errors[i.item_id];
    });
  }

  hasOwnPrice(item: ChefDish): boolean {
    return item.priceInput !== null && item.priceInput !== '' && Number(item.priceInput) !== item.base_price;
  }

  /** Price the customer is charged per person for this dish (own price, else Bhagona default). */
  effectivePrice(item: ChefDish): number | null {
    if (this.hasOwnPrice(item) && !this.errors[item.item_id]) return Number(item.priceInput);
    return item.base_price;
  }

  priceChange(item: ChefDish): number | null {
    if (!this.hasOwnPrice(item) || this.errors[item.item_id] || !item.base_price) return null;
    return Math.round(((Number(item.priceInput) - item.base_price) / item.base_price) * 1000) / 10;
  }

  onPriceChange(item: ChefDish) {
    if (item.priceInput !== null && item.priceInput !== '') item.is_selected = 1;
    this.validateItem(item);
  }

  resetPrice(item: ChefDish) {
    item.priceInput = null;
    this.validateItem(item);
  }

  validateItem(item: ChefDish): boolean {
    delete this.errors[item.item_id];
    if (!item.is_selected) return true;
    const empty = item.priceInput === null || item.priceInput === '';
    if (empty) {
      if (!(item.base_price && item.base_price > 0)) this.errors[item.item_id] = 'No Bhagona default: enter your price';
      return !this.errors[item.item_id];
    }
    const n = Number(item.priceInput);
    if (!Number.isFinite(n) || n < 1) this.errors[item.item_id] = 'Enter at least ₹1';
    else if (n > MAX_PRICE) this.errors[item.item_id] = 'Max ₹10,00,000';
    else if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) this.errors[item.item_id] = 'Max 2 decimals';
    return !this.errors[item.item_id];
  }

  /** Raise / lower the cooking price of every selected (visible) dish by a % of the Bhagona default. */
  applyBulkPercent() {
    const p = Number(this.bulkPercent);
    if (!Number.isFinite(p) || p === 0) {
      this.toastr.warning('Enter a percentage, e.g. 10 to increase or -10 to decrease');
      return;
    }
    if (p <= -100 || p > 500) {
      this.toastr.warning('Percentage must be between -99 and 500');
      return;
    }
    const targets = this.filteredItems.filter(i => i.is_selected && i.base_price);
    if (!targets.length) {
      this.toastr.warning('Select dishes that have a Bhagona default price first');
      return;
    }
    targets.forEach(i => {
      i.priceInput = Math.max(Math.round((i.base_price as number) * (1 + p / 100) * 100) / 100, 1);
      this.validateItem(i);
    });
    this.toastr.success(`${p > 0 ? 'Increased' : 'Decreased'} ${targets.length} price${targets.length === 1 ? '' : 's'} by ${Math.abs(p)}%`);
  }

  resetAllPrices() {
    this.items.forEach(i => { i.priceInput = null; this.validateItem(i); });
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  get selectedCount(): number {
    return this.items.filter(i => i.is_selected).length;
  }

  get ownPriceCount(): number {
    return this.items.filter(i => i.is_selected && this.hasOwnPrice(i)).length;
  }

  get errorCount(): number {
    return Object.keys(this.errors).length;
  }

  /** Average cooking price per person per dish across the selected dishes. */
  get averagePrice(): number {
    const prices = this.items.filter(i => i.is_selected).map(i => this.effectivePrice(i) || 0).filter(p => p > 0);
    return prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
  }

  get isDirty(): boolean {
    return this.snapshot() !== this.initialSnapshot;
  }

  private snapshot(): string {
    return JSON.stringify(this.items.filter(i => i.is_selected).map(i => [i.item_id, this.hasOwnPrice(i) ? Number(i.priceInput) : null]));
  }

  // ── Save ─────────────────────────────────────────────────────────────────
  save() {
    if (!this.chefId || this.saving) return;
    const selected = this.items.filter(i => i.is_selected);
    selected.forEach(i => this.validateItem(i));
    if (this.errorCount) {
      this.view = 'selected';
      this.categoryFilter = 'all';
      this.toastr.warning(`Fix ${this.errorCount} price${this.errorCount === 1 ? '' : 's'} before saving`);
      return;
    }

    const payload = selected.map(i => ({
      item_id: i.item_id,
      price_override: this.hasOwnPrice(i) ? Number(i.priceInput) : null
    }));

    this.saving = true;
    this.apiService.saveChefCatalog(this.chefId, payload).subscribe({
      next: (res: any) => {
        this.saving = false;
        this.toastr.success(res?.message || 'Menu saved');
        this.initialSnapshot = this.snapshot();
      },
      error: (err) => {
        this.saving = false;
        const serverErrors = err?.error?.errors;
        if (serverErrors) {
          Object.keys(serverErrors).forEach(k => this.errors[Number(k)] = serverErrors[k]);
          this.view = 'selected';
        }
        this.toastr.error(err?.error?.message || 'Could not save your menu');
      }
    });
  }

  discard() {
    if (this.saving || !this.isDirty) return;
    if (confirm('Discard your unsaved changes?')) this.load();
  }
}
