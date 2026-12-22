import { Component, Directive, ElementRef, Input, OnDestroy, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { SidemenuComponent } from '../sidemenu/sidemenu.component';
import { HeaderComponent } from '../header/header.component';

/**
 * Scales a fixed-size stage (the home page slide at desktop size) down to the width of
 * its parent, so the admin preview looks exactly like the live slider.
 */
@Directive({ selector: '[hbFitStage]', standalone: true })
export class FitStageDirective implements AfterViewInit, OnDestroy {
  @Input('hbFitStage') stageWidth = 1280;
  @Input() stageHeight = 520;
  private observer?: ResizeObserver;

  constructor(private el: ElementRef<HTMLElement>) { }

  ngAfterViewInit() {
    const stage = this.el.nativeElement;
    const box = stage.parentElement;
    if (!box) return;
    const fit = () => {
      const scale = box.clientWidth / this.stageWidth;
      stage.style.transform = `scale(${scale})`;
      box.style.height = `${this.stageHeight * scale}px`;
    };
    fit();
    this.observer = new ResizeObserver(fit);
    this.observer.observe(box);
  }

  ngOnDestroy() {
    this.observer?.disconnect();
  }
}

interface Feature { icon: string; text: string; link: string; }

interface BannerForm {
  id: number | null;
  badge_text: string;
  title: string;
  highlight_text: string;
  description: string;
  feature_style: 'cards' | 'chips';
  features: Feature[];
  primary_cta_text: string;
  primary_cta_link: string;
  secondary_cta_text: string;
  secondary_cta_link: string;
  image_position: string;
  accent: string;
  display_order: number;
  is_active: boolean;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = /^image\/(png|jpe?g|webp|gif|avif)$/i;

@Component({
  selector: 'app-hero-banners',
  standalone: true,
  imports: [CommonModule, FormsModule, SidemenuComponent, HeaderComponent, FitStageDirective],
  templateUrl: './hero-banners.component.html',
  styleUrl: './hero-banners.component.scss'
})
export class HeroBannersComponent implements OnInit {
  actor: { actor_id: number; actor_role: number } | null = null;
  isAdmin = false;

  banners: any[] = [];
  loading = false;
  savingOrder = false;
  togglingId: number | null = null;

  // modal
  showModal = false;
  isEdit = false;
  submitting = false;
  submitted = false;
  form: BannerForm = this.emptyForm();
  errors: Record<string, string> = {};
  desktopFile: File | null = null;
  mobileFile: File | null = null;
  desktopPreview = '';
  mobilePreview = '';
  removeMobile = false;
  desktopWarning = '';
  previewMode: 'desktop' | 'mobile' = 'desktop';
  iconPickerFor: number | null = null;

  // delete
  deleteTarget: any = null;
  deleting = false;

  // drag & drop ordering
  dragIndex: number | null = null;
  dragOverIndex: number | null = null;

  readonly MAX_FEATURES = 10;
  readonly Math = Math;

  readonly accents = [
    { key: 'amber', label: 'Gold', dot: '#e87f2c', text: '#fcd34d', border: 'rgba(251,191,36,.4)', glow: 'rgba(245,158,11,.2)' },
    { key: 'orange', label: 'Saffron', dot: '#f59e0b', text: '#fdba74', border: 'rgba(251,146,60,.4)', glow: 'rgba(234,88,12,.2)' },
    { key: 'rose', label: 'Rose', dot: '#f43f5e', text: '#fda4af', border: 'rgba(251,113,133,.4)', glow: 'rgba(244,63,94,.2)' },
    { key: 'emerald', label: 'Emerald', dot: '#10b981', text: '#6ee7b7', border: 'rgba(52,211,153,.4)', glow: 'rgba(16,185,129,.2)' },
    { key: 'cyan', label: 'Sky', dot: '#06b6d4', text: '#67e8f9', border: 'rgba(34,211,238,.4)', glow: 'rgba(99,102,241,.2)' },
    { key: 'violet', label: 'Violet', dot: '#8b5cf6', text: '#c4b5fd', border: 'rgba(167,139,250,.4)', glow: 'rgba(139,92,246,.2)' },
  ];

  readonly positions = [
    { key: 'top', label: 'Top', css: 'center top' },
    { key: '15', label: 'Upper (15%)', css: 'center 15%' },
    { key: '20', label: 'Upper (20%)', css: 'center 20%' },
    { key: '30', label: 'Upper-middle (30%)', css: 'center 30%' },
    { key: 'center', label: 'Center', css: 'center' },
    { key: 'bottom', label: 'Bottom', css: 'center bottom' },
  ];

  readonly icons = [
    'bi-fire', 'bi-patch-check-fill', 'bi-shield-check', 'bi-people-fill', 'bi-star-fill', 'bi-stars',
    'bi-flower1', 'bi-flower2', 'bi-camera-reels-fill', 'bi-camera-fill', 'bi-building', 'bi-house-heart',
    'bi-brush-fill', 'bi-egg-fried', 'bi-basket3-fill', 'bi-cart-check-fill', 'bi-truck', 'bi-car-front-fill',
    'bi-bus-front-fill', 'bi-envelope-paper-heart-fill', 'bi-clock-history', 'bi-gift-fill', 'bi-heart-fill',
    'bi-award-fill', 'bi-lightning-charge-fill', 'bi-geo-alt-fill', 'bi-calendar-heart', 'bi-cup-hot-fill',
    'bi-music-note-beamed', 'bi-balloon-heart-fill', 'bi-percent', 'bi-tag-fill', 'bi-hand-thumbs-up-fill', 'bi-gem',
  ];

  readonly sitePages = [
    { link: '/services', label: 'All services' },
    { link: '/events', label: 'Events' },
    { link: '/chef-selection', label: 'Book a chef' },
    { link: '/vendor-selection', label: 'Catering partners' },
    { link: '/home', label: 'Home' },
  ];

  constructor(private api: ApiService, private toastr: ToastrService) { }

  ngOnInit() {
    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      if (user?.id && user?.role) {
        this.actor = { actor_id: Number(user.id), actor_role: Number(user.role) };
        this.isAdmin = Number(user.role) === 4;
      }
    } catch {
      this.actor = null;
    }
    if (this.isAdmin) this.load();
  }

  // ------------------------------------------------------------------ list
  load() {
    this.loading = true;
    this.api.getHeroBannersAll().subscribe({
      next: (res: any) => {
        this.banners = res?.data || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastr.error('Could not load banners.');
      }
    });
  }

  get liveCount() { return this.banners.filter(b => b.is_active).length; }
  get hiddenCount() { return this.banners.length - this.liveCount; }

  /** Position of a banner among the live ones (what customers see), or null if hidden. */
  liveSlot(b: any): number | null {
    if (!b.is_active) return null;
    return this.banners.filter(x => x.is_active).indexOf(b) + 1;
  }

  img(path: string | null | undefined): string {
    return this.api.getImageUrl(path || null) || '';
  }

  accentOf(key: string) {
    return this.accents.find(a => a.key === key) || this.accents[0];
  }

  positionCss(key: string): string {
    return this.positions.find(p => p.key === key)?.css || 'center';
  }

  glow(key: string): string {
    return `linear-gradient(to bottom right, ${this.accentOf(key).glow}, rgba(245,158,11,.1), transparent)`;
  }

  toggleStatus(b: any) {
    if (!this.actor || this.togglingId) return;
    const next = b.is_active ? 0 : 1;
    if (!next && this.liveCount === 1) {
      this.toastr.warning('This is the last live banner. With none live, the home page shows the built-in slides.');
    }
    this.togglingId = b.id;
    this.api.setHeroBannerStatus(b.id, next, this.actor).subscribe({
      next: (res: any) => {
        b.is_active = next;
        this.togglingId = null;
        this.toastr.success(res?.message || 'Saved.');
      },
      error: (err) => {
        this.togglingId = null;
        this.toastr.error(err?.error?.message || 'Could not change the status.');
      }
    });
  }

  move(index: number, delta: number) {
    const to = index + delta;
    if (to < 0 || to >= this.banners.length) return;
    this.reorder(index, to);
  }

  private reorder(from: number, to: number) {
    if (from === to || !this.actor) return;
    const before = [...this.banners];
    const list = [...this.banners];
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    list.forEach((b, i) => b.display_order = i + 1);
    this.banners = list;
    this.savingOrder = true;
    this.api.reorderHeroBanners(list.map(b => b.id), this.actor).subscribe({
      next: () => {
        this.savingOrder = false;
        this.toastr.success('Display order saved.');
      },
      error: (err) => {
        this.savingOrder = false;
        before.forEach((b, i) => b.display_order = i + 1);
        this.banners = before;
        this.toastr.error(err?.error?.message || 'Could not save the order.');
      }
    });
  }

  onDragStart(i: number, ev: DragEvent) {
    this.dragIndex = i;
    ev.dataTransfer?.setData('text/plain', String(i));
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move';
  }
  onDragOver(i: number, ev: DragEvent) {
    if (this.dragIndex === null) return;
    ev.preventDefault();
    this.dragOverIndex = i;
  }
  onDrop(i: number, ev: DragEvent) {
    ev.preventDefault();
    const from = this.dragIndex;
    this.dragIndex = this.dragOverIndex = null;
    if (from !== null) this.reorder(from, i);
  }
  onDragEnd() {
    this.dragIndex = this.dragOverIndex = null;
  }

  // ------------------------------------------------------------------ modal
  private emptyForm(): BannerForm {
    return {
      id: null, badge_text: '', title: '', highlight_text: '', description: '',
      feature_style: 'cards', features: [],
      primary_cta_text: '', primary_cta_link: '',
      secondary_cta_text: '', secondary_cta_link: '',
      image_position: 'center', accent: 'amber', display_order: 1, is_active: true,
    };
  }

  openAdd() {
    this.isEdit = false;
    this.form = this.emptyForm();
    this.form.display_order = this.banners.length + 1;
    this.resetModalState();
    this.showModal = true;
  }

  openEdit(b: any) {
    this.isEdit = true;
    this.form = {
      id: b.id,
      badge_text: b.badge_text || '',
      title: b.title || '',
      highlight_text: b.highlight_text || '',
      description: b.description || '',
      feature_style: b.feature_style === 'chips' ? 'chips' : 'cards',
      features: (b.features || []).map((f: any) => ({ icon: f.icon || '', text: f.text || '', link: f.link || '' })),
      primary_cta_text: b.primary_cta_text || '',
      primary_cta_link: b.primary_cta_link || '',
      secondary_cta_text: b.secondary_cta_text || '',
      secondary_cta_link: b.secondary_cta_link || '',
      image_position: b.image_position || 'center',
      accent: b.accent || 'amber',
      display_order: Number(b.display_order) || 1,
      is_active: !!b.is_active,
    };
    this.resetModalState();
    this.desktopPreview = this.img(b.desktop_image);
    this.mobilePreview = this.img(b.mobile_image);
    this.showModal = true;
  }

  private resetModalState() {
    this.errors = {};
    this.submitted = false;
    this.desktopFile = this.mobileFile = null;
    this.desktopPreview = this.mobilePreview = '';
    this.desktopWarning = '';
    this.removeMobile = false;
    this.previewMode = 'desktop';
    this.iconPickerFor = null;
  }

  closeModal() {
    if (this.submitting) return;
    this.showModal = false;
  }

  get maxOrder() {
    return this.isEdit ? this.banners.length : this.banners.length + 1;
  }

  addFeature() {
    if (this.form.features.length >= this.MAX_FEATURES) return;
    this.form.features.push({ icon: this.form.feature_style === 'chips' ? '' : 'bi-star-fill', text: '', link: '' });
  }
  removeFeature(i: number) {
    this.form.features.splice(i, 1);
    if (this.iconPickerFor === i) this.iconPickerFor = null;
  }
  moveFeature(i: number, delta: number) {
    const to = i + delta;
    if (to < 0 || to >= this.form.features.length) return;
    const [f] = this.form.features.splice(i, 1);
    this.form.features.splice(to, 0, f);
  }
  pickIcon(i: number, icon: string) {
    this.form.features[i].icon = icon;
    this.iconPickerFor = null;
  }

  /** True when the slide shows any text or buttons; image-only banners get no dark overlay. */
  hasContent(b: any, features?: any[]): boolean {
    const s = (v: any) => String(v || '').trim();
    return !!(s(b?.badge_text) || s(b?.title) || s(b?.highlight_text) || s(b?.description)
      || s(b?.primary_cta_text) || s(b?.secondary_cta_text)
      || (features || b?.features || []).some((f: any) => s(f?.text)));
  }

  get filledFeatures(): Feature[] {
    return this.form.features.filter(f => f.text.trim());
  }

  /** Mobile preview image: new mobile upload > stored mobile image > desktop image. */
  get mobileShown(): string {
    if (this.removeMobile && !this.mobileFile) return this.desktopPreview;
    return this.mobilePreview || this.desktopPreview;
  }

  onFile(kind: 'desktop' | 'mobile', ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.test(file.type)) {
      this.toastr.error('Use a PNG, JPG, WEBP, GIF or AVIF image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.toastr.error(`That image is ${(file.size / 1048576).toFixed(1)} MB. Keep it under 5 MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (kind === 'desktop') {
        this.desktopFile = file;
        this.desktopPreview = url;
        this.checkDesktopShape(url);
        delete this.errors['desktop'];
      } else {
        this.mobileFile = file;
        this.mobilePreview = url;
        this.removeMobile = false;
        this.previewMode = 'mobile';
      }
    };
    reader.readAsDataURL(file);
  }

  private checkDesktopShape(url: string) {
    const image = new Image();
    image.onload = () => {
      const ratio = image.naturalWidth / image.naturalHeight;
      if (image.naturalWidth < 1200) {
        this.desktopWarning = `This image is ${image.naturalWidth}px wide and may look blurry. Use at least 1920px.`;
      } else if (ratio < 2.2) {
        this.desktopWarning = 'This image is quite tall; the top and bottom will be cropped. A wide image (about 1920 × 600) works best.';
      } else {
        this.desktopWarning = '';
      }
    };
    image.src = url;
  }

  clearMobile() {
    this.mobileFile = null;
    this.mobilePreview = '';
    this.removeMobile = true;
  }

  private isLink(v: string) {
    return !v || /^\/\S*$/.test(v) || /^https?:\/\/\S+$/i.test(v);
  }

  private validate(): Record<string, string> {
    const f = this.form;
    const e: Record<string, string> = {};
    if (!this.desktopPreview) e['desktop'] = 'Upload a desktop banner image.';
    if (f.primary_cta_text.trim() && !f.primary_cta_link.trim()) e['primary'] = 'Add a link for the main button.';
    else if (!this.isLink(f.primary_cta_link.trim())) e['primary'] = 'Links start with / (a site page) or https://';
    if (f.secondary_cta_text.trim() && !f.secondary_cta_link.trim()) e['secondary'] = 'Add a link for the second button.';
    else if (!this.isLink(f.secondary_cta_link.trim())) e['secondary'] = 'Links start with / (a site page) or https://';
    const badLink = f.features.find(x => x.text.trim() && !this.isLink(x.link.trim()));
    if (badLink) e['features'] = `Link for "${badLink.text}" must start with / or https://`;
    const long = f.features.find(x => x.text.trim().length > 40);
    if (long) e['features'] = 'Each highlight must be 40 characters or fewer.';
    return e;
  }

  save() {
    if (!this.actor || this.submitting) return;
    this.submitted = true;
    this.errors = this.validate();
    if (Object.keys(this.errors).length) {
      this.toastr.error(Object.values(this.errors)[0]);
      return;
    }
    const f = this.form;
    const fd = new FormData();
    fd.append('actor_id', String(this.actor.actor_id));
    fd.append('actor_role', String(this.actor.actor_role));
    fd.append('badge_text', f.badge_text.trim());
    fd.append('title', f.title.trim());
    fd.append('highlight_text', f.highlight_text.trim());
    fd.append('description', f.description.trim());
    fd.append('feature_style', f.feature_style);
    fd.append('features', JSON.stringify(this.filledFeatures.map(x => ({ icon: x.icon, text: x.text.trim(), link: x.link.trim() }))));
    fd.append('primary_cta_text', f.primary_cta_text.trim());
    fd.append('primary_cta_link', f.primary_cta_text.trim() ? f.primary_cta_link.trim() : '');
    fd.append('secondary_cta_text', f.secondary_cta_text.trim());
    fd.append('secondary_cta_link', f.secondary_cta_text.trim() ? f.secondary_cta_link.trim() : '');
    fd.append('image_position', f.image_position);
    fd.append('accent', f.accent);
    fd.append('display_order', String(Math.min(Math.max(Math.round(f.display_order || 1), 1), this.maxOrder)));
    fd.append('is_active', f.is_active ? '1' : '0');
    if (this.desktopFile) fd.append('desktop_image', this.desktopFile);
    if (this.mobileFile) fd.append('mobile_image', this.mobileFile);
    else if (this.removeMobile) fd.append('remove_mobile_image', '1');

    this.submitting = true;
    const req = this.isEdit && f.id ? this.api.updateHeroBanner(f.id, fd) : this.api.createHeroBanner(fd);
    req.subscribe({
      next: (res: any) => {
        this.submitting = false;
        this.showModal = false;
        this.toastr.success(res?.message || 'Saved.');
        this.load();
      },
      error: (err) => {
        this.submitting = false;
        this.toastr.error(err?.error?.message || 'Could not save the banner.');
      }
    });
  }

  // ------------------------------------------------------------------ delete
  askDelete(b: any) { this.deleteTarget = b; }
  cancelDelete() { if (!this.deleting) this.deleteTarget = null; }
  confirmDelete() {
    if (!this.actor || !this.deleteTarget) return;
    this.deleting = true;
    this.api.deleteHeroBanner(this.deleteTarget.id, this.actor).subscribe({
      next: (res: any) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.toastr.success(res?.message || 'Banner deleted.');
        this.load();
      },
      error: (err) => {
        this.deleting = false;
        this.toastr.error(err?.error?.message || 'Could not delete the banner.');
      }
    });
  }

  trackById(_i: number, b: any) { return b.id; }
}
