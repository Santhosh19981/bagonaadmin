import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { SidemenuComponent } from '../sidemenu/sidemenu.component';
import { HeaderComponent } from '../header/header.component';
import { MiconComponent, SLOT_ICONS } from '../micon/micon.component';
import { ApiService } from '../../services/api.service';

interface Slot { id: number; name: string; short_name: string; icon: string; start_time: string | null; end_time: string | null; sort_order: number; status: string; course_ids: number[]; }
interface Combo { id: number; name: string; description: string | null; status: string; slot_ids: number[]; }
interface Course { id: number; name: string; status: string; image: string; }

/**
 * Meal Plans: admin setup for multi-day event bookings.
 *  - Meal slots (Tiffin, Lunch, Snacks, Dinner ...) and which dish groups each one offers.
 *  - Combos: ready-made sets of slots customers apply with one tap ("Tiffin + Lunch", "Only Snacks").
 */
@Component({
  selector: 'app-meal-plans',
  standalone: true,
  imports: [CommonModule, FormsModule, SidemenuComponent, HeaderComponent, MiconComponent],
  templateUrl: './meal-plans.component.html',
  styleUrl: './meal-plans.component.scss'
})
export class MealPlansComponent implements OnInit {
  readonly icons = SLOT_ICONS;
  tab: 'slots' | 'combos' = 'slots';
  loading = true;
  loadError = '';
  savingIds = new Set<string>();

  slots: Slot[] = [];
  combos: Combo[] = [];
  courses: Course[] = [];
  courseLabel = 'Menu Subcategories';
  search = '';
  failedImages = new Set<number>();

  // forms
  slotForm: { id: number | null; name: string; short_name: string; icon: string; start_time: string; end_time: string; status: string; course_ids: number[] } | null = null;
  comboForm: { id: number | null; name: string; description: string; status: string; slot_ids: number[] } | null = null;
  confirmDelete: { kind: 'slot' | 'combo'; id: number; name: string } | null = null;
  formSaving = false;

