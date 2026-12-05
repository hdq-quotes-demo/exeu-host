import { useEffect, useState, type CSSProperties } from 'react';
import { api } from '../lib/api';
import { boundData } from '../design/bindings';
import type { Lang } from '../design/types';

type Field = { k: string; ar: string; en: string; type?: 'text' | 'number' | 'select' | 'area'; opts?: [string, string][]; init?: string };
interface Def { title: [string, string]; fields: Field[]; submit: (v: Record<string, string>) => Promise<unknown>; done: [string, string]; ok: [string, string] }

const CATS: [string, string][] = [['1', 'ملابس ومنسوجات'], ['2', 'غذاء وزراعة'], ['3', 'أثاث وأخشاب'], ['4', 'سيراميك ورخام'], ['5', 'جلود وحقائب'], ['6', 'كيماويات وبلاستيك'], ['7', 'معدات وآلات'], ['8', 'مواد بناء'], ['9', 'تعبئة وطباعة']];

const DEFS: Record<string, Def> = {
  product: {
    title: ['إضافة منتج جديد', 'Add a new product'], ok: ['إضافة', 'Add'], done: ['تمت الإضافة. المنتج في انتظار موافقة الإدارة.', 'Added. The product is waiting for admin approval.'],
    fields: [{ k: 'titleAr', ar: 'اسم المنتج بالعربي', en: 'Product name (Arabic)' }, { k: 'titleEn', ar: 'اسم المنتج بالإنجليزي', en: 'Product name (English)' },
      { k: 'priceMin', ar: 'أقل سعر (دولار)', en: 'Lowest price (US$)', type: 'number' }, { k: 'priceMax', ar: 'أعلى سعر (دولار)', en: 'Highest price (US$)', type: 'number' },
      { k: 'categoryId', ar: 'الفئة', en: 'Category', type: 'select', opts: CATS, init: '1' }],
    submit: (v) => api('/supplier/products', { method: 'POST', body: { categoryId: Number(v.categoryId), titleEn: v.titleEn || v.titleAr, titleAr: v.titleAr || v.titleEn, priceMin: Number(v.priceMin), priceMax: Number(v.priceMax || v.priceMin), moq: 1, moqUnit: 'pcs', published: true } }),
  },
  address: {
    title: ['إضافة عنوان', 'Add an address'], ok: ['حفظ العنوان', 'Save address'], done: ['تم حفظ العنوان.', 'Address saved.'],
    fields: [{ k: 'label', ar: 'اسم العنوان (مثل: المكتب)', en: 'Label (e.g. Office)' }, { k: 'line1', ar: 'العنوان', en: 'Street address' }, { k: 'city', ar: 'المدينة', en: 'City' }, { k: 'country', ar: 'الدولة', en: 'Country' }, { k: 'phone', ar: 'الجوال', en: 'Phone' }],
    submit: (v) => api('/buyer/addresses', { method: 'POST', body: { label: v.label, line1: v.line1, city: v.city, country: v.country, phone: v.phone ?? '', isDefault: false } }),
  },
  plan: {
    title: ['تغيير الباقة', 'Change plan'], ok: ['إرسال الطلب', 'Send request'], done: ['تم إرسال طلب الباقة. يُفعّل بعد تأكيد الدفع.', 'Plan request sent. It activates after payment is confirmed.'],
    fields: [{ k: 'code', ar: 'الباقة', en: 'Plan', type: 'select', opts: [['free', 'قائمة مجانية / Free'], ['gold', 'مورد ذهبي / Gold']], init: 'gold' }],
    submit: (v) => api(`/supplier/plan/${v.code}/request`, { method: 'POST', body: {} }),
  },
};

const input: CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '11px 12px', margin: '6px 0', border: '1px solid #D5DCE6', borderRadius: 10, fontSize: 15, fontFamily: 'inherit' };

