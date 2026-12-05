import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';

/** One payment method. Stored by the API as JSON (PlatformSetting), read by the site checkout and by the app. */
export interface PayM {
  code: string; nameAr: string; nameEn: string; enabled: boolean; order: number;
  kind: 'cod' | 'manual' | 'gateway' | string;
  icon?: string; feeType?: 'none' | 'percent' | 'fixed' | string; feeValue?: number | null;
  instructions?: string; instructionsAr?: string; instructionsEn?: string;
  minAmount?: number | null; maxAmount?: number | null;
}

export const ICONS: [string, string, string][] = [
  ['cash', 'نقدي', 'Cash'], ['card', 'بطاقة', 'Card'], ['bank', 'بنك', 'Bank'], ['mobile', 'محفظة موبايل', 'Mobile wallet'], ['wallet', 'محفظة', 'Wallet'],
  ['escrow', 'ضمان', 'Escrow'], ['doc', 'مستند', 'Document'], ['globe', 'إلكتروني', 'Online'], ['other', 'أخرى', 'Other'],
];
const PATHS: Record<string, ReactNode> = {
  cash: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9v.01M18 15v.01" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 10h19M6 15h4" /></>,
  bank: <><path d="M3 9.5 12 4l9 5.5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18" /></>,
  mobile: <><rect x="7" y="2.5" width="10" height="19" rx="2.2" /><path d="M11 18.5h2" /></>,
  wallet: <><path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H18v3" /><rect x="3.5" y="8" width="17" height="11.5" rx="2" /><circle cx="16.5" cy="13.8" r="1.1" /></>,
  escrow: <><path d="M12 3 5 6v5.5c0 4.3 2.8 7.6 7 9 4.2-1.4 7-4.7 7-9V6l-7-3Z" /><path d="m9 12 2.2 2.2L15.5 10" /></>,
  doc: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></>,
  other: <><circle cx="12" cy="12" r="9" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></>,
};
export function PayIcon({ k, size = 24, color = '#0B2F62' }: { k?: string; size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PATHS[k ?? 'other'] ?? PATHS.other}</svg>;
}