  constructor(private api: ApiService, private toastr: ToastrService) { }

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.loadError = '';
    this.api.getMealPlanAdmin().subscribe({
      next: (res: any) => {
        const d = res?.data || {};
        this.slots = d.slots || [];
        this.combos = d.combos || [];
        this.courses = (d.courses || []).map((c: Course) => ({ ...c, image: this.api.getImageUrl(c.image) || '' }));
        this.courseLabel = d.course_level === 'category' ? 'Menu Categories' : 'Menu Subcategories';
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.loadError = err?.error?.message || 'Could not load meal plans. Is the backend running?';
      }
    });
  }

  onSearch(q: string) { this.search = (q || '').toLowerCase().trim(); }
  get visibleSlots() { return this.search ? this.slots.filter(s => `${s.name} ${s.short_name}`.toLowerCase().includes(this.search)) : this.slots; }
  get visibleCombos() { return this.search ? this.combos.filter(c => `${c.name} ${c.description || ''}`.toLowerCase().includes(this.search)) : this.combos; }

  slot(id: number) { return this.slots.find(s => s.id === id); }
  course(id: number) { return this.courses.find(c => c.id === id); }
  get activeSlots() { return this.slots.filter(s => s.status === 'active').length; }
  get activeCombos() { return this.combos.filter(c => c.status === 'active').length; }
  timeLabel(s: { start_time: string | null; end_time: string | null }) {
    const f = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
    if (!s.start_time) return 'Any time';
    return s.end_time ? `${f(s.start_time)} – ${f(s.end_time)}` : f(s.start_time);
  }
  /** Customers only see a slot once it is active and offers at least one dish group. */
  slotLive(s: Slot) { return s.status === 'active' && s.course_ids.length > 0; }
  comboLive(c: Combo) { return c.status === 'active' && c.slot_ids.some(id => { const s = this.slot(id); return !!s && this.slotLive(s); }); }
  combosUsing(slotId: number) { return this.combos.filter(c => c.slot_ids.includes(slotId)); }

  private busy(key: string, on: boolean) { on ? this.savingIds.add(key) : this.savingIds.delete(key); }
  private fail(err: any, fallback: string) { this.toastr.error(err?.error?.message || fallback); }

  // ---------------------------------------------------------------- quick edits

  toggleCourse(s: Slot, courseId: number) {
    const before = [...s.course_ids];
    s.course_ids = before.includes(courseId) ? before.filter(x => x !== courseId) : [...before, courseId];
    this.busy('s' + s.id, true);
    this.api.setMealSlotCourses(s.id, s.course_ids).subscribe({
      next: () => this.busy('s' + s.id, false),
      error: (e) => { s.course_ids = before; this.busy('s' + s.id, false); this.fail(e, 'Could not save mapping'); }
    });
  }

  toggleSlotStatus(s: Slot) {
    const next = s.status === 'active' ? 'inactive' : 'active';
    this.api.setMealSlotStatus(s.id, next).subscribe({
      next: () => { s.status = next; this.toastr.success(`${s.short_name} is now ${next === 'active' ? 'visible to customers' : 'hidden'}`); },
      error: (e) => this.fail(e, 'Could not update status')
    });
  }

  moveSlot(index: number, dir: -1 | 1) {
    const j = index + dir;
    if (this.search || j < 0 || j >= this.slots.length) return;
    [this.slots[index], this.slots[j]] = [this.slots[j], this.slots[index]];
    this.api.saveMealSlotOrder(this.slots.map(s => s.id)).subscribe({
      error: (e) => { this.fail(e, 'Could not save order'); this.load(); }
    });
  }

  toggleComboSlot(c: Combo, slotId: number) {
    const before = [...c.slot_ids];
    const next = before.includes(slotId) ? before.filter(x => x !== slotId) : [...before, slotId];
    if (!next.length) { this.toastr.warning('A combo needs at least one meal slot'); return; }
    c.slot_ids = this.slots.map(s => s.id).filter(id => next.includes(id));
    this.busy('c' + c.id, true);
    this.api.updateMealCombo(c.id, { name: c.name, description: c.description, status: c.status, slot_ids: c.slot_ids }).subscribe({
      next: () => this.busy('c' + c.id, false),
      error: (e) => { c.slot_ids = before; this.busy('c' + c.id, false); this.fail(e, 'Could not update combo'); }
    });
  }

  toggleComboStatus(c: Combo) {
    const next = c.status === 'active' ? 'inactive' : 'active';
    this.api.setMealComboStatus(c.id, next).subscribe({
      next: () => { c.status = next; this.toastr.success(`${c.name} is now ${next === 'active' ? 'visible to customers' : 'hidden'}`); },
      error: (e) => this.fail(e, 'Could not update status')
    });
  }

  // ---------------------------------------------------------------- slot form

  openSlotForm(s?: Slot) {
    this.slotForm = s
      ? { id: s.id, name: s.name, short_name: s.short_name, icon: s.icon || 'sun', start_time: s.start_time || '', end_time: s.end_time || '', status: s.status, course_ids: [...s.course_ids] }
      : { id: null, name: '', short_name: '', icon: 'sun', start_time: '', end_time: '', status: 'active', course_ids: [] };
  }
  toggleFormCourse(id: number) {
    const f = this.slotForm!;
    f.course_ids = f.course_ids.includes(id) ? f.course_ids.filter(x => x !== id) : [...f.course_ids, id];
  }
  allFormCourses(on: boolean) { if (this.slotForm) this.slotForm.course_ids = on ? this.courses.map(c => c.id) : []; }

  saveSlot() {
    const f = this.slotForm;
    if (!f) return;
    if (!f.name.trim()) { this.toastr.warning('Enter a slot name'); return; }
    if (f.start_time && f.end_time && f.end_time <= f.start_time) { this.toastr.warning('End time must be after start time'); return; }
    const body = { ...f, name: f.name.trim(), short_name: f.short_name.trim() || f.name.trim().split(/[\s/]+/)[0] };
    this.formSaving = true;
    const req = f.id ? this.api.updateMealSlot(f.id, body) : this.api.createMealSlot(body);
    req.subscribe({
      next: () => {
        this.formSaving = false;
        this.toastr.success(f.id ? 'Meal slot updated' : 'Meal slot created');
        if (!f.course_ids.length) this.toastr.info(`Map at least one of the ${this.courseLabel.toLowerCase()} so customers can see this slot`);
        this.slotForm = null;
        this.load();
      },
      error: (e) => { this.formSaving = false; this.fail(e, 'Could not save meal slot'); }
    });
  }

  // ---------------------------------------------------------------- combo form

  openComboForm(c?: Combo) {
    this.comboForm = c
      ? { id: c.id, name: c.name, description: c.description || '', status: c.status, slot_ids: [...c.slot_ids] }
      : { id: null, name: '', description: '', status: 'active', slot_ids: [] };
  }
  toggleFormSlot(id: number) {
    const f = this.comboForm!;
    f.slot_ids = f.slot_ids.includes(id) ? f.slot_ids.filter(x => x !== id) : this.slots.map(s => s.id).filter(x => x === id || f.slot_ids.includes(x));
  }
  /** Suggest a name from the picked slots while the admin has not typed one. */
  get suggestedComboName() {
    const f = this.comboForm;
    if (!f) return '';
    const names = f.slot_ids.map(id => this.slot(id)?.short_name).filter(Boolean);
    return names.length === 1 ? `Only ${names[0]}` : names.length === this.slots.length && names.length > 2 ? 'Full Day' : names.join(' + ');
  }

  saveCombo() {
    const f = this.comboForm;
    if (!f) return;
    const name = f.name.trim() || this.suggestedComboName;
    if (!name) { this.toastr.warning('Enter a combo name'); return; }
    if (!f.slot_ids.length) { this.toastr.warning('Pick at least one meal slot'); return; }
    this.formSaving = true;
    const body = { name, description: f.description.trim() || null, status: f.status, slot_ids: f.slot_ids };
    const req = f.id ? this.api.updateMealCombo(f.id, body) : this.api.createMealCombo(body);
    req.subscribe({
      next: () => { this.formSaving = false; this.toastr.success(f.id ? 'Combo updated' : 'Combo created'); this.comboForm = null; this.load(); },
      error: (e) => { this.formSaving = false; this.fail(e, 'Could not save combo'); }
    });
  }

  // ---------------------------------------------------------------- delete

  askDelete(kind: 'slot' | 'combo', id: number, name: string) { this.confirmDelete = { kind, id, name }; }
  doDelete() {
    const d = this.confirmDelete;
    if (!d) return;
    const req = d.kind === 'slot' ? this.api.deleteMealSlot(d.id) : this.api.deleteMealCombo(d.id);
    req.subscribe({
      next: () => { this.toastr.success(`${d.name} deleted`); this.confirmDelete = null; this.load(); },
      error: (e) => this.fail(e, 'Could not delete')
    });
  }

  @HostListener('document:keydown.escape')
  closeAll() { this.slotForm = null; this.comboForm = null; this.confirmDelete = null; }
}
