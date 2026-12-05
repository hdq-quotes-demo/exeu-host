import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { api, getSession } from '../lib/api';
import { useSupplierStatus } from './SupplierExtras';

type Lang = 'ar' | 'en';
const NAVY = '#0F2A47', ORANGE = '#C0922B', LINE = '#E8ECF2', MUTED = '#4E617C';

const SIDE: [string, string, string, string][] = [['🏠', 'الرئيسية', 'Home', 'supplier-dashboard'], ['📦', 'المنتجات', 'Products', 'supplier-products'], ['📝', 'طلبات العروض', 'RFQ', 'supplier-rfq-inbox'], ['💬', 'الرسائل والاستفسارات', 'Inquiries', 'supplier-messages'], ['🧾', 'الطلبات', 'Orders', 'supplier-orders'], ['📈', 'التحليلات', 'Analytics', 'supplier-analytics'], ['📣', 'التسويق', 'Marketing', 'supplier-plan-billing'], ['🏭', 'ملف المصنع', 'Factory profile', 'supplier-store-settings'], ['⚙️', 'الإعدادات', 'Settings', 'supplier-store-settings']];

export function SupplierShell({ active, title, children }: { active: string; title: string; children: ReactNode }) {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const nav = useNavigate(); const s = getSession(); const L = `/${lang}`;
  const onb = useSupplierStatus(!!s && s.user.role === 'Supplier');
  useEffect(() => { document.documentElement.dir = en ? 'ltr' : 'rtl'; }, [en]);
  if (!s || s.user.role !== 'Supplier') return <Navigate to={`${L}/sign-in`} replace />;
  if (onb && onb.status !== 'Approved') return <Navigate to={`${L}/supplier-welcome`} replace />;
  const t = (a: string, b: string) => (en ? b : a);
  return (
    <div className="sup-root" style={{ display: 'flex', minHeight: '100vh', background: '#F4F6FA', fontFamily: 'Cairo, Inter, sans-serif', direction: en ? 'ltr' : 'rtl', color: NAVY }}>
      <style>{'@media(max-width:700px){.sup-root{flex-direction:column}.sup-side{position:fixed!important;top:0;bottom:0;inset-inline-start:0;width:min(82vw,290px)!important;flex:none!important;height:100dvh!important;z-index:80;transform:translateX(var(--sx));transition:transform .22s;box-shadow:0 0 30px rgba(0,0,0,.4)}.sup-chk:checked~.sup-side{transform:none}.sup-chk:checked~.sup-scrim{display:block}.sup-burger{display:flex!important}.sup-main{padding:62px 12px 60px!important}}.sup-burger{display:none;position:fixed;top:10px;inset-inline-end:10px;z-index:70;width:44px;height:44px;border-radius:12px;background:#0B2F62;color:#E3BC5B;border:1.5px solid #D9B45B;align-items:center;justify-content:center;font-size:22px;cursor:pointer}.sup-scrim{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:75}.sup-chk{position:absolute;opacity:0;pointer-events:none}'}</style><style>{`.sup-side{--sx:${en ? '-105%' : '105%'}}`}</style>
      <input type="checkbox" id="supmenu" className="sup-chk" aria-label="menu" />
      <label htmlFor="supmenu" className="sup-burger" aria-label="menu">☰</label>
      <label htmlFor="supmenu" className="sup-scrim" />
      <aside style={{ width: 230, flex: '0 0 230px', background: NAVY, color: '#fff',  position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }} className="sup-side">
        <Link to={`${L}/home`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', color: '#fff', textDecoration: 'none' }}><img alt="Exeu" src="/img/footer-logo-5.png" style={{ height: 80, width: 'auto', maxWidth: '68%', objectFit: 'contain' }} /><small style={{ fontWeight: 800, color: '#E3BC5B', fontSize: 12 }}>{t('مركز المورد', 'Seller Center')}</small></Link>
        {SIDE.map(([ic, a, b, to], i) => <Link key={i} to={`${L}/${to}`} style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '2px 10px', padding: '10px 12px', borderRadius: 10, textDecoration: 'none', fontWeight: 700, color: to === active ? '#E3BC5B' : '#fff', background: to === active ? 'rgba(227,188,91,.18)' : 'transparent' }}><span>{ic}</span>{en ? b : a}</Link>)}
      </aside>
      <main className="sup-main" style={{ flex: 1, minWidth: 0, padding: '18px 20px 70px' }}>
        <div style={{ fontSize: 24, fontWeight: 900, marginBottom: 14 }}>{title}</div>
        {children}
      </main>
    </div>
  );
}