const M = (code: string, nameAr: string, nameEn: string, kind: string, icon: string, enabled: boolean, order: number, instructionsAr: string, instructionsEn: string): PayM => ({ code, nameAr, nameEn, kind, icon, enabled, order, feeType: 'none', feeValue: 0, instructionsAr, instructionsEn, instructions: instructionsAr, minAmount: null, maxAmount: null });
/** The standard set. Display and manual-confirm only: no real gateway is connected, so gateway items start disabled. */
export const DEFAULT_METHODS: PayM[] = [
  M('cod', 'الدفع عند الاستلام', 'Cash on delivery', 'cod', 'cash', true, 1, 'ادفع نقدًا للمندوب عند استلام الطلب.', 'Pay the courier in cash when you receive the order.'),
  M('bank_transfer', 'تحويل بنكي', 'Bank transfer', 'manual', 'bank', true, 2, 'حوّل المبلغ على الحساب البنكي الذي يرسله لك المورد، ثم ارفع إثبات التحويل. يتأكد الدفع يدويًا.', 'Transfer the amount to the bank account the supplier sends you, then share the proof. Payment is confirmed manually.'),
  M('vodafone_cash', 'فودافون كاش', 'Vodafone Cash', 'manual', 'mobile', true, 3, 'حوّل المبلغ على رقم المحفظة الذي يرسله لك المورد وابعت صورة التحويل. يتأكد الدفع يدويًا.', 'Send the amount to the wallet number the supplier gives you and share the receipt. Payment is confirmed manually.'),
  M('instapay', 'إنستا باي', 'InstaPay', 'manual', 'mobile', true, 4, 'حوّل المبلغ عبر إنستا باي على العنوان الذي يرسله لك المورد وابعت صورة التحويل. يتأكد الدفع يدويًا.', 'Send the amount via InstaPay to the address the supplier gives you and share the receipt. Payment is confirmed manually.'),
  M('lc_escrow', 'خطاب اعتماد / ضمان الدفع (للشركات)', 'Letter of credit / escrow (B2B)', 'manual', 'escrow', true, 5, 'للطلبات الكبيرة: يرتب فريقنا مع المورد خطاب اعتماد أو ضمان دفع. بدون خصم من الموقع.', 'For large orders: our team arranges a letter of credit or escrow with the supplier. Nothing is charged on the site.'),
  M('card', 'بطاقة فيزا / ماستركارد', 'Visa / Mastercard', 'gateway', 'card', false, 6, 'الدفع بالبطاقة يحتاج ربط بوابة دفع. غير متصل حاليًا.', 'Card payment needs a payment gateway. Not connected yet.'),
  M('meeza', 'ميزة', 'Meeza', 'gateway', 'card', false, 7, 'يحتاج ربط بوابة دفع. غير متصل حاليًا.', 'Needs a payment gateway. Not connected yet.'),
  M('fawry', 'فوري', 'Fawry', 'gateway', 'doc', false, 8, 'يحتاج حساب تاجر على فوري. غير متصل حاليًا.', 'Needs a Fawry merchant account. Not connected yet.'),
  M('apple_pay', 'Apple Pay', 'Apple Pay', 'gateway', 'globe', false, 9, 'يحتاج ربط بوابة دفع. غير متصل حاليًا.', 'Needs a payment gateway. Not connected yet.'),
  M('google_pay', 'Google Pay', 'Google Pay', 'gateway', 'globe', false, 10, 'يحتاج ربط بوابة دفع. غير متصل حاليًا.', 'Needs a payment gateway. Not connected yet.'),
  M('paypal', 'PayPal', 'PayPal', 'gateway', 'globe', false, 11, 'يحتاج حساب تاجر على PayPal. غير متصل حاليًا.', 'Needs a PayPal merchant account. Not connected yet.'),
  M('wallets', 'محافظ إلكترونية أخرى', 'Other e-wallets', 'manual', 'wallet', false, 12, 'حوّل على المحفظة التي يرسلها لك المورد. يتأكد الدفع يدويًا.', 'Send to the wallet the supplier gives you. Payment is confirmed manually.'),
];

export const instrOf = (p: PayM, en: boolean) => (en ? p.instructionsEn || '' : p.instructionsAr || p.instructions || '');
export const nameOf = (p: PayM, en: boolean) => (en ? p.nameEn || p.nameAr : p.nameAr || p.nameEn);
export function feeText(p: PayM, en: boolean): string {
  const v = Number(p.feeValue ?? 0); if (!p.feeType || p.feeType === 'none' || !v) return '';
  return p.feeType === 'percent' ? (en ? `Fee ${v}%` : `رسوم ${v}%`) : (en ? `Fee ${v} EGP` : `رسوم ${v} ج.م`);
}
export const kindLabel = (k: string, en: boolean) => (k === 'cod' ? (en ? 'Pay on delivery' : 'عند الاستلام') : k === 'gateway' ? (en ? 'Needs gateway keys' : 'يحتاج بوابة دفع') : en ? 'Manual confirm' : 'تأكيد يدوي');

/** Enabled methods for the site checkout, sorted. Falls back to the standard enabled set if the API list is not available yet. */
export function usePayMethods(): PayM[] | null {
  const [list, setList] = useState<PayM[] | null>(null);
  useEffect(() => {
    let live = true;
    api<PayM[] | { items: PayM[] }>('/payment-methods').then((r) => { const a = Array.isArray(r) ? r : r.items; if (live) setList(a.filter((x) => x.enabled !== false).sort((x, y) => x.order - y.order)); }).catch(() => { if (live) setList(DEFAULT_METHODS.filter((x) => x.enabled)); });
    return () => { live = false; };
  }, []);
  return list;
}
export function usePayMethodAll(): PayM[] | null {
  const [list, setList] = useState<PayM[] | null>(null);
  useEffect(() => { let live = true; api<PayM[] | { items: PayM[] }>('/payment-methods?all=1').then((r) => live && setList(Array.isArray(r) ? r : r.items)).catch(() => live && setList(DEFAULT_METHODS)); return () => { live = false; }; }, []);
  return list;
}
