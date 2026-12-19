import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AppRole, CurrencyCode, PaymentMethod } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'USD' ? `$${formatted}` : `ZWG ${formatted}`;
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-ZW', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-ZW', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export const ROLE_LABELS: Record<AppRole, string> = {
  school_admin: 'School Administrator',
  school_head: 'School Head',
  bursar: 'Bursar / Accounts Clerk',
  teacher: 'Teacher',
  parent: 'Parent / Guardian',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  ecocash: 'EcoCash',
  bank_transfer: 'Bank Transfer',
  innbucks: 'InnBucks',
  onemoney: 'OneMoney',
  cheque: 'Cheque',
  other: 'Other',
};

export const STAGE_LABELS: Record<string, string> = {
  ecd: 'ECD (A–B)',
  infant: 'Infant (Grades 1–2)',
  junior: 'Junior (Grades 3–5)',
  upper_primary: 'Upper Primary (Grades 6–7)',
  lower_secondary: 'O-Level (Forms 1–4)',
  upper_secondary: 'A-Level (Forms 5–6)',
};