const card = { background: '#fff', borderRadius: 14, border: `1px solid ${LINE}`, padding: 16 } as const;
const inp = (en: boolean) => ({ width: '100%', boxSizing: 'border-box' as const, padding: '11px 12px', margin: '5px 0', border: '1px solid #D5DCE6', borderRadius: 10, fontSize: 15, fontFamily: 'inherit', direction: (en ? 'ltr' : 'rtl') as 'ltr' | 'rtl' });
const btn = (bg: string, fg = '#fff') => ({ background: bg, color: fg, border: 0, borderRadius: 10, padding: '9px 16px', fontFamily: 'inherit', fontWeight: 800, fontSize: 14, cursor: 'pointer' });

/* ============================ RFQ inbox (4c) ============================ */
interface RfqRow { id: number; title: string; quantity: number; unit: string; details?: string; destinationCountry?: string; createdAt: string; status: string; buyer: string; quoted: boolean; accepted: boolean; declined?: boolean; myQuote?: { unitPrice: number; leadTimeDays: number; note?: string } | null }

export function SupplierRfqInbox() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const t = (a: string, b: string) => (en ? b : a);
  const [rows, setRows] = useState<RfqRow[]>([]); const [msg, setMsg] = useState('');
  const [detail, setDetail] = useState<RfqRow | null>(null); const [quoteFor, setQuoteFor] = useState<RfqRow | null>(null);
  const load = () => api<RfqRow[]>('/supplier/rfqs').then(setRows).catch((e) => setMsg(String((e as Error).message ?? e)));
  useEffect(() => { void load(); }, []);
  const act = (p: Promise<unknown>) => p.then(() => { setMsg(''); void load(); }).catch((e) => setMsg(String((e as Error).message ?? e)));
  const stPill = (r: RfqRow): [string, string, string] => r.accepted ? ['تم قبول عرضك', 'Quote won', '#16A34A'] : r.declined ? ['رفضته', 'Declined', '#B3261E'] : r.quoted ? ['أرسلت عرضًا', 'Quoted', '#2563EB'] : ['بانتظار ردك', 'Awaiting reply', '#B45309'];
  return (
    <SupplierShell active="supplier-rfq-inbox" title={t('طلبات العروض', 'RFQ inbox')}>
      {msg && <div style={{ color: '#B3261E', marginBottom: 10 }}>{msg}</div>}
      {rows.length === 0 && <div style={{ ...card, color: MUTED, textAlign: 'center', padding: 30 }}>{t('مفيش طلبات عروض حاليًا.', 'No quote requests right now.')}</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {rows.map((r) => { const [sa, sb, sc] = stPill(r); return (
          <div key={r.id} style={card}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <b style={{ fontSize: 16 }}>{r.title}</b>
                <div style={{ color: MUTED, fontSize: 13.5, marginTop: 4 }}>{r.buyer} · {new Intl.NumberFormat(en ? 'en' : 'ar-EG').format(r.quantity)} {r.unit}{r.destinationCountry ? ` · ${r.destinationCountry}` : ''} · {new Date(r.createdAt).toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn')}</div>
                {r.myQuote && <div style={{ fontSize: 13.5, marginTop: 6, color: '#2563EB' }}>{t('عرضك:', 'Your quote:')} ${r.myQuote.unitPrice} · {t('التجهيز', 'Lead time')} {r.myQuote.leadTimeDays} {t('يوم', 'days')}</div>}
              </div>
              <span style={{ color: sc, fontWeight: 800, fontSize: 13.5, background: `${sc}14`, padding: '5px 12px', borderRadius: 20 }}>{en ? sb : sa}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
              <button style={btn(NAVY)} onClick={() => setDetail(r)}>{t('التفاصيل', 'Details')}</button>
              {!r.declined && !r.accepted && <button style={btn('#16A34A')} onClick={() => setQuoteFor(r)}>{r.quoted ? t('حدّث عرضك', 'Update quote') : t('قبول وقدّم عرضًا', 'Accept & quote')}</button>}
              {!r.declined && !r.accepted && <button style={btn('#B45309')} onClick={() => { if (window.confirm(t('رفض هذا الطلب؟ (لن يُحذف، لكن يُعلَّم كمرفوض)', 'Decline this request? (kept, marked declined)'))) act(api(`/supplier/rfqs/${r.id}/decline`, { method: 'PUT' })); }}>{t('رفض', 'Decline')}</button>}
              <button style={{ ...btn('#fff', '#B3261E'), border: '1px solid #B3261E' }} onClick={() => { if (window.confirm(t('حذف الطلب من قائمتك؟ (يختفي عندك فقط ويبقى في النظام)', 'Remove this request from your list? (hidden for you only)'))) act(api(`/supplier/rfqs/${r.id}/hide`, { method: 'PUT' })); }}>{t('حذف', 'Delete')}</button>
            </div>
          </div>); })}
      </div>
      {detail && (
        <div onClick={() => setDetail(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,42,71,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 20, maxWidth: 520, width: '100%', maxHeight: '86vh', overflowY: 'auto' }}>
            <b style={{ fontSize: 18 }}>{detail.title}</b>
            <div style={{ display: 'grid', gap: 8, marginTop: 12, fontSize: 14.5 }}>
              <div><b>{t('المشتري:', 'Buyer:')}</b> {detail.buyer}</div>
              <div><b>{t('الكمية:', 'Quantity:')}</b> {new Intl.NumberFormat(en ? 'en' : 'ar-EG').format(detail.quantity)} {detail.unit}</div>
              {detail.destinationCountry && <div><b>{t('بلد التسليم:', 'Destination:')}</b> {detail.destinationCountry}</div>}
              <div><b>{t('التاريخ:', 'Date:')}</b> {new Date(detail.createdAt).toLocaleDateString(en ? 'en-GB' : 'ar-EG-u-nu-latn')}</div>
              {detail.details && <div><b>{t('التفاصيل:', 'Details:')}</b><div style={{ whiteSpace: 'pre-wrap', color: '#334155', marginTop: 4 }}>{detail.details}</div></div>}
              {detail.myQuote && <div style={{ background: '#EFF6FF', borderRadius: 10, padding: 10 }}><b>{t('عرضك المرسل:', 'Your sent quote:')}</b> ${detail.myQuote.unitPrice} / {detail.unit} · {detail.myQuote.leadTimeDays} {t('يوم تجهيز', 'days lead time')}{detail.myQuote.note ? <div style={{ marginTop: 4 }}>{detail.myQuote.note}</div> : null}</div>}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              {!detail.declined && !detail.accepted && <button style={btn('#16A34A')} onClick={() => { setQuoteFor(detail); setDetail(null); }}>{detail.quoted ? t('حدّث عرضك', 'Update quote') : t('قبول وقدّم عرضًا', 'Accept & quote')}</button>}
              <button style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}` }} onClick={() => setDetail(null)}>{t('إغلاق', 'Close')}</button>
            </div>
          </div>
        </div>
      )}
      {quoteFor && <QuoteModal rfq={quoteFor} en={en} onClose={() => setQuoteFor(null)} onDone={() => { setQuoteFor(null); void load(); }} />}
    </SupplierShell>
  );
}

function QuoteModal({ rfq, en, onClose, onDone }: { rfq: RfqRow; en: boolean; onClose: () => void; onDone: () => void }) {
  const t = (a: string, b: string) => (en ? b : a);
  const [price, setPrice] = useState(rfq.myQuote ? String(rfq.myQuote.unitPrice) : '');
  const [days, setDays] = useState(rfq.myQuote ? String(rfq.myQuote.leadTimeDays) : '15');
  const [note, setNote] = useState(rfq.myQuote?.note ?? '');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const save = async () => {
    const p = Number(price); if (!(p > 0)) { setErr(t('اكتب سعر الوحدة بالدولار.', 'Enter the unit price in USD.')); return; }
    setBusy(true); setErr('');
    try { await api(`/supplier/rfqs/${rfq.id}/quotes`, { method: 'POST', body: { unitPrice: p, leadTimeDays: Math.max(1, Math.round(Number(days) || 15)), note } }); onDone(); }
    catch (e) { setErr(String((e as Error).message ?? e)); setBusy(false); }
  };
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,42,71,.45)', zIndex: 1001, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 20, maxWidth: 440, width: '100%' }}>
        <b style={{ fontSize: 18 }}>{t('قدّم عرض سعر', 'Send your quote')}</b>
        <div style={{ color: MUTED, fontSize: 13.5, margin: '4px 0 10px' }}>{rfq.title} · {new Intl.NumberFormat(en ? 'en' : 'ar-EG').format(rfq.quantity)} {rfq.unit}</div>
        <label style={{ display: 'block', marginBottom: 8 }}><div style={{ fontSize: 13, color: MUTED }}>{t('سعر الوحدة (دولار)', 'Unit price (USD)')}</div><input dir="ltr" type="number" min="0" step="0.01" style={inp(en)} value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label style={{ display: 'block', marginBottom: 8 }}><div style={{ fontSize: 13, color: MUTED }}>{t('مدة التجهيز (أيام)', 'Lead time (days)')}</div><input dir="ltr" type="number" min="1" style={inp(en)} value={days} onChange={(e) => setDays(e.target.value)} /></label>
        <label style={{ display: 'block', marginBottom: 8 }}><div style={{ fontSize: 13, color: MUTED }}>{t('ملاحظة (اختياري)', 'Note (optional)')}</div><textarea rows={3} style={{ ...inp(en), resize: 'vertical' }} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {err && <div style={{ color: '#B3261E', fontSize: 13.5, marginBottom: 8 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button disabled={busy} style={{ ...btn(ORANGE), flex: 1 }} onClick={() => void save()}>{t('إرسال العرض', 'Send quote')}</button>
          <button style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}` }} onClick={onClose}>{t('إلغاء', 'Cancel')}</button>
        </div>
      </div>
    </div>
  );
}