export function ActionModal({ kind, lang, onClose }: { kind: string; lang: Lang; onClose: () => void }) {
  const en = lang === 'en';
  const i = en ? 1 : 0;
  const [v, setV] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [store, setStore] = useState<Record<string, string> | null>(null);
  const [settings, setSettings] = useState<{ key: string; value: string }[] | null>(null);
  useEffect(() => {
    if (kind === 'store') api<Record<string, string>>('/supplier/store').then((s) => { setStore(s); setV(s); }).catch(() => undefined);
    if (kind === 'settings') api<{ key: string; value: string }[]>('/admin/settings').then((s) => { setSettings(s); setV(Object.fromEntries(s.map((x) => [x.key, x.value]))); }).catch(() => undefined);
  }, [kind]);
  const info = kind === 'pay' || kind === 'payouts';
  const def: Def | undefined = DEFS[kind];
  const title = info ? (kind === 'pay' ? ['طرق الدفع', 'Payment methods'] : ['دفعات التحويل', 'Payout run']) : kind === 'store' ? ['إعدادات المتجر', 'Store settings'] : kind === 'settings' ? ['إعدادات المنصة', 'Platform settings'] : def?.title ?? ['', ''];
  const fields: Field[] = kind === 'store' ? [['companyNameAr', 'اسم المصنع بالعربي', 'Factory name (Arabic)'], ['companyNameEn', 'اسم المصنع بالإنجليزي', 'Factory name (English)'], ['city', 'المدينة', 'City'], ['descriptionAr', 'نبذة بالعربي', 'About (Arabic)'], ['descriptionEn', 'نبذة بالإنجليزي', 'About (English)']].map(([k, ar, e]) => ({ k, ar, en: e }))
    : kind === 'settings' ? (settings ?? []).map((s) => ({ k: s.key, ar: s.key, en: s.key })) : def?.fields ?? [];
  const submit = async () => {
    setBusy(true); setErr('');
    try {
      if (kind === 'store') await api('/supplier/store', { method: 'PUT', body: { ...(store ?? {}), companyNameEn: v.companyNameEn, companyNameAr: v.companyNameAr, city: v.city, descriptionEn: v.descriptionEn, descriptionAr: v.descriptionAr } });
      else if (kind === 'settings') for (const s of settings ?? []) await api('/admin/settings', { method: 'PUT', body: { key: s.key, value: v[s.key] ?? s.value } });
      else if (def) {
        const missing = def.fields.some((f) => f.type !== 'select' && !v[f.k] && f.k !== 'phone' && f.k !== 'priceMax' && f.k !== 'moq' && f.k !== 'titleEn' && f.k !== 'titleAr');
        if (missing) { setErr(en ? 'Please fill in the fields.' : 'من فضلك املأ الحقول.'); setBusy(false); return; }
        await def.submit({ ...Object.fromEntries(def.fields.filter((f) => f.init).map((f) => [f.k, f.init!])), ...v });
      }
      setMsg(kind === 'store' ? (en ? 'Saved.' : 'تم الحفظ.') : kind === 'settings' ? (en ? 'Settings saved.' : 'تم حفظ الإعدادات.') : def!.done[i]);
      setTimeout(() => window.location.reload(), 900);
    } catch (e) { setErr(String((e as Error).message || (en ? 'Could not save.' : 'تعذّر الحفظ.'))); } finally { setBusy(false); }
  };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,28,46,.55)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: en ? 'ltr' : 'rtl' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 22, width: 'min(92vw, 400px)', maxHeight: '88vh', overflowY: 'auto', fontFamily: 'Cairo, Inter, sans-serif' }}>
        <b style={{ fontSize: 20, color: '#0F2A47' }}>{title[i]}</b>
        {info && <p style={{ color: '#475569', lineHeight: 1.7 }}>{kind === 'pay' ? (en ? 'Online payments are not connected in this preview. Orders are placed without a charge; payment is arranged with the supplier.' : 'الدفع الإلكتروني غير مفعّل في هذه النسخة التجريبية. الطلبات تُسجَّل بدون خصم، والدفع يتم بالاتفاق مع المورد.') : (en ? 'Bank transfers are scheduled and approved outside the site in this version. The list shows the due dates.' : 'التحويلات البنكية تُجدول وتُعتمد خارج الموقع في هذه النسخة. القائمة تعرض مواعيد الاستحقاق.')}</p>}
        {!info && (kind === 'store' && !store ? <p>…</p> : fields.map((f) => f.type === 'select'
          ? <select key={f.k} style={input} value={v[f.k] ?? f.init} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}>{f.opts!.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>
          : <input key={f.k} style={input} type={f.type === 'number' ? 'number' : 'text'} placeholder={f[lang]} aria-label={f[lang]} value={v[f.k] ?? ''} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />))}
        {err && <div style={{ color: '#B91C1C', fontSize: 14, margin: '4px 0' }}>{err}</div>}
        {msg && <div style={{ color: '#15803D', fontSize: 14, margin: '4px 0' }}>{msg}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          {!info && <button disabled={busy} onClick={submit} style={{ flex: 1, padding: 12, border: 0, borderRadius: 10, background: '#C0922B', color: '#fff', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>{kind === 'store' || kind === 'settings' ? (en ? 'Save' : 'حفظ') : def!.ok[i]}</button>}
          <button onClick={onClose} style={{ flex: info ? 1 : 0, padding: '12px 16px', border: '1px solid #D5DCE6', borderRadius: 10, background: '#fff', fontSize: 16, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Close' : 'إغلاق'}</button>
        </div>
      </div>
    </div>
  );
}

/** Downloads the rows of the current admin table as a CSV file. */
export async function exportCsv(slug: string, lang: Lang) {
  let rows = boundData[slug] as Record<string, unknown>[] | undefined;
  if (!rows) rows = await api<Record<string, unknown>[]>('/admin/suppliers');
  if (!rows?.length) { window.alert(lang === 'en' ? 'Nothing to export.' : 'لا توجد بيانات للتصدير.'); return; }
  const cols = Object.keys(rows[0]).filter((c) => typeof rows![0][c] !== 'object');
  const esc = (x: unknown) => `"${String(x ?? '').replace(/"/g, '""')}"`;
  const csv = '\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${slug}.csv`; a.click();
}
