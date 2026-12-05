import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, getSession } from '../lib/api';
import { INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';

/** Request for quotation: a real, typeable form (works with phone keyboards). */
export default function RfqPage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const t = (a: string, e: string) => (en ? e : a);
  const nav = useNavigate(); const [sp] = useSearchParams();
  const [f, setF] = useState({ title: sp.get('title') ?? '', details: sp.get('details') ?? '', quantity: sp.get('quantity') ?? '', price: '', name: '', phone: '', email: '' });
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', border: `1.5px solid ${LINE}`, borderRadius: 12, padding: '13px 14px', fontFamily: 'inherit', fontSize: 16, color: INK, background: '#fff', direction: en ? 'ltr' : 'rtl', textAlign: en ? 'left' : 'right' };
  const label: React.CSSProperties = { display: 'block', fontWeight: 700, color: NAVY, margin: '14px 0 6px', fontSize: 14 };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (!getSession()) { setMsg({ ok: false, text: t('سجّل الدخول أولاً لإرسال الطلب.', 'Please sign in first.') }); setTimeout(() => nav(`/${lang}/sign-in`), 900); return; }
    const qty = parseInt(f.quantity.replace(/[^0-9]/g, ''), 10);
    if (!f.title.trim() || !qty) { setMsg({ ok: false, text: t('اكتب اسم المنتج والكمية.', 'Enter the product name and quantity.') }); return; }
    setBusy(true);
    try {
      const extra = (f.price.trim() ? ` | ${t('السعر المستهدف', 'Target price')}: ${f.price.trim()}` : '') + (file ? ` | ${t('مرفق', 'Attachment')}: ${file.name}` : '');
      await api('/buyer/rfqs', { body: { title: f.title.trim(), quantity: qty, unit: t('قطعة', 'pcs'), details: f.details + extra, name: f.name.trim() || null, phone: f.phone.trim() || null, email: f.email.trim() || null } });
      setMsg({ ok: true, text: t('تم إرسال طلبك إلى الموردين الموثّقين.', 'Your request was sent to verified suppliers.') }); setF({ title: '', details: '', quantity: '', price: '', name: '', phone: '', email: '' }); setFile(null);
    } catch (er) { setMsg({ ok: false, text: (er as Error).message }); } finally { setBusy(false); }
  };
  return (
    <SiteShell lang={lang} active="rfq">
      <form onSubmit={submit} style={{ maxWidth: 640, margin: '0 auto', padding: '22px 16px 90px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: NAVY, margin: 0 }}>{t('اطلب عرض سعر', 'Request a quote')}</h1>
        <p style={{ color: MUTED, marginTop: 6 }}>{t('اكتب ما تحتاجه وسيصلك عرض من موردين موثّقين.', 'Tell us what you need and verified suppliers will quote.')}</p>
        <label style={label}>{t('ماذا تريد أن تستورد؟', 'What do you need?')}</label>
        <input style={input} value={f.title} onChange={set('title')} placeholder={t('مثال: مناشف حمام قطن', 'e.g. Terry bath towels')} />
        <label style={label}>{t('تفاصيل (الخامة، المقاس، اللون)', 'Details (material, size, colour)')}</label>
        <textarea style={{ ...input, minHeight: 96 }} value={f.details} onChange={set('details')} />
        <label style={label}>{t('الكمية', 'Quantity')}</label>
        <input style={input} inputMode="numeric" value={f.quantity} onChange={set('quantity')} placeholder="1,000" />
        <label style={label}>{t('السعر المستهدف (جنيه)', 'Target price (EGP)')}</label>
        <input style={input} inputMode="decimal" value={f.price} onChange={set('price')} placeholder="175" />
        <label style={label}>{t('الاسم (اختياري)', 'Name (optional)')}</label>
        <input style={input} value={f.name} onChange={set('name')} placeholder={t('اسمك', 'Your name')} />
        <label style={label}>{t('رقم الهاتف / واتساب (اختياري)', 'Phone / WhatsApp (optional)')}</label>
        <input style={input} inputMode="tel" dir="ltr" value={f.phone} onChange={set('phone')} placeholder="01xxxxxxxxx" />
        <label style={label}>{t('البريد الإلكتروني (اختياري)', 'Email (optional)')}</label>
        <input style={input} inputMode="email" dir="ltr" value={f.email} onChange={set('email')} placeholder="you@example.com" />
        <label style={label}>{t('صورة أو ملف (اختياري)', 'Photo or file (optional)')}</label>
        <input type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} style={{ ...input, padding: 10 }} />
        <button type="submit" disabled={busy} style={{ marginTop: 22, width: '100%', background: ORANGE, color: '#fff', border: 0, borderRadius: 14, padding: '15px 0', fontWeight: 800, fontSize: 17, fontFamily: 'inherit', cursor: 'pointer' }}>{busy ? '...' : t('أرسل الطلب', 'Submit RFQ')}</button>
        {msg && <div role="status" style={{ marginTop: 14, textAlign: 'center', fontWeight: 700, color: msg.ok ? '#15803d' : '#b91c1c' }}>{msg.text}</div>}
      </form>
    </SiteShell>
  );
}