/* ============================ Store settings (4d) ============================ */
interface StoreForm { companyNameEn: string; companyNameAr: string; city: string; descriptionEn: string; descriptionAr: string; contactEmail?: string | null; contactPhone?: string | null; mainCategory?: string | null; languages?: string | null; logoUrl?: string | null }

export function SupplierStoreSettings() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const t = (a: string, b: string) => (en ? b : a);
  const sess = getSession();
  const [f, setF] = useState<StoreForm | null>(null);
  const [cats, setCats] = useState<{ id: number; nameAr: string; nameEn: string }[]>([]);
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { api<StoreForm>('/supplier/store').then(setF).catch((e) => setErr(String((e as Error).message ?? e))); api<typeof cats>('/categories').then(setCats).catch(() => undefined); }, []);
  const set = (k: keyof StoreForm) => (e: { target: { value: string } }) => setF((v) => v ? { ...v, [k]: e.target.value } : v);
  const save = async () => {
    if (!f) return; setBusy(true); setErr(''); setMsg('');
    try { await api('/supplier/store', { method: 'PUT', body: f }); setMsg(t('تم الحفظ.', 'Saved.')); }
    catch (e) { setErr(String((e as Error).message ?? e)); } finally { setBusy(false); }
  };
  const upload = async (files?: FileList | null) => {
    const f0 = files?.[0]; if (!f0) return;
    if (f0.size > 5_000_000) { setErr(t('الصورة لازم تكون أقل من 5 ميجا.', 'Image must be under 5 MB.')); return; }
    setBusy(true); setErr('');
    try {
      const fd = new FormData(); fd.append('file', f0);
      const res = await fetch('/api/supplier/upload', { method: 'POST', headers: { Authorization: `Bearer ${sess?.token ?? ''}` }, body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((j as { error?: string }).error || 'upload');
      setF((v) => v ? { ...v, logoUrl: (j as { url: string }).url } : v);
    } catch { setErr(t('فشل رفع الصورة.', 'Image upload failed.')); } finally { setBusy(false); if (file.current) file.current.value = ''; }
  };
  const langs = (f?.languages ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const toggleLang = (code: string) => setF((v) => { if (!v) return v; const cur = (v.languages ?? '').split(',').map((x) => x.trim()).filter(Boolean); const next = cur.includes(code) ? cur.filter((x) => x !== code) : [...cur, code]; return { ...v, languages: next.join(',') }; });
  return (
    <SupplierShell active="supplier-store-settings" title={t('إعدادات المصنع والحساب', 'Factory & account settings')}>
      {!f && !err && <div style={{ ...card, color: MUTED }}>…</div>}
      {err && <div style={{ color: '#B3261E', marginBottom: 10 }}>{err}</div>}
      {f && <>
        <div style={card}>
          <b style={{ fontSize: 18 }}>{t('ملف المصنع', 'Factory profile')}</b>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', margin: '12px 0', flexWrap: 'wrap' }}>
            <div style={{ width: 84, height: 84, borderRadius: 14, background: '#F4F6FA', border: `1px dashed #C7D0DC`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: MUTED, fontSize: 12, textAlign: 'center' }}>
              {f.logoUrl ? <img src={f.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : t('بدون صورة', 'No photo')}
            </div>
            <div>
              <button style={btn(NAVY)} onClick={() => file.current?.click()}>{t('ارفع صورتك / اللوجو', 'Upload your photo / logo')}</button>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void upload(e.target.files)} />
              <div style={{ color: MUTED, fontSize: 12.5, marginTop: 6 }}>{t('بتظهر للمشترين في صفحة مصنعك.', 'Shown to buyers on your factory page.')}</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '0 14px' }}>
            <label>{<Lbl t={t('اسم المصنع (عربي)', 'Factory name (Arabic)')} />}<input style={inp(false)} value={f.companyNameAr} onChange={set('companyNameAr')} /></label>
            <label><Lbl t={t('اسم المصنع (إنجليزي)', 'Factory name (English)')} /><input dir="ltr" style={inp(true)} value={f.companyNameEn} onChange={set('companyNameEn')} /></label>
            <label><Lbl t={t('بريد التواصل', 'Contact email')} /><input dir="ltr" style={inp(true)} value={f.contactEmail ?? ''} onChange={set('contactEmail')} /></label>
            <label><Lbl t={t('الجوال', 'Phone')} /><input dir="ltr" style={inp(true)} value={f.contactPhone ?? ''} onChange={set('contactPhone')} placeholder="01xxxxxxxxx" /></label>
            <label><Lbl t={t('المدينة', 'City')} /><input style={inp(en)} value={f.city} onChange={set('city')} /></label>
            <label><Lbl t={t('الفئة الرئيسية', 'Main category')} />
              <select style={{ ...inp(en), background: '#fff' }} value={f.mainCategory ?? ''} onChange={set('mainCategory')}>
                <option value="">{t('اختر…', 'Choose…')}</option>
                {cats.map((c) => <option key={c.id} value={String(c.id)}>{en ? c.nameEn : c.nameAr}</option>)}
              </select></label>
          </div>
          <div style={{ margin: '8px 0' }}><Lbl t={t('اللغات', 'Languages')} />
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              {[['ar', 'العربية'], ['en', 'English']].map(([code, lbl]) => <label key={code} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14.5 }}><input type="checkbox" checked={langs.includes(code)} onChange={() => toggleLang(code)} />{lbl}</label>)}
            </div></div>
          <label><Lbl t={t('نبذة بالعربي', 'About (Arabic)')} /><textarea rows={3} style={{ ...inp(false), resize: 'vertical' }} value={f.descriptionAr} onChange={set('descriptionAr')} /></label>
          <label><Lbl t={t('نبذة بالإنجليزي', 'About (English)')} /><textarea rows={3} style={{ ...inp(true), resize: 'vertical' }} value={f.descriptionEn} onChange={set('descriptionEn')} /></label>
          <button disabled={busy} style={{ ...btn(ORANGE), marginTop: 8 }} onClick={() => void save()}>{t('حفظ البيانات', 'Save profile')}</button>
          {msg && <span style={{ color: '#16A34A', fontWeight: 700, marginInlineStart: 10 }}>{msg}</span>}
        </div>
        <AccountCard t={t} en={en} email={sess?.user.email ?? ''} />
      </>}
    </SupplierShell>
  );
}

