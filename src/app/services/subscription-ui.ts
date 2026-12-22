/** Display helpers shared by the Subscription Plans (admin) and My Subscription (partner) pages. */

export interface PlanTheme {
  key: string;
  label: string;
  swatch: string;   // colour dot
  hero: string;     // card header gradient
  chip: string;     // small badge
  check: string;    // feature tick colour
}

// Full class names so Tailwind keeps them.
export const PLAN_THEMES: PlanTheme[] = [
  { key: 'slate',   label: 'Slate',   swatch: 'bg-slate-500',   hero: 'from-slate-600 to-slate-800',    chip: 'bg-slate-100 text-slate-700 border-slate-200',      check: 'text-slate-500' },
  { key: 'blue',    label: 'Blue',    swatch: 'bg-blue-500',    hero: 'from-sky-500 to-blue-700',       chip: 'bg-blue-50 text-blue-700 border-blue-100',          check: 'text-blue-500' },
  { key: 'emerald', label: 'Emerald', swatch: 'bg-emerald-500', hero: 'from-emerald-500 to-teal-700',   chip: 'bg-emerald-50 text-emerald-700 border-emerald-100', check: 'text-emerald-500' },
  { key: 'orange',  label: 'Orange',  swatch: 'bg-orange-500',  hero: 'from-orange-500 to-red-600',     chip: 'bg-orange-50 text-orange-700 border-orange-100',    check: 'text-orange-500' },
  { key: 'purple',  label: 'Purple',  swatch: 'bg-violet-500',  hero: 'from-violet-500 to-purple-700',  chip: 'bg-violet-50 text-violet-700 border-violet-100',    check: 'text-violet-500' },
  { key: 'gold',    label: 'Gold',    swatch: 'bg-amber-500',   hero: 'from-amber-400 to-yellow-600',   chip: 'bg-amber-50 text-amber-700 border-amber-100',       check: 'text-amber-500' },
];

export function planTheme(key: string | null | undefined): PlanTheme {
  return PLAN_THEMES.find(t => t.key === key) || PLAN_THEMES[0];
}

export const BILLING_PERIODS: { months: number | null; label: string; short: string }[] = [
  { months: 1, label: 'Monthly', short: 'month' },
  { months: 3, label: 'Quarterly', short: '3 months' },
  { months: 6, label: 'Half-yearly', short: '6 months' },
  { months: 12, label: 'Yearly', short: 'year' },
  { months: null, label: 'No expiry', short: 'forever' },
];

/** "month", "3 months", "year", "forever"… */
export function periodLabel(months: number | null | undefined, isFree = false): string {
  if (!months) return isFree ? 'forever' : 'one-time';
  if (months === 1) return 'month';
  if (months === 12) return 'year';
  if (months % 12 === 0) return `${months / 12} years`;
  return `${months} months`;
}

export function audienceLabel(appliesTo: string): string {
  return appliesTo === 'chef' ? 'Chefs' : appliesTo === 'vendor' ? 'Vendors' : 'Chefs & Vendors';
}

export function inr(value: any): string {
  const n = Number(value) || 0;
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

/** Days until a date (negative when past); null when there is no date. */
export function daysLeft(date: string | null | undefined): number | null {
  if (!date) return null;
  const ms = new Date(date).getTime() - Date.now();
  return Math.ceil(ms / 86400000);
}

export const SOURCE_LABELS: Record<string, string> = {
  registration: 'Registration',
  upgrade: 'Upgrade',
  renewal: 'Renewal',
  admin: 'Set by admin',
};

export const STATUS_LABELS: Partial<Record<string, { label: string; cls: string }>> = {
  active: { label: 'Active', cls: 'bg-green-100 text-green-700' },
  superseded: { label: 'Replaced', cls: 'bg-slate-100 text-slate-500' },
  expired: { label: 'Expired', cls: 'bg-red-50 text-red-500' },
  cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-500' },
};
