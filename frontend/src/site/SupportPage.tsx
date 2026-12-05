import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { BG, LINE, MUTED, NAVY, ORANGE, SiteShell } from './SiteShell';
import { useViewportWidth } from '../lib/useViewportWidth';
import { TICKET_STATUS } from './AdminExtras';

/** Complaints and inquiries form (POST /api/tickets) plus a "track my request" box (GET /api/tickets/track). */
export function SupportPage() {
  const { lang: lp } = useParams(); const lang = lp === 'en' ? 'en' : 'ar'; const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const mob = useViewportWidth() < 760;
  const [f, setF] = useState({ type: 'inquiry', name: '', email: '', phone: '', orderNo: '', subject: '', message: '' });
  const [state, setState] = useState(''); const [done, setDone] = useState(0); const [busy, setBusy] = useState(false);
  const [tr, setTr] = useState({ id: '', email: '' }); const [res, setRes] = useState<{ status: string; reply: string; subject: string; type: string } | null>(null); const [trErr, setTrErr] = useState('');
  const set = (k: string) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '11px 13px', border: `1px solid ${LINE}`, borderRadius: 10, fontSize: 15, fontFamily: 'inherit', margin: '5px 0 12px', direction: en ? 'ltr' : 'rtl' };
  const card: React.CSSProperties = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 22 };
  const btn: React.CSSProperties = { background: ORANGE, color: '#fff', border: 0, borderRadius: 10, padding: '11px 22px', fontWeight: 800, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || !/.+@.+\..+/.test(f.email) || f.message.trim().length < 10) { setState(t('اكتب اسمك وبريدًا صحيحًا وتفاصيل الرسالة (10 أحرف على الأقل).', 'Enter your name, a valid email and the details (at least 10 characters).')); return; }
    setBusy(true); setState('');
    try { const r = await api<{ id: number }>('/tickets', { method: 'POST', body: f }); setDone(r.id); setTr({ id: String(r.id), email: f.email }); } catch (x) { setState(String((x as Error).message || t('تعذّر الإرسال.', 'Could not send.'))); } finally { setBusy(false); }
  };
  const track = async (e: React.FormEvent) => {
    e.preventDefault(); setTrErr(''); setRes(null);
    try { setRes(await api(`/tickets/track?id=${encodeURIComponent(tr.id.replace(/\D/g, ''))}&email=${encodeURIComponent(tr.email)}`)); } catch (x) { setTrErr(String((x as Error).message || t('لم نجد الطلب.', 'Not found.'))); }
  };
  return <SiteShell lang={lang}>
    <div style={{ background: BG, padding: '36px 0 24px' }}><div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}><h1 style={{ color: NAVY, fontSize: 30, margin: 0 }}>{t('الشكاوى والاستفسارات', 'Complaints and inquiries')}</h1><div style={{ color: MUTED, marginTop: 6 }}>{t('اكتب لنا وهنرد عليك في أقرب وقت. تقدر تتابع حالة طلبك برقمه.', 'Write to us and we will reply as soon as we can. You can track your request by its number.')}</div></div></div>
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '26px 24px 44px', display: 'grid', gridTemplateColumns: mob ? '1fr' : '1.4fr 1fr', gap: 24, alignItems: 'start' }}>
      <form onSubmit={submit} style={card}>
        {done ? <div style={{ textAlign: 'center', padding: '24px 0' }}><div style={{ fontSize: 42, color: '#16A34A' }}>✓</div><b style={{ fontSize: 20, color: NAVY }}>{t('وصلنا طلبك', 'We received your request')}</b><p style={{ color: MUTED }}>{t('رقم طلبك', 'Your request number')}: <b data-testid="ticket-no" style={{ color: ORANGE, fontSize: 22 }}>#{done}</b><br />{t('احتفظ بالرقم لمتابعة الحالة.', 'Keep this number to track the status.')}</p><button type="button" style={btn} onClick={() => { setDone(0); setF({ ...f, subject: '', message: '', orderNo: '' }); }}>{t('طلب جديد', 'New request')}</button></div> : <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>{(['inquiry', 'complaint'] as const).map((k) => <label key={k} style={{ flex: 1, border: `1.5px solid ${f.type === k ? ORANGE : LINE}`, background: f.type === k ? '#FBF3DC' : '#fff', borderRadius: 10, padding: '10px 12px', textAlign: 'center', fontWeight: 800, cursor: 'pointer' }}><input type="radio" name="tt" checked={f.type === k} onChange={() => setF({ ...f, type: k })} style={{ marginInlineEnd: 6 }} />{k === 'inquiry' ? t('استفسار', 'Inquiry') : t('شكوى', 'Complaint')}</label>)}</div>
          <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '1fr 1fr', columnGap: 14 }}>
            <label>{t('الاسم', 'Name')} *<input style={inp} value={f.name} onChange={set('name')} /></label>
            <label>{t('البريد الإلكتروني', 'Email')} *<input style={{ ...inp, direction: 'ltr' }} type="email" value={f.email} onChange={set('email')} /></label>
            <label>{t('رقم الهاتف (اختياري)', 'Phone (optional)')}<input style={{ ...inp, direction: 'ltr' }} type="tel" value={f.phone} onChange={set('phone')} /></label>
            <label>{t('رقم الطلب (اختياري)', 'Order number (optional)')}<input style={{ ...inp, direction: 'ltr' }} value={f.orderNo} onChange={set('orderNo')} /></label></div>
          <label>{t('الموضوع (اختياري)', 'Subject (optional)')}<input style={inp} value={f.subject} onChange={set('subject')} /></label>
          <label>{t('التفاصيل', 'Details')} *<textarea style={{ ...inp, height: 130 }} value={f.message} onChange={set('message')} /></label>
          {state && <div role="alert" style={{ color: '#B91C1C', marginBottom: 10 }}>{state}</div>}
          <button type="submit" disabled={busy} style={btn}>{busy ? '…' : t('إرسال', 'Send')}</button></>}
      </form>
      <div style={{ display: 'grid', gap: 18 }}>
        <form onSubmit={track} style={card}><b style={{ color: NAVY }}>{t('تابع طلبك', 'Track your request')}</b>
          <input aria-label="ticket" style={{ ...inp, direction: 'ltr', marginTop: 10 }} placeholder={t('رقم الطلب (مثال 1001)', 'Request number (e.g. 1001)')} value={tr.id} onChange={(e) => setTr({ ...tr, id: e.target.value })} />
          <input aria-label="email" style={{ ...inp, direction: 'ltr' }} placeholder={t('البريد المستخدم في الطلب', 'Email used in the request')} value={tr.email} onChange={(e) => setTr({ ...tr, email: e.target.value })} />
          <button type="submit" style={{ ...btn, background: NAVY }}>{t('عرض الحالة', 'Show status')}</button>
          {trErr && <div role="alert" style={{ color: '#B91C1C', marginTop: 8 }}>{trErr}</div>}
          {res && <div data-testid="track-res" style={{ marginTop: 12, background: '#F6F8FB', borderRadius: 10, padding: 12, lineHeight: 1.9 }}><span style={{ background: TICKET_STATUS[res.status]?.[2] ?? '#64748B', color: '#fff', borderRadius: 99, padding: '2px 12px', fontWeight: 800, fontSize: 13 }}>{en ? TICKET_STATUS[res.status]?.[1] : TICKET_STATUS[res.status]?.[0]}</span>{res.subject && <div><b>{res.subject}</b></div>}{res.reply && <div style={{ marginTop: 6 }}><b>{t('ردّنا', 'Our reply')}:</b> {res.reply}</div>}</div>}</form>
        <div style={card}><b style={{ color: NAVY }}>{t('قنوات أخرى', 'Other channels')}</b><p style={{ lineHeight: 2.1, color: '#3B4A60', marginBottom: 0 }}>✉ support@exeu.example<br />💬 {t('الرسائل داخل حسابك', 'In-account messages')}<br /><Link to={`/${lang}/contact`} style={{ color: ORANGE, fontWeight: 700 }}>{t('صفحة تواصل معنا', 'Contact page')}</Link></p></div>
      </div></div>
  </SiteShell>;
}