function Lbl({ t }: { t: string }) { return <div style={{ fontSize: 13, color: MUTED, marginTop: 8 }}>{t}</div>; }

function AccountCard({ t, en, email }: { t: (a: string, b: string) => string; en: boolean; email: string }) {
  const [newEmail, setNewEmail] = useState(email); const [pwForEmail, setPwForEmail] = useState('');
  const [curPw, setCurPw] = useState(''); const [newPw, setNewPw] = useState('');
  const [eMsg, setEMsg] = useState(''); const [eErr, setEErr] = useState(''); const [pMsg, setPMsg] = useState(''); const [pErr, setPErr] = useState('');
  const errText = (e: unknown) => { const m = String((e as Error).message ?? e); return m === 'wrong_current_password' ? t('كلمة المرور الحالية غير صحيحة.', 'Current password is wrong.') : m; };
  const saveEmail = async () => {
    setEMsg(''); setEErr('');
    if (!newEmail.includes('@')) { setEErr(t('اكتب بريدًا إلكترونيًا صحيحًا.', 'Enter a valid email.')); return; }
    try { await api('/auth/change-email', { method: 'POST', body: { email: newEmail, currentPassword: pwForEmail } }); setEMsg(t('تم تغيير بريد الدخول. استخدمه في تسجيل الدخول القادم.', 'Login email changed. Use it next time you sign in.')); setPwForEmail(''); }
    catch (e) { setEErr(errText(e)); }
  };
  const savePw = async () => {
    setPMsg(''); setPErr('');
    if (newPw.length < 8) { setPErr(t('كلمة المرور الجديدة 8 أحرف على الأقل.', 'New password must be at least 8 characters.')); return; }
    try { await api('/auth/change-password', { method: 'POST', body: { currentPassword: curPw, newPassword: newPw } }); setPMsg(t('تم تغيير كلمة المرور.', 'Password changed.')); setCurPw(''); setNewPw(''); }
    catch (e) { setPErr(errText(e)); }
  };
  return (
    <div style={{ ...card, marginTop: 14 }}>
      <b style={{ fontSize: 18 }}>{t('حساب الدخول', 'Login account')}</b>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 18, marginTop: 10 }}>
        <div>
          <b style={{ fontSize: 15 }}>{t('اسم المستخدم (البريد الإلكتروني)', 'Username (email)')}</b>
          <input dir="ltr" style={inp(true)} value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <Lbl t={t('كلمة المرور الحالية للتأكيد', 'Current password to confirm')} />
          <input dir="ltr" type="password" style={inp(true)} value={pwForEmail} onChange={(e) => setPwForEmail(e.target.value)} />
          {eErr && <div style={{ color: '#B3261E', fontSize: 13.5 }}>{eErr}</div>}
          {eMsg && <div style={{ color: '#16A34A', fontSize: 13.5, fontWeight: 700 }}>{eMsg}</div>}
          <button style={{ ...btn(NAVY), marginTop: 8 }} onClick={() => void saveEmail()}>{t('تغيير البريد', 'Change email')}</button>
        </div>
        <div>
          <b style={{ fontSize: 15 }}>{t('كلمة المرور', 'Password')}</b>
          <Lbl t={t('كلمة المرور الحالية', 'Current password')} />
          <input dir="ltr" type="password" style={inp(true)} value={curPw} onChange={(e) => setCurPw(e.target.value)} />
          <Lbl t={t('كلمة المرور الجديدة (8 أحرف على الأقل)', 'New password (at least 8 characters)')} />
          <input dir="ltr" type="password" style={inp(true)} value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          {pErr && <div style={{ color: '#B3261E', fontSize: 13.5 }}>{pErr}</div>}
          {pMsg && <div style={{ color: '#16A34A', fontSize: 13.5, fontWeight: 700 }}>{pMsg}</div>}
          <button style={{ ...btn(NAVY), marginTop: 8 }} onClick={() => void savePw()}>{t('تغيير كلمة المرور', 'Change password')}</button>
        </div>
      </div>
    </div>
  );
}
