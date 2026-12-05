import { api } from './api';
import { boundData } from '../design/bindings';
import type { Lang } from '../design/types';

type Row = Record<string, unknown> & { id: number };
/** Row-level actions on the admin tables. Returns true when something changed (the page then reloads its data). */
export async function rowAction(slug: string, index: number, lang: Lang): Promise<boolean> {
  const rows = boundData[slug] as Row[] | undefined;
  const r = rows?.[index];
  if (!r) return false;
  const ask = (ar: string, en: string) => window.confirm(lang === 'ar' ? ar : en);
  if (slug === 'admin-suppliers') {
    const sus = Boolean(r.suspended);
    if (!ask(sus ? 'إلغاء إيقاف هذا المورد؟' : 'إيقاف هذا المورد؟', sus ? 'Reinstate this supplier?' : 'Suspend this supplier?')) return false;
    await api(`/admin/users/${r.userId}/suspend/${!sus}`, { method: 'PUT' }); return true;
  }
  if (slug === 'admin-buyers') {
    const sus = Boolean(r.suspended);
    if (!ask(sus ? 'إلغاء إيقاف هذا المشتري؟' : 'إيقاف هذا المشتري؟', sus ? 'Reinstate this buyer?' : 'Suspend this buyer?')) return false;
    await api(`/admin/users/${r.id}/suspend/${!sus}`, { method: 'PUT' }); return true;
  }
  if (slug === 'admin-products-review') {
    const ok = Boolean(r.approved);
    if (!ask(ok ? 'سحب الموافقة عن هذا المنتج؟' : 'الموافقة على هذا المنتج؟', ok ? 'Withdraw approval for this product?' : 'Approve this product?')) return false;
    await api(`/admin/products/${r.id}/approve/${!ok}`, { method: 'PUT' }); return true;
  }
  if (slug === 'admin-verification-queue') {
    const approve = ask('موافقة على الطلب؟ (إلغاء = رفض)', 'Approve this request? (Cancel = reject)');
    await api(`/admin/verifications/${r.id}?approve=${approve}`, { method: 'PUT' }); return true;
  }
  if (slug === 'supplier-products') { const { openEditProduct } = await import('../site/SupplierExtras'); openEditProduct(index); return false; }
  if (slug === 'supplier-orders') {
    const next: Record<string, string> = { Paid: 'InProduction', InProduction: 'Shipped', Shipped: 'Delivered' };
    const to = next[String(r.status)];
    if (!to) return false;
    const lbl: Record<string, string[]> = { InProduction: ['قيد التصنيع', 'In production'], Shipped: ['تم الشحن', 'Shipped'], Delivered: ['تم التسليم', 'Delivered'] };
    if (!ask(`تحديث حالة الطلب إلى «${lbl[to][0]}»؟`, `Update the order to "${lbl[to][1]}"?`)) return false;
    await api(`/supplier/orders/${r.id}/status`, { method: 'PUT', body: { status: to, trackingStage: to === 'Shipped' ? 'At sea' : undefined } }); return true;
  }
  if (slug === 'supplier-rfq-inbox') {
    const price = Number(window.prompt(lang === 'ar' ? 'سعر الوحدة بالدولار؟' : 'Unit price (USD)?') ?? '');
    if (!(price > 0)) return false;
    const days = Number(window.prompt(lang === 'ar' ? 'مدة التجهيز بالأيام؟' : 'Lead time (days)?', '15') ?? '15') || 15;
    const lead = Math.max(1, Math.round(days));
    await api(`/supplier/rfqs/${r.id}/quotes`, { method: 'POST', body: { unitPrice: price, leadTimeDays: lead, note: '' } }); return true;
  }
  if (slug === 'admin-rfq-moderation') {
    const fl = r.status === 'Flagged';
    if (!ask(fl ? 'إعادة اعتماد هذا الطلب؟' : 'رفض هذا الطلب؟', fl ? 'Re-approve this request?' : 'Reject this request?')) return false;
    await api(`/admin/rfqs/${r.id}/flag/${!fl}`, { method: 'PUT' }); return true;
  }
  if (slug === 'admin-orders-disputes') {
    if (r.resolved) return false;
    if (!ask('تمت تسوية هذا النزاع؟', 'Mark this dispute as resolved?')) return false;
    await api(`/admin/disputes/${r.id}/resolve`, { method: 'PUT' }); return true;
  }
  if (slug === 'admin-dashboard') {
    const approve = ask('الموافقة على هذا الطلب؟ (إلغاء = رفض)', 'Approve this request? (Cancel = reject)');
    await api(`/admin/verifications/${r.id}?approve=${approve}`, { method: 'PUT' }); return true;
  }
  if (slug === 'admin-payouts') {
    const next = r.status === 'Paid' ? 'Scheduled' : r.status === 'Held' ? 'Scheduled' : 'Paid';
    if (!ask(next === 'Paid' ? 'تأكيد تحويل المبلغ؟' : 'إعادة جدولة التحويل؟', next === 'Paid' ? 'Mark this payout as transferred?' : 'Reschedule this payout?')) return false;
    await api(`/admin/payouts/${r.id}/status/${next}`, { method: 'PUT' }); return true;
  }
  return false;
}
