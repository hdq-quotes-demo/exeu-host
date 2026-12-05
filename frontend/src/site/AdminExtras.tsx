import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { api, getSession } from '../lib/api';
const NAVY = '#0B2F62', ORANGE = '#C0922B', MUTED = '#4E5F7A', LINE = '#E6EAF0';
import type { BannerT } from './siteContent';
import { NY_DEFAULT } from './siteContent';

/**
 * Dashboard tabs added in v20z3: coupons, complaints and inquiries, home banners and ticker, staff users and permissions.
 * Each tab loads and saves through /api/admin/* (see ExtrasController.cs).
 */
type T = (a: string, e: string) => string;
const btn = (bg: string, fg = '#fff'): CSSProperties => ({ background: bg, color: fg, border: 0, borderRadius: 8, padding: '8px 14px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const inp: CSSProperties = { border: `1px solid ${LINE}`, borderRadius: 8, padding: '9px 10px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box', background: '#fff' };
const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, minWidth: 0, boxSizing: 'border-box', maxWidth: '100%', ...style }}>{children}</div>;
const Field = ({ label, children, w }: { label: string; children: ReactNode; w?: number }) => <label style={{ display: 'block', flex: w ? `0 0 ${w}px` : 1, minWidth: 130 }}><div style={{ fontSize: 12.5, color: MUTED, marginBottom: 3 }}>{label}</div>{children}</label>;
const row: CSSProperties = { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 };
const errText = (e: unknown) => String((e as Error).message || '');
const Msg = ({ ok, err }: { ok: string; err: string }) => <>{ok && <div style={{ background: '#DCFCE7', color: '#166534', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{ok}</div>}{err && <div role="alert" style={{ background: '#FEE2E2', color: '#991B1B', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{err}</div>}</>;
async function upload(file: File): Promise<string> {
  const fd = new FormData(); fd.append('file', file);
  const r = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd });
  const j = (await r.json()) as { url?: string; error?: string }; if (!r.ok || !j.url) throw new Error(j.error || 'upload failed'); return j.url;
}

/* ============================ Coupons ============================ */
interface Coupon { id: number; code: string; type: 'percent' | 'fixed'; value: number; target: 'all' | 'email'; email: string; minOrder: number; maxUses: number; perUser: number; used: number; expires: string | null; active: boolean; note: string }
export function CouponsAdmin({ t }: { t: T; en: boolean }) {
  const [list, setList] = useState<Coupon[]>([]); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const load = () => api<Coupon[]>('/admin/coupons').then(setList).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const upd = (i: number, p: Partial<Coupon>) => setList((v) => v.map((c, j) => (j === i ? { ...c, ...p } : c)));
  const add = () => setList((v) => [{ id: 0, code: 'EX' + Math.floor(1000 + Math.random() * 9000), type: 'percent', value: 10, target: 'all', email: '', minOrder: 0, maxUses: 0, perUser: 1, used: 0, expires: null, active: true, note: '' }, ...v]);
  const save = () => { setOk(''); setErr(''); api('/admin/coupons', { method: 'PUT', body: list }).then(() => { setOk(t('تم حفظ الكوبونات.', 'Coupons saved.')); load(); }).catch((e) => setErr(errText(e))); };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('كوبونات الخصم', 'Discount coupons')}</b><div style={{ display: 'flex', gap: 8 }}><button style={btn(NAVY)} onClick={add}>+ {t('كوبون جديد', 'New coupon')}</button><button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button></div></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('الكوبون بيتطبق عند إتمام الطلب. تقدري تخليه لكل العملاء أو لحساب واحد بالبريد الإلكتروني. اضغطي "حفظ" بعد أي تعديل.', 'Coupons apply at checkout. Make one for everyone or for a single account by email. Press Save after any change.')}</p>
    <Msg ok={ok} err={err} />
    {list.length === 0 && <div style={{ color: MUTED, padding: 20, textAlign: 'center' }}>{t('لسه مفيش كوبونات.', 'No coupons yet.')}</div>}
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 12 }}>{list.map((c, i) => <div key={i} style={{ border: `1px solid ${c.active ? LINE : '#F3C6C6'}`, borderRadius: 12, padding: 12, opacity: c.active ? 1 : 0.7 }}>
      <div style={row}>
        <Field label={t('الكود', 'Code')} w={160}><input style={{ ...inp, direction: 'ltr', fontWeight: 800, letterSpacing: 1 }} value={c.code} onChange={(e) => upd(i, { code: e.target.value.toUpperCase() })} /></Field>
        <Field label={t('نوع الخصم', 'Type')} w={150}><select style={inp} value={c.type} onChange={(e) => upd(i, { type: e.target.value as Coupon['type'] })}><option value="percent">{t('نسبة %', 'Percent %')}</option><option value="fixed">{t('مبلغ ثابت (ج.م)', 'Fixed amount (EGP)')}</option></select></Field>
        <Field label={t('قيمة الخصم', 'Value')} w={110}><input style={inp} type="number" min={0} value={c.value} onChange={(e) => upd(i, { value: Number(e.target.value) })} /></Field>
        <Field label={t('ينطبق على', 'Applies to')} w={170}><select style={inp} value={c.target} onChange={(e) => upd(i, { target: e.target.value as Coupon['target'] })}><option value="all">{t('كل العملاء', 'Everyone')}</option><option value="email">{t('حساب محدد', 'One account')}</option></select></Field>
        {c.target === 'email' && <Field label={t('بريد الحساب', 'Account email')}><input style={{ ...inp, direction: 'ltr' }} value={c.email} onChange={(e) => upd(i, { email: e.target.value })} /></Field>}
      </div>
      <div style={row}>
        <Field label={t('حد أدنى للطلب (ج.م)', 'Min order (EGP)')} w={150}><input style={inp} type="number" min={0} value={c.minOrder} onChange={(e) => upd(i, { minOrder: Number(e.target.value) })} /></Field>
        <Field label={t('أقصى استخدام (0 = بلا حد)', 'Max uses (0 = no limit)')} w={170}><input style={inp} type="number" min={0} value={c.maxUses} onChange={(e) => upd(i, { maxUses: Number(e.target.value) })} /></Field>
        <Field label={t('مرات لكل عميل (0 = بلا حد)', 'Uses per customer (0 = no limit)')} w={190}><input style={inp} type="number" min={0} value={c.perUser} onChange={(e) => upd(i, { perUser: Number(e.target.value) })} /></Field>
        <Field label={t('ينتهي في', 'Expires')} w={160}><input style={inp} type="date" value={c.expires ?? ''} onChange={(e) => upd(i, { expires: e.target.value || null })} /></Field>
        <Field label={t('ملاحظة داخلية', 'Internal note')}><input style={inp} value={c.note} onChange={(e) => upd(i, { note: e.target.value })} /></Field>
      </div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={c.active} onChange={(e) => upd(i, { active: e.target.checked })} />{t('مفعّل', 'Active')}</label>
        <span style={{ color: MUTED, fontSize: 13 }}>{t('اتستخدم', 'Used')}: <b>{c.used}</b></span>
        <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', marginInlineStart: 'auto' }} onClick={() => setList((v) => v.filter((_, j) => j !== i))}>{t('حذف', 'Delete')}</button>
      </div></div>)}</div>
  </Card>;
}

/* ============================ Complaints & inquiries ============================ */
interface Ticket { id: number; type: 'complaint' | 'inquiry' | 'password'; name: string; email: string; phone: string; orderNo: string; subject: string; message: string; status: 'new' | 'progress' | 'resolved' | 'closed'; reply: string; createdAt: string }
export const TICKET_STATUS: Record<string, [string, string, string]> = { new: ['جديد', 'New', '#E5392B'], progress: ['قيد المعالجة', 'In progress', '#D97706'], resolved: ['تم الحل', 'Resolved', '#16A34A'], closed: ['مغلق', 'Closed', '#64748B'] };
function TempPw({ id, t, onDone }: { id: number; t: T; onDone: () => void }) {
  const [r, setR] = useState<{ password: string; phone: string; name: string } | null>(null); const [err, setErr] = useState(''); const [owner, setOwner] = useState(true);
  useEffect(() => { api<{ owner: boolean }>('/admin/me').then((m) => setOwner(m.owner)).catch(() => undefined); }, []);
  const wa = (p: string) => { let d = p.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '20' + d.slice(1); return d; };
  const gen = () => { setErr(''); api<{ password: string; phone: string; name: string }>(`/admin/tickets/${id}/temp-password`, { method: 'POST' }).then((x) => { setR(x); onDone(); }).catch((e) => setErr(errText(e))); };
  return <div style={{ background: '#FBF5E6', border: '1px solid #FED7AA', borderRadius: 10, padding: 12, margin: '10px 0' }}>
    {!r && (owner ? <><div style={{ fontSize: 13.5, marginBottom: 8, color: '#7C2D12' }}>{t('هيتولد كلمة مرور مؤقتة جديدة للعميل وتظهر هنا مرة واحدة، وتبعتها له على الواتساب.', 'A new temporary password is generated for the customer and shown here once. Send it to them on WhatsApp.')}</div><button data-testid="gen-temp-pw" style={btn(ORANGE)} onClick={gen}>{t('توليد كلمة مرور مؤقتة', 'Generate temporary password')}</button></> : <div style={{ fontSize: 13.5, color: '#7C2D12' }}>{t('تعيين كلمة المرور من صلاحية مالك الحساب فقط.', 'Only the owner admin can set passwords.')}</div>)}
    {r && <><div style={{ fontSize: 13.5, color: '#7C2D12' }}>{t('كلمة المرور المؤقتة (بتظهر مرة واحدة):', 'Temporary password (shown once):')}</div>
      <div data-testid="temp-pw" dir="ltr" style={{ fontFamily: 'monospace', fontSize: 20, fontWeight: 800, margin: '6px 0', color: NAVY }}>{r.password}</div>
      <a data-testid="temp-pw-wa" target="_blank" rel="noreferrer" style={{ ...btn('#16A34A'), display: 'inline-block', textDecoration: 'none' }} href={`https://wa.me/${wa(r.phone)}?text=${encodeURIComponent(`مرحبًا ${r.name}، كلمة المرور المؤقتة لحسابك في إكسيو: ${r.password}\nسجّل دخولك بها.`)}`}>{t('إرسال على الواتساب', 'Send on WhatsApp')}</a></>}
    <Msg ok="" err={err} />
  </div>;
}
export function TicketsAdmin({ t, en }: { t: T; en: boolean }) {
  const [list, setList] = useState<Ticket[]>([]); const [f, setF] = useState(''); const [type, setType] = useState(''); const [open, setOpen] = useState(0); const [reply, setReply] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const load = () => api<Ticket[]>('/admin/tickets').then(setList).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const rows = list.filter((x) => (!f || x.status === f) && (!type || x.type === type));
  const cur = list.find((x) => x.id === open);
  const save = (id: number, status?: string) => { setErr(''); setOk(''); api(`/admin/tickets/${id}`, { method: 'PUT', body: { status, reply } }).then(() => { setOk(t('تم الحفظ.', 'Saved.')); load(); }).catch((e) => setErr(errText(e))); };
  const del = (id: number) => { if (window.confirm(t('حذف الطلب نهائيًا؟', 'Delete this ticket permanently?'))) api(`/admin/tickets/${id}`, { method: 'DELETE' }).then(() => { setOpen(0); load(); }).catch((e) => setErr(errText(e))); };
  const st = (s: string) => <span style={{ background: TICKET_STATUS[s][2], color: '#fff', borderRadius: 99, padding: '2px 10px', fontSize: 12, fontWeight: 800 }}>{en ? TICKET_STATUS[s][1] : TICKET_STATUS[s][0]}</span>;
  return <Card>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}><b style={{ fontSize: 18, marginInlineEnd: 'auto' }}>{t('الشكاوى والاستفسارات', 'Complaints and inquiries')} ({list.length})</b>
      <select style={{ ...inp, width: 150 }} value={type} onChange={(e) => setType(e.target.value)}><option value="">{t('الكل', 'All types')}</option><option value="complaint">{t('شكاوى', 'Complaints')}</option><option value="inquiry">{t('استفسارات', 'Inquiries')}</option><option value="password">{t('طلبات كلمة المرور', 'Password requests')}</option></select>
      <select style={{ ...inp, width: 160 }} value={f} onChange={(e) => setF(e.target.value)}><option value="">{t('كل الحالات', 'All statuses')}</option>{Object.entries(TICKET_STATUS).map(([k, v]) => <option key={k} value={k}>{en ? v[1] : v[0]}</option>)}</select></div>
    <Msg ok={ok} err={err} />
    {rows.length === 0 && <div style={{ color: MUTED, padding: 24, textAlign: 'center' }}>{t('مفيش طلبات.', 'Nothing here.')}</div>}
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 8 }}>{rows.map((x) => <div key={x.id} style={{ border: `1px solid ${open === x.id ? ORANGE : LINE}`, borderRadius: 12 }}>
      <button onClick={() => { setOpen(open === x.id ? 0 : x.id); setReply(x.reply); setOk(''); setErr(''); }} style={{ all: 'unset', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '10px 12px', cursor: 'pointer', width: 'calc(100% - 24px)' }}>
        <b>#{x.id}</b><span style={{ background: x.type === 'complaint' ? '#FEE2E2' : x.type === 'password' ? '#FFEDD5' : '#E0F2FE', color: x.type === 'complaint' ? '#991B1B' : x.type === 'password' ? '#9A3412' : '#075985', borderRadius: 6, padding: '1px 8px', fontSize: 12, fontWeight: 700 }}>{x.type === 'complaint' ? t('شكوى', 'Complaint') : x.type === 'password' ? t('كلمة مرور', 'Password') : t('استفسار', 'Inquiry')}</span>
        <span style={{ fontWeight: 700 }}>{x.subject || x.message.slice(0, 50)}</span><span style={{ color: MUTED, fontSize: 13 }}>{x.name}</span><span style={{ marginInlineStart: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ color: MUTED, fontSize: 12 }}>{new Date(x.createdAt).toLocaleDateString(en ? 'en-GB' : 'ar-EG')}</span>{st(x.status)}</span></button>
      {open === x.id && cur && <div style={{ padding: '4px 14px 14px', borderTop: `1px solid ${LINE}` }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13.5, margin: '8px 0', color: '#334155' }}><span>✉ <a href={`mailto:${x.email}`} style={{ color: ORANGE }}>{x.email}</a></span>{x.phone && <span>☎ <span dir="ltr">{x.phone}</span> · <a style={{ color: '#15803D', fontWeight: 700 }} target="_blank" rel="noreferrer" href={`https://wa.me/${x.phone.replace(/\D/g, '')}`}>WhatsApp</a></span>}{x.orderNo && <span>{t('رقم الطلب', 'Order')}: <b>{x.orderNo}</b></span>}</div>
        <div style={{ background: '#F6F8FB', borderRadius: 10, padding: 12, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>{x.message}</div>
        {x.type === 'password' && <TempPw id={x.id} t={t} onDone={load} />}
        <Field label={t('ردّنا / ملاحظات (بيظهر للعميل في متابعة الطلب)', 'Our reply / notes (shown to the customer when they track the ticket)')}><textarea style={{ ...inp, minHeight: 80 }} value={reply} onChange={(e) => setReply(e.target.value)} /></Field>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{Object.entries(TICKET_STATUS).map(([k, v]) => <button key={k} style={btn(x.status === k ? v[2] : '#fff', x.status === k ? '#fff' : v[2])} onClick={() => save(x.id, k)}>{en ? v[1] : v[0]}</button>)}
          <button style={btn(NAVY)} onClick={() => save(x.id)}>{t('حفظ الرد فقط', 'Save reply only')}</button><button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', marginInlineStart: 'auto' }} onClick={() => del(x.id)}>{t('حذف', 'Delete')}</button></div>
      </div>}</div>)}</div>
  </Card>;
}

function lum(h: string) { const n = parseInt(h.slice(1), 16); const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); }
function contrast(a: string, b: string) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
type NYS = { enabled: boolean; titleAr: string; titleEn: string; btnAr: string; btnEn: string; link: string; endDate: string; textColor?: string; bgColor?: string };
function NewYearAdmin({ t }: { t: T }) {
  const [v, setV] = useState<NYS>({ ...NY_DEFAULT }); const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [api404, setApi404] = useState(false);
  useEffect(() => { api<Partial<NYS>>('/admin/new-year').then((r) => setV({ ...NY_DEFAULT, ...r })).catch(() => setApi404(true)); }, []);
  const set = (p: Partial<NYS>) => setV((x) => ({ ...x, ...p }));
  const save = () => { setOk(''); setErr(''); api('/admin/new-year', { method: 'PUT', body: v }).then(() => setOk(t('تم الحفظ. القسم بيتغيّر في الموقع بعد تحديث الصفحة.', 'Saved. The home section updates after a page refresh.'))).catch((e) => setErr(errText(e))); };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('قسم رأس السنة 2027 (الصفحة الرئيسية)', 'New Year 2027 section (home page)')}</b><button data-testid="ny-save" style={btn(ORANGE)} disabled={api404} onClick={save}>{t('حفظ', 'Save')}</button></div>
    {api404 && <p style={{ color: '#B45309', fontSize: 13.5 }}>{t('الحفظ مش متاح لسه: الخادم محتاج تحديث. القسم شغال بالنصوص الافتراضية.', 'Saving is not available yet: the server needs an update. The section shows its default texts.')}</p>}
    <Msg ok={ok} err={err} />
    <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, margin: '6px 0' }}><input type="checkbox" checked={v.enabled} onChange={(e) => set({ enabled: e.target.checked })} />{t('إظهار القسم في الصفحة الرئيسية', 'Show on the home page')}</label>
    <div style={row}><Field label={t('العنوان (عربي)', 'Title (AR)')}><input style={inp} maxLength={120} value={v.titleAr} onChange={(e) => set({ titleAr: e.target.value })} /></Field><Field label={t('العنوان (إنجليزي)', 'Title (EN)')}><input style={inp} maxLength={120} value={v.titleEn} onChange={(e) => set({ titleEn: e.target.value })} /></Field></div>
    <div style={row}><Field label={t('زر (عربي)', 'Button (AR)')} w={170}><input style={inp} maxLength={60} value={v.btnAr} onChange={(e) => set({ btnAr: e.target.value })} /></Field><Field label={t('زر (إنجليزي)', 'Button (EN)')} w={170}><input style={inp} maxLength={60} value={v.btnEn} onChange={(e) => set({ btnEn: e.target.value })} /></Field><Field label={t('الرابط', 'Link')}><input style={inp} placeholder="/ar/rfq" dir="ltr" value={v.link} onChange={(e) => set({ link: e.target.value })} /></Field></div>
    <div style={row}><Field label={t('يختفي بعد تاريخ (اختياري)', 'Hide after date (optional)')} w={200}><input type="date" style={inp} value={v.endDate} onChange={(e) => set({ endDate: e.target.value })} /></Field><Field label={t('لون النص', 'Text colour')} w={110}><input type="color" style={{ ...inp, padding: 2, height: 38 }} value={v.textColor || '#ffffff'} onChange={(e) => set({ textColor: e.target.value })} /></Field><Field label={t('لون الخلفية', 'Background colour')} w={110}><input type="color" style={{ ...inp, padding: 2, height: 38 }} value={v.bgColor || '#0f3363'} onChange={(e) => set({ bgColor: e.target.value })} /></Field><button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, alignSelf: 'end' }} onClick={() => set({ textColor: undefined, bgColor: undefined })}>{t('الألوان الافتراضية', 'Default colours')}</button></div>
  </Card>;
}
/* ============================ Home banners and ticker ============================ */
function WhatsAppAdmin({ t }: { t: T }) {
  const [n, setN] = useState('201000000000'); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<{ ticker: { ar: string[]; en: string[] } }>('/admin/banners').then((r) => { const l = r.ticker.en.find((x) => x.startsWith('__wa:')); if (l) setN(l.slice(5)); }).catch(() => undefined); }, []);
  const save = () => { setOk(''); setErr(''); const d = n.replace(/\D/g, ''); if (d.length < 8 || d.length > 15) { setErr(t('اكتب الرقم بالصيغة الدولية بدون + (مثال 201000000000).', 'Use international format without + (e.g. 201000000000).')); return; }
    api<{ ticker: { ar: string[]; en: string[] } }>('/admin/banners').then((r) => api('/admin/home-ticker', { method: 'PUT', body: { ar: r.ticker.ar, en: [...r.ticker.en.filter((x) => !x.startsWith('__wa:')), '__wa:' + d] } })).then(() => setOk(t('تم الحفظ. الأيقونة بتتحدث بعد تحديث الصفحة.', 'Saved. The icon updates after a refresh.'))).catch((e) => setErr(errText(e))); };
  return <Card><b style={{ fontSize: 18 }}>{t('رقم واتساب الموقع (الأيقونة النابضة)', 'Site WhatsApp number (pulsing icon)')}</b>
    <p style={{ color: MUTED, fontSize: 13.5 }}>{t('اكتب الرقم بالصيغة الدولية بدون + (مثال 201000000000). الرقم الحالي مؤقت.', 'International format without + (e.g. 201000000000). The current number is a placeholder.')}</p>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><input dir="ltr" value={n} onChange={(e) => setN(e.target.value)} style={{ flex: 1, minWidth: 180, padding: '10px 12px', border: '1px solid #D0D7E2', borderRadius: 10 }} /><button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button></div>
    {ok && <p style={{ color: '#15803D' }}>{ok}</p>}{err && <p style={{ color: '#B91C1C' }}>{err}</p>}</Card>;
}
export function BannersAdmin({ t }: { t: T; en: boolean }) {
  const [list, setList] = useState<BannerT[]>([]); const [tk, setTk] = useState({ ar: '', en: '' }); const [wa, setWa] = useState(''); const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api<{ banners: BannerT[]; ticker: { ar: string[]; en: string[] } }>('/admin/banners').then((r) => { setList(r.banners); setWa(r.ticker.en.find((x) => x.startsWith('__wa:')) || ''); setTk({ ar: r.ticker.ar.join('\n'), en: r.ticker.en.filter((x) => !x.startsWith('__wa:')).join('\n') }); }).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const upd = (i: number, p: Partial<BannerT>) => setList((v) => v.map((b, j) => (j === i ? { ...b, ...p } : b)));
  const add = () => setList((v) => [...v, { id: 0, imageUrl: '', titleAr: '', titleEn: '', subAr: '', subEn: '', buttonAr: 'تسوّق الآن', buttonEn: 'Shop now', link: '/ar/products', active: true }]);
  const move = (i: number, d: number) => setList((v) => { const a = [...v]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const pick = async (i: number, f?: File) => { if (!f) return; setBusy(true); setErr(''); try { upd(i, { imageUrl: await upload(f) }); } catch (e) { setErr(errText(e)); } setBusy(false); };
  const save = () => { setOk(''); setErr(''); const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    api('/admin/banners', { method: 'PUT', body: list }).then(() => api('/admin/home-ticker', { method: 'PUT', body: { ar: lines(tk.ar), en: [...lines(tk.en), ...(wa ? [wa] : [])] } })).then(() => { setOk(t('تم الحفظ. التغيير بيظهر في الصفحة الرئيسية بعد تحديث الصفحة.', 'Saved. The home page shows it after a refresh.')); load(); }).catch((e) => setErr(errText(e))); };
  return <><WhatsAppAdmin t={t} /><HeroAdmin t={t} /><NewYearAdmin t={t} /><Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('بانرات الصفحة الرئيسية', 'Home page banners')}</b><div style={{ display: 'flex', gap: 8 }}><button style={btn(NAVY)} onClick={add}>+ {t('بانر جديد', 'New banner')}</button><button style={btn(ORANGE)} disabled={busy} onClick={save}>{t('حفظ', 'Save')}</button></div></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('البانرات بتظهر في الصفحة الرئيسية تحت الهيدر بالترتيب ده وبتتحرك لوحدها. لو مفيش بانرات مفعّلة، الصفحة بتفضل زي التصميم الأصلي. الصورة الأفضل عرضها 1600×500 تقريبًا.', 'Banners show on the home page under the header in this order and rotate by themselves. With no active banner the page stays as the original design. Best image size is about 1600×500.')}</p>
    <Msg ok={ok} err={err} />
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 12 }}>{list.map((b, i) => <div key={i} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 12, opacity: b.active ? 1 : 0.65 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: '0 0 200px' }}>{b.imageUrl ? <img alt="" src={b.imageUrl} style={{ width: 200, height: 90, objectFit: 'cover', borderRadius: 8, border: `1px solid ${LINE}` }} /> : <div style={{ width: 200, height: 90, borderRadius: 8, background: '#F1F5F9', display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13 }}>{t('بدون صورة', 'No image')}</div>}
          <label style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, display: 'inline-block', marginTop: 6 }}>{t('اختر صورة', 'Choose image')}<input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => void pick(i, e.target.files?.[0])} /></label></div>
        <div style={{ flex: 1, minWidth: 240 }}>
          <div style={row}><Field label={t('العنوان (عربي)', 'Title (AR)')}><input style={inp} value={b.titleAr} onChange={(e) => upd(i, { titleAr: e.target.value })} /></Field><Field label={t('العنوان (إنجليزي)', 'Title (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={b.titleEn} onChange={(e) => upd(i, { titleEn: e.target.value })} /></Field></div>
          <div style={row}><Field label={t('سطر فرعي (عربي)', 'Subtitle (AR)')}><input style={inp} value={b.subAr} onChange={(e) => upd(i, { subAr: e.target.value })} /></Field><Field label={t('سطر فرعي (إنجليزي)', 'Subtitle (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={b.subEn} onChange={(e) => upd(i, { subEn: e.target.value })} /></Field></div>
          <div style={row}><Field label={t('زر (عربي)', 'Button (AR)')} w={150}><input style={inp} value={b.buttonAr} onChange={(e) => upd(i, { buttonAr: e.target.value })} /></Field><Field label={t('زر (إنجليزي)', 'Button (EN)')} w={150}><input style={{ ...inp, direction: 'ltr' }} value={b.buttonEn} onChange={(e) => upd(i, { buttonEn: e.target.value })} /></Field><Field label={t('الرابط عند الضغط', 'Link')}><input style={{ ...inp, direction: 'ltr' }} placeholder="/ar/products" value={b.link} onChange={(e) => upd(i, { link: e.target.value })} /></Field></div>
          <div style={row}><Field label={t('لون النص', 'Text colour')} w={120}><input type="color" style={{ ...inp, padding: 2, height: 38 }} value={b.textColor || '#ffffff'} onChange={(e) => upd(i, { textColor: e.target.value })} /></Field><Field label={t('لون الخلفية', 'Background colour')} w={120}><input type="color" style={{ ...inp, padding: 2, height: 38 }} value={b.bgColor || '#0B2F62'} onChange={(e) => upd(i, { bgColor: e.target.value })} /></Field><Field label={t('كثافة الطبقة', 'Overlay')} w={140}><input type="range" min="0" max="1" step="0.05" value={b.overlay ?? 0.78} onChange={(e) => upd(i, { overlay: Number(e.target.value) })} /></Field>{contrast(b.textColor || '#ffffff', b.bgColor || '#0B2F62') < 3.5 && <span style={{ color: '#B91C1C', fontSize: 12.5, alignSelf: 'center' }}>{t('الألوان دي قريبة من بعض والنص هيبان بصعوبة', 'These colours are too close; the text will be hard to read')}</span>}</div>
        </div></div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={b.active} onChange={(e) => upd(i, { active: e.target.checked })} />{t('ظاهر', 'Visible')}</label>
        <button style={btn('#fff', NAVY)} onClick={() => move(i, -1)}>↑</button><button style={btn('#fff', NAVY)} onClick={() => move(i, 1)}>↓</button>
        <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', marginInlineStart: 'auto' }} onClick={() => setList((v) => v.filter((_, j) => j !== i))}>{t('حذف', 'Delete')}</button></div></div>)}
      {list.length === 0 && <div style={{ color: MUTED, padding: 16, textAlign: 'center' }}>{t('مفيش بانرات. اضغطي "بانر جديد".', 'No banners yet. Press "New banner".')}</div>}</div>
    <hr style={{ border: 0, borderTop: `1px solid ${LINE}`, margin: '18px 0' }} />
    <b style={{ fontSize: 16 }}>{t('شريط الإعلانات المتحرك (فوق الهيدر)', 'Announcement ticker (above the header)')}</b>
    <p style={{ color: MUTED, fontSize: 13.5 }}>{t('سطر لكل إعلان. سيبيه فاضي عشان تفضل النصوص الأصلية.', 'One line per message. Leave empty to keep the original texts.')}</p>
    <div style={row}><Field label={t('العربي', 'Arabic')}><textarea style={{ ...inp, minHeight: 90 }} value={tk.ar} onChange={(e) => setTk({ ...tk, ar: e.target.value })} /></Field><Field label={t('الإنجليزي', 'English')}><textarea style={{ ...inp, minHeight: 90, direction: 'ltr' }} value={tk.en} onChange={(e) => setTk({ ...tk, en: e.target.value })} /></Field></div>
    <TickerStyleAdmin t={t} />
  </Card></>;
}

function TickerStyleAdmin({ t }: { t: T }) {
  const [v, setV] = useState({ bg: '#0B2F62', text: '#FFFFFF', accent: '#E3BC5B' }); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<{ tickerStyle?: { bg?: string; text?: string; accent?: string } }>('/admin/site-design').then((r) => { if (r.tickerStyle) setV((o) => ({ bg: r.tickerStyle!.bg || o.bg, text: r.tickerStyle!.text || o.text, accent: r.tickerStyle!.accent || o.accent })); }).catch(() => undefined); }, []);
  const save = () => { setOk(''); setErr(''); api('/admin/site-design', { method: 'PUT', body: { tickerStyle: v } }).then(() => setOk(t('تم حفظ الألوان. تظهر بعد تحديث الصفحة.', 'Colours saved. They show after a refresh.'))).catch((e) => setErr(String((e as Error).message ?? e))); };
  return <div style={{ marginTop: 10 }}>
    <b style={{ fontSize: 14.5 }}>{t('ألوان الشريط', 'Ticker colours')}</b>
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8, alignItems: 'end' }}>
      {([[t('الخلفية', 'Background'), 'bg'], [t('النص', 'Text'), 'text'], [t('لون التمييز', 'Accent'), 'accent']] as [string, 'bg' | 'text' | 'accent'][]).map(([lbl, k]) => <label key={k} style={{ fontSize: 12, color: '#6B7A90' }}>{lbl}<input type="color" aria-label={lbl} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value.toUpperCase() })} style={{ display: 'block', width: 56, height: 38, padding: 2, border: '1px solid #E6EAF0', borderRadius: 8, background: '#fff' }} /></label>)}
      <span style={{ height: 38, display: 'inline-flex', alignItems: 'center', borderRadius: 8, padding: '0 14px', fontWeight: 700, background: v.bg, color: v.text, fontSize: 13 }}>{t('معاينة', 'Preview')} <span style={{ color: v.accent, marginInlineStart: 8 }}>◆</span></span>
      <button style={btn(ORANGE)} onClick={save}>{t('حفظ الألوان', 'Save colours')}</button>
    </div>
    {ok && <p style={{ color: '#15803D', margin: '6px 0 0' }}>{ok}</p>}{err && <p style={{ color: '#B91C1C', margin: '6px 0 0' }}>{err}</p>}
  </div>;
}

interface HomeSecCfg { id: string; visible: boolean; count: number; titleAr?: string; titleEn?: string; accent?: string; bgColor?: string }
const HOME_SECS: [string, string, string][] = [
  ['browse', 'تصفح المزيد', 'Browse more'], ['look', 'قد تبحث عن', 'You may be looking for'], ['ready', 'جاهز للشحن', 'Ready to ship'], ['rank', 'الأعلى تصنيفًا', 'Top ranking'],
  ['rfq', 'بانر طلب عرض السعر', 'RFQ banner'], ['new', 'وصل حديثًا', 'New arrivals'], ['custom', 'منتجات قابلة للتخصيص', 'Customized products'], ['svc', 'خدمات للأعمال', 'Business services'],
  ['trust', 'ضمان التجارة', 'Trade Assurance'], ['sup', 'موردون موثّقون', 'Verified suppliers'], ['people', 'بانر الأشخاص', 'People banner'], ['rec', 'مقترح لك', 'Recommended for you'],
  ['reg', 'التوريد حسب المنطقة', 'Regional sourcing'], ['close', 'البانر الختامي', 'Closing banner']];

/** Home sections of the site: order, visibility and product counts, stored in site.design. */
export function SiteHomeSectionsAdmin({ t, en }: { t: T; en: boolean }) {
  const [list, setList] = useState<HomeSecCfg[] | null>(null); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<{ homeSections?: HomeSecCfg[] }>('/admin/site-design').then((r) => {
    const saved = r.homeSections ?? [];
    const known = new Set(HOME_SECS.map(([id]) => id));
    const merged = [...saved.filter((x) => known.has(x.id)), ...HOME_SECS.filter(([id]) => !saved.some((x) => x.id === id)).map(([id]) => ({ id, visible: true, count: 16 }))];
    setList(merged);
  }).catch((e) => { setErr(String((e as Error).message ?? e)); setList([]); }); }, []);
  const upd = (i: number, p2: Partial<HomeSecCfg>) => setList((v) => (v ?? []).map((s, j) => (j === i ? { ...s, ...p2 } : s)));
  const move = (i: number, d: number) => setList((v) => { const a = [...(v ?? [])]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const save = () => { setOk(''); setErr(''); api('/admin/site-design', { method: 'PUT', body: { homeSections: list } }).then(() => setOk(t('تم الحفظ. الرئيسية بتتغير بعد تحديث الصفحة.', 'Saved. The home page changes after a refresh.'))).catch((e) => setErr(String((e as Error).message ?? e))); };
  const name = (id: string) => { const f = HOME_SECS.find(([x]) => x === id); return en ? f?.[2] ?? id : f?.[1] ?? id; };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('أقسام الصفحة الرئيسية: الترتيب والظهور وعدد المنتجات', 'Home sections: order, visibility and product counts')}</b><button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button></div>
    <p style={{ color: '#6B7A90', fontSize: 13.5, lineHeight: 1.8 }}>{t('حرّكي الأسهم عشان تغيّري ترتيب الأقسام في الرئيسية، اطفي أي قسم، وحددي عدد المنتجات في كل سطر.', 'Use the arrows to reorder home sections, switch any section off, and set how many products each row shows.')}</p>
    {ok && <div style={{ background: '#DCFCE7', color: '#166534', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{ok}</div>}{err && <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{err}</div>}
    {list === null ? '…' : <div style={{ display: 'grid', gap: 8 }}>{list.map((s, i) => <div key={s.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', border: `1px solid ${s.visible ? '#E6EAF0' : '#F3D6D6'}`, background: s.visible ? '#fff' : '#FDF6F6', borderRadius: 12, padding: '8px 10px' }}>
      <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
        <button aria-label="up" disabled={i === 0} onClick={() => move(i, -1)} style={{ ...btn('#fff', NAVY), border: '1px solid #E6EAF0', padding: '1px 7px', fontSize: 11, opacity: i === 0 ? 0.35 : 1 }}>↑</button>
        <button aria-label="down" disabled={i === list.length - 1} onClick={() => move(i, 1)} style={{ ...btn('#fff', NAVY), border: '1px solid #E6EAF0', padding: '1px 7px', fontSize: 11, opacity: i === list.length - 1 ? 0.35 : 1 }}>↓</button>
      </span>
      <b style={{ flex: 1, minWidth: 140, fontSize: 14.5 }}>{name(s.id)}</b>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13 }}><input type="checkbox" checked={s.visible} onChange={(e) => upd(i, { visible: e.target.checked })} style={{ width: 18, height: 18 }} />{t('ظاهر', 'Visible')}</label>
      <label style={{ fontSize: 12, color: '#6B7A90' }}>{t('عدد المنتجات', 'Products')} <input type="number" min={0} max={100} disabled={!s.visible} value={s.count} onChange={(e) => upd(i, { count: Number(e.target.value) })} style={{ ...inp, width: 76, textAlign: 'center' }} /></label>
    </div>)}</div>}
  </Card>;
}

/* ============================ Header / menu / footer order ============================ */
interface DL { id: string; visible: boolean }
const HEADER_LINKS: [string, string, string][] = [['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['جاهز للشحن', 'Ready to ship', 'products'], ['تخصيص سريع', 'Fast customization', 'fast-customization'], ['الأعلى تقييمًا', 'Top ranking', 'top-ranking'], ['مصانع موثّقة', 'Verified factories', 'supplier-search'], ['طلب عروض أسعار', 'Request for quotation', 'rfq'], ['المقالات', 'Articles', 'articles'], ['الخدمات', 'Services', 'category/services'], ['بيع على إكسيو', 'Sell on Exeu', 'sell-plans']];
const MENU_TOP: [string, string, string][] = [['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['الباقات', 'Plans', 'sell-plans'], ['الخدمات', 'Services', 'category/services'], ['سياسة الشحن والتوصيل', 'Shipping & delivery', 'shipping'], ['سياسة الخصوصية', 'Privacy policy', 'privacy']];
const MENU_PROG: [string, string, string][] = [['الرئيسية', 'Home', 'home'], ['كل المنتجات', 'All products', 'products'], ['الموردون', 'Suppliers', 'supplier-search'], ['اطلب عرض سعر', 'Request a quote', 'rfq'], ['الأعلى تصنيفًا', 'Top ranking', 'top-ranking'], ['تخصيص سريع', 'Fast customization', 'fast-customization'], ['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['الطلبات والتتبع', 'Orders & tracking', 'orders-tracking'], ['السلة', 'Cart', 'shopping-cart'], ['الرسائل', 'Messages', 'messenger'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['المقالات', 'Articles', 'articles']];
const FOOT_COLS: { ar: string; en: string; links: [string, string, string][] }[] = [
  { ar: 'الشركة', en: 'Company', links: [['الرئيسية', 'Home', 'home'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['المقالات', 'Articles', 'articles'], ['الخدمات', 'Services', 'category/services'], ['البحث بالصورة', 'Search by image', 'image-search']] },
  { ar: 'للمشترين', en: 'For buyers', links: [['الفئات', 'Categories', 'categories'], ['تصفح المنتجات', 'Browse products', 'products'], ['الموردون', 'Suppliers', 'region-suppliers'], ['طلب عروض أسعار', 'Request for quotation', 'rfq'], ['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['تتبع الطلبات', 'Track orders', 'orders-tracking']] },
  { ar: 'للموردين', en: 'For suppliers', links: [['كن موردًا', 'Become a supplier', 'become-supplier'], ['بِع على إكسيو', 'Sell on Exeu', 'sell-plans'], ['الباقات والأسعار', 'Plans & pricing', 'sell-plans'], ['التوثيق والمراجعة', 'Verification & review', 'verification'], ['لوحة المورد', 'Supplier dashboard', 'supplier-dashboard']] },
  { ar: 'الدعم', en: 'Support', links: [['مركز المساعدة', 'Help Center', 'help-center'], ['الإبلاغ عن إساءة', 'Report abuse', 'report-abuse']] },
  { ar: 'السياسات', en: 'Legal & policies', links: [['سياسة الخصوصية', 'Privacy policy', 'privacy'], ['سياسة الشحن', 'Shipping policy', 'shipping'], ['الاسترداد والإرجاع', 'Returns & refunds', 'returns'], ['الشروط والأحكام', 'Terms & conditions', 'terms']] }];

interface DesignResp { headerLinks?: DL[]; menuLinks?: DL[]; footerCols?: DL[]; footerHidden?: string[] }
interface CustomPageNav { slug: string; titleAr: string; titleEn: string; showHeader: boolean; showMenu: boolean; footerCol: number }
interface AdminPagesResp { custom: CustomPageNav[]; off: string[]; deleted: string[] }
const mergeDL = (defs: [string, string, string][], saved: DL[] | undefined): DL[] => {
  const sv = (saved ?? []).filter((x) => defs.some((d) => d[2] === x.id));
  return [...sv, ...defs.filter((d) => !sv.some((x) => x.id === d[2])).map((d) => ({ id: d[2], visible: true }))];
};
const mergePref = (defs: [string, string, string][], saved: DL[] | undefined, prefix: string): DL[] => mergeDL(defs, (saved ?? []).filter((x) => x.id.startsWith(prefix)).map((x) => ({ id: x.id.slice(prefix.length), visible: x.visible })));

function LinkList({ items, set, name, t }: { items: DL[]; set: (v: DL[]) => void; name: (id: string) => string; t: T }) {
  const move = (i: number, d: number) => { const a = [...items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set(a); };
  return <div style={{ display: 'grid', gap: 6 }}>{items.map((s, i) => <div key={s.id} style={{ display: 'flex', gap: 10, alignItems: 'center', border: `1px solid ${s.visible ? LINE : '#F3D6D6'}`, background: s.visible ? '#fff' : '#FDF6F6', borderRadius: 10, padding: '6px 10px' }}>
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
      <button aria-label="up" disabled={i === 0} onClick={() => move(i, -1)} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '1px 7px', fontSize: 11, opacity: i === 0 ? 0.35 : 1 }}>↑</button>
      <button aria-label="down" disabled={i === items.length - 1} onClick={() => move(i, 1)} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '1px 7px', fontSize: 11, opacity: i === items.length - 1 ? 0.35 : 1 }}>↓</button>
    </span>
    <b style={{ flex: 1, minWidth: 120, fontSize: 14 }}>{name(s.id)}</b>
    <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13 }}><input type="checkbox" checked={s.visible} onChange={(e) => set(items.map((x, j) => (j === i ? { ...x, visible: e.target.checked } : x)))} style={{ width: 18, height: 18 }} />{t('ظاهر', 'Visible')}</label>
  </div>)}</div>;
}

/** Header strip, side menu and footer: order + visibility, stored in site.design. */
export function SiteNavAdmin({ t, en }: { t: T; en: boolean }) {
  const [header, setHeader] = useState<DL[] | null>(null); const [top, setTop] = useState<DL[] | null>(null); const [prog, setProg] = useState<DL[] | null>(null);
  const [cols, setCols] = useState<DL[] | null>(null); const [hidden, setHidden] = useState<string[]>([]);
  const [custom, setCustom] = useState<CustomPageNav[]>([]);
  const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { Promise.all([api<DesignResp>('/admin/site-design'), api<AdminPagesResp>('/admin/pages').catch(() => ({ custom: [], off: [], deleted: [] } as AdminPagesResp))]).then(([r, pr]) => {
    const cu = pr.custom ?? [];
    setCustom(cu);
    const hDefs = [...HEADER_LINKS, ...cu.filter((c) => c.showHeader).map((c) => [c.titleAr, c.titleEn, 'page/' + c.slug] as [string, string, string])];
    const pDefs = [...MENU_PROG, ...cu.filter((c) => c.showMenu).map((c) => [c.titleAr, c.titleEn, 'page/' + c.slug] as [string, string, string])];
    setHeader(mergeDL(hDefs, r.headerLinks));
    setTop(mergePref(MENU_TOP, r.menuLinks, 'top:'));
    setProg(mergePref(pDefs, r.menuLinks, 'prog:'));
    setCols(mergeDL(FOOT_COLS.map((c, i) => [c.ar, c.en, 'col' + i] as [string, string, string]), r.footerCols));
    setHidden(r.footerHidden ?? []);
  }).catch((e) => setErr(String((e as Error).message ?? e))); }, []);
  const headerDefs = [...HEADER_LINKS, ...custom.filter((c) => c.showHeader).map((c) => [c.titleAr, c.titleEn, 'page/' + c.slug] as [string, string, string])];
  const progDefs = [...MENU_PROG, ...custom.filter((c) => c.showMenu).map((c) => [c.titleAr, c.titleEn, 'page/' + c.slug] as [string, string, string])];
  const footColsDyn = FOOT_COLS.map((c, ci) => ({ ...c, links: [...c.links, ...custom.filter((x) => x.footerCol === ci).map((x) => [x.titleAr, x.titleEn, 'page/' + x.slug] as [string, string, string])] }));
  const save = (body: object) => { setOk(''); setErr(''); api('/admin/site-design', { method: 'PUT', body }).then(() => setOk(t('تم الحفظ. الموقع بيتغير بعد تحديث الصفحة.', 'Saved. The site changes after a refresh.'))).catch((e) => setErr(String((e as Error).message ?? e))); };
  const nm = (defs: [string, string, string][]) => (id: string) => { const f = defs.find((d) => d[2] === id); return en ? f?.[1] ?? id : f?.[0] ?? id; };
  const colName = (id: string) => { const i = Number(id.slice(3)); return en ? FOOT_COLS[i]?.en ?? id : FOOT_COLS[i]?.ar ?? id; };
  const saveMenu = () => save({ menuLinks: [...(top ?? []).map((x) => ({ id: 'top:' + x.id, visible: x.visible })), ...(prog ?? []).map((x) => ({ id: 'prog:' + x.id, visible: x.visible }))] });
  return <div style={{ display: 'grid', gap: 14 }}>
    {ok && <div style={{ background: '#DCFCE7', color: '#166534', padding: '8px 12px', borderRadius: 8 }}>{ok}</div>}{err && <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '8px 12px', borderRadius: 8 }}>{err}</div>}
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 17 }}>{t('الهيدر: شريط الخدمات (ترتيب وظهور)', 'Header: services strip (order & visibility)')}</b><button style={btn(ORANGE)} disabled={!header} onClick={() => save({ headerLinks: header })}>{t('حفظ', 'Save')}</button></div>
      <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('ترتيب روابط الشريط الكحلي اللي تحت الهيدر. "كل الفئات" بيفضل أول حاجة دايمًا.', 'Order of the navy strip links under the header. "All categories" always stays first.')}</p>
      {header === null ? '…' : <LinkList items={header} set={setHeader} name={nm(headerDefs)} t={t} />}
    </Card>
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 17 }}>{t('القائمة الجانبية (المنيو): ترتيب وظهور', 'Side menu: order & visibility')}</b><button style={btn(ORANGE)} disabled={!top || !prog} onClick={saveMenu}>{t('حفظ', 'Save')}</button></div>
      <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('الروابط المهمة فوق وقسم "البرامج والمزايا" تحت. "الخدمات" في المجموعة الأولى بتفضل في مكانها لأن ليها قائمة فرعية.', 'The important links on top and the "Programs & features" section below. "Services" in the first group keeps its slot because it has a submenu.')}</p>
      <b style={{ fontSize: 14, color: NAVY }}>{t('الروابط المهمة', 'Important links')}</b>
      {top === null ? '…' : <LinkList items={top} set={setTop} name={nm(MENU_TOP)} t={t} />}
      <div style={{ height: 10 }} />
      <b style={{ fontSize: 14, color: NAVY }}>{t('البرامج والمزايا', 'Programs & features')}</b>
      {prog === null ? '…' : <LinkList items={prog} set={setProg} name={nm(progDefs)} t={t} />}
    </Card>
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 17 }}>{t('الفوتر: ترتيب الأعمدة وظهور الروابط', 'Footer: column order & link visibility')}</b><button style={btn(ORANGE)} disabled={!cols} onClick={() => save({ footerCols: cols, footerHidden: hidden })}>{t('حفظ', 'Save')}</button></div>
      <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('غيّري ترتيب أعمدة الفوتر بالأسهم، اطفي عمود كامل، أو اطفي أي لينك لوحده من القوايم تحت كل عمود.', 'Reorder footer columns with the arrows, switch a whole column off, or hide any single link from the lists under each column.')}</p>
      {cols === null ? '…' : <LinkList items={cols} set={setCols} name={colName} t={t} />}
      {cols !== null && <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>{cols.map((c) => { const ci = Number(c.id.slice(3)); const col = footColsDyn[ci]; if (!col) return null; return <div key={c.id} style={{ border: `1px solid ${LINE}`, borderRadius: 10, padding: '8px 10px', opacity: c.visible ? 1 : 0.55 }}>
        <b style={{ fontSize: 13.5, color: NAVY }}>{colName(c.id)}</b>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>{col.links.map(([a, e, sl]) => { const k = c.id + ':' + sl; const on = !hidden.includes(k); return <label key={k} style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 13, fontWeight: 600 }}><input type="checkbox" checked={on} onChange={() => setHidden(on ? [...hidden, k] : hidden.filter((x) => x !== k))} style={{ width: 16, height: 16 }} />{en ? e : a}</label>; })}</div>
      </div>; })}</div>}
    </Card>
  </div>;
}

interface HeroS { mode: 'video' | 'image'; videoUrl: string; imageUrl: string; posterUrl: string; titleAr: string; titleEn: string; subAr: string; subEn: string; btn1Ar: string; btn1En: string; btn1Link: string; btn2Ar: string; btn2En: string; btn2Link: string }
const EMPTY_HERO: HeroS = { mode: 'video', videoUrl: '', imageUrl: '', posterUrl: '', titleAr: '', titleEn: '', subAr: '', subEn: '', btn1Ar: '', btn1En: '', btn1Link: '', btn2Ar: '', btn2En: '', btn2Link: '' };
async function uploadVideo(file: File): Promise<string> {
  const fd = new FormData(); fd.append('file', file);
  const r = await fetch('/api/admin/hero/video', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd });
  const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string }; if (!r.ok || !j.url) throw new Error(j.error || 'upload failed'); return j.url;
}
function HeroAdmin({ t }: { t: T }) {
  const [h, setH] = useState<HeroS>({ ...EMPTY_HERO }); const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ hero: HeroS }>('/admin/banners').then((r) => setH({ ...EMPTY_HERO, ...(r.hero ?? {}) })).catch((e) => setErr(errText(e))); }, []);
  const pickV = async (f?: File) => { if (!f) return; setBusy(true); setErr(''); try { setH((v) => ({ ...v, mode: 'video', videoUrl: '' })); const u = await uploadVideo(f); setH((v) => ({ ...v, mode: 'video', videoUrl: u })); } catch (e) { setErr(errText(e)); } setBusy(false); };
  const pickI = async (f: File | undefined, key: 'imageUrl' | 'posterUrl') => { if (!f) return; setBusy(true); setErr(''); try { const u = await upload(f); setH((v) => ({ ...v, [key]: u, ...(key === 'imageUrl' ? { mode: 'image' as const } : {}) })); } catch (e) { setErr(errText(e)); } setBusy(false); };
  const save = () => { setOk(''); setErr(''); api('/admin/hero', { method: 'PUT', body: h }).then(() => setOk(t('تم الحفظ. الصفحة الرئيسية بتتغير بعد تحديث الصفحة.', 'Saved. The home page changes after a refresh.'))).catch((e) => setErr(errText(e))); };
  const reset = () => setH({ ...EMPTY_HERO });
  return <Card style={{ marginBottom: 12 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('الواجهة الرئيسية (الهيرو): الكلام والصورة', 'Home hero: the words and the media')}</b><div style={{ display: 'flex', gap: 8 }}><button style={btn('#fff', NAVY)} onClick={reset}>{t('الرجوع للفيديو الأصلي', 'Back to original video')}</button><button style={btn(ORANGE)} disabled={busy} onClick={save}>{busy ? '...' : t('حفظ', 'Save')}</button></div></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('العنوان والسطر والزراير اللي تحت: اللي تكتبيه هنا بيظهر في الواجهة. سيبيه فاضي يفضل الكلام الأصلي. والرابط لازم يبدأ بـ / أو https://.', 'The headline, the line under it and the two buttons: whatever you type here is what the hero shows. Leave a field empty to keep the original wording. A link must start with / or https://.')}</p>
    <div style={row}><Field label={t('العنوان (عربي)', 'Headline (AR)')}><input data-testid="hero-title-ar" style={inp} value={h.titleAr} onChange={(e) => setH({ ...h, titleAr: e.target.value })} /></Field><Field label={t('العنوان (إنجليزي)', 'Headline (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={h.titleEn} onChange={(e) => setH({ ...h, titleEn: e.target.value })} /></Field></div>
    <div style={row}><Field label={t('السطر تحت العنوان (عربي)', 'Subline (AR)')}><input style={inp} value={h.subAr} onChange={(e) => setH({ ...h, subAr: e.target.value })} /></Field><Field label={t('السطر تحت العنوان (إنجليزي)', 'Subline (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={h.subEn} onChange={(e) => setH({ ...h, subEn: e.target.value })} /></Field></div>
    <div style={row}><Field label={t('الزر الأول (عربي)', 'First button (AR)')} w={170}><input style={inp} value={h.btn1Ar} onChange={(e) => setH({ ...h, btn1Ar: e.target.value })} /></Field><Field label={t('الزر الأول (إنجليزي)', 'First button (EN)')} w={170}><input style={{ ...inp, direction: 'ltr' }} value={h.btn1En} onChange={(e) => setH({ ...h, btn1En: e.target.value })} /></Field><Field label={t('رابط الزر الأول', 'First button link')}><input style={{ ...inp, direction: 'ltr' }} placeholder="/ar/rfq" value={h.btn1Link} onChange={(e) => setH({ ...h, btn1Link: e.target.value })} /></Field></div>
    <div style={row}><Field label={t('الزر الثاني (عربي)', 'Second button (AR)')} w={170}><input style={inp} value={h.btn2Ar} onChange={(e) => setH({ ...h, btn2Ar: e.target.value })} /></Field><Field label={t('الزر الثاني (إنجليزي)', 'Second button (EN)')} w={170}><input style={{ ...inp, direction: 'ltr' }} value={h.btn2En} onChange={(e) => setH({ ...h, btn2En: e.target.value })} /></Field><Field label={t('رابط الزر الثاني', 'Second button link')}><input style={{ ...inp, direction: 'ltr' }} placeholder="/ar/products" value={h.btn2Link} onChange={(e) => setH({ ...h, btn2Link: e.target.value })} /></Field></div>
    <div style={{ height: 6 }} />
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('اختاري تعرضي فيديو (MP4 أو WebM لحد 25 ميجا) أو صورة بدل الفيديو. لو سيبتيه فاضي بيفضل الفيديو الأصلي.', 'Show a video (MP4 or WebM up to 25 MB) or an image instead of the video. Empty keeps the original video.')}</p>
    <Msg ok={ok} err={err} />
    <div style={{ display: 'flex', gap: 14, marginBottom: 10 }}>{(['video', 'image'] as const).map((m) => <label key={m} style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700 }}><input type="radio" name="hero-mode" checked={h.mode === m} onChange={() => setH({ ...h, mode: m })} />{m === 'video' ? t('فيديو', 'Video') : t('صورة', 'Image')}</label>)}</div>
    {h.mode === 'video' ? <div style={row}>
      <div style={{ flex: '0 0 220px' }}>{h.videoUrl ? <video src={h.videoUrl} muted style={{ width: 220, height: 124, objectFit: 'cover', borderRadius: 8, background: '#000' }} /> : <div style={{ width: 220, height: 124, borderRadius: 8, background: '#F1F5F9', display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13, textAlign: 'center', padding: 6 }}>{t('الفيديو الأصلي للموقع', 'Original site video')}</div>}</div>
      <div><label style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, display: 'inline-block' }}>{t('رفع فيديو جديد', 'Upload new video')}<input type="file" accept="video/mp4,video/webm" style={{ display: 'none' }} onChange={(e) => void pickV(e.target.files?.[0])} /></label>
        <div style={{ height: 8 }} /><label style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, display: 'inline-block' }}>{h.posterUrl ? t('تغيير صورة الغلاف', 'Change cover image') : t('صورة الغلاف قبل التشغيل (اختياري)', 'Cover image before play (optional)')}<input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => void pickI(e.target.files?.[0], 'posterUrl')} /></label></div>
    </div> : <div style={row}>
      <div style={{ flex: '0 0 220px' }}>{h.imageUrl ? <img alt="" src={h.imageUrl} style={{ width: 220, height: 124, objectFit: 'cover', borderRadius: 8, border: `1px solid ${LINE}` }} /> : <div style={{ width: 220, height: 124, borderRadius: 8, background: '#F1F5F9', display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13 }}>{t('لسه مفيش صورة', 'No image yet')}</div>}</div>
      <div><label style={{ ...btn('#fff', NAVY), border: `1px solid ${NAVY}`, display: 'inline-block' }}>{t('اختاري صورة', 'Choose image')}<input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => void pickI(e.target.files?.[0], 'imageUrl')} /></label></div>
    </div>}
  </Card>;
}

/* ============================ Staff users and permissions ============================ */
interface Staff { id: number; fullName: string; email: string; suspended: boolean; title: string; perms: string[]; readOnly: boolean }
export const AREA_LABEL: Record<string, [string, string]> = { notifications: ['الإشعارات', 'Notifications'], suppliers: ['الموردون والتوثيق', 'Suppliers'], products: ['المنتجات', 'Products'], categories: ['الفئات', 'Categories'], buyers: ['المشترون', 'Buyers'], orders: ['الطلبات', 'Orders'], shipping: ['الشحن وشركات الشحن', 'Shipping and carriers'], rfqs: ['طلبات عروض الأسعار', 'RFQs'], reviews: ['التقييمات', 'Reviews'], messages: ['الرسائل', 'Messages'], tickets: ['الشكاوى والاستفسارات', 'Complaints'], coupons: ['الكوبونات', 'Coupons'], banners: ['البانرات والرئيسية', 'Banners/home'], payments: ['المدفوعات', 'Payments'], subs: ['الاشتراكات والباقات', 'Plans'], marketing: ['التسويق', 'Marketing'], reports: ['التقارير', 'Reports'], settings: ['الإعدادات', 'Settings'], staff: ['المستخدمون والصلاحيات', 'Users & permissions'], apphome: ['أقسام الرئيسية', 'Home sections'], appusers: ['مستخدمو التطبيق', 'App users'], appstaff: ['فريق التطبيق', 'App team'], apptheme: ['ألوان التطبيق', 'App colours'], appbanners: ['بانرات التطبيق', 'App banners'], appticker: ['الشريط المتحرك', 'App ticker'], apptexts: ['نصوص التطبيق', 'App texts'], appsignin: ['طرق الدخول', 'Sign-in methods'], apppayments: ['طرق الدفع', 'Payment methods'], appnotifications: ['إشعارات التطبيق', 'App notifications'], appsettings: ['إعدادات التطبيق', 'App settings'], applogs: ['سجل التطبيق', 'App log'] };
export function StaffAdmin({ t, en }: { t: T; en: boolean }) {
  const [areas, setAreas] = useState<string[]>([]); const [list, setList] = useState<Staff[]>([]); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const [nu, setNu] = useState<{ fullName: string; email: string; password: string; title: string; perms: string[]; readOnly: boolean } | null>(null);
  const [pw, setPw] = useState<Record<number, string>>({}); const [open, setOpen] = useState(0);
  const load = () => api<{ areas: string[]; staff: Staff[] }>('/admin/staff').then((r) => { setAreas(r.areas); setList(r.staff); }).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const lab = (a: string) => (en ? AREA_LABEL[a]?.[1] : AREA_LABEL[a]?.[0]) ?? a;
  const upd = (i: number, p: Partial<Staff>) => setList((v) => v.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const create = () => { if (!nu) return; setErr(''); setOk(''); api('/admin/staff', { method: 'POST', body: nu }).then(() => { setNu(null); setOk(t('تم إنشاء المستخدم.', 'User created.')); load(); }).catch((e) => setErr(errText(e))); };
  const save = (s: Staff) => { setErr(''); setOk(''); api(`/admin/staff/${s.id}`, { method: 'PUT', body: { fullName: s.fullName, title: s.title, perms: s.perms, readOnly: s.readOnly, suspended: s.suspended, password: pw[s.id] || undefined } }).then(() => { setOk(t('تم حفظ الصلاحيات.', 'Permissions saved.')); setPw((p) => ({ ...p, [s.id]: '' })); load(); }).catch((e) => setErr(errText(e))); };
  const del = (s: Staff) => { if (window.confirm(t(`حذف المستخدم ${s.fullName}؟`, `Delete user ${s.fullName}?`))) api(`/admin/staff/${s.id}`, { method: 'DELETE' }).then(load).catch((e) => setErr(errText(e))); };
  const ACTS: [string, string, string][] = [['', 'عرض', 'View'], ['add', 'إضافة', 'Add'], ['edit', 'تعديل', 'Edit'], ['delete', 'حذف', 'Delete']];
  const key = (a: string, x: string) => (x ? `${a}:${x}` : a);
  const flip = (v: string[], a: string, x: string): string[] => {
    const k = key(a, x), has = v.includes(k);
    if (has) return x === '' ? v.filter((q) => q.split(':')[0] !== a) : v.filter((q) => q !== k);
    const n = [...v, k]; return x === '' || n.includes(a) ? n : [...n, a];
  };
  const rowAll = (v: string[], a: string) => (ACTS.every(([x]) => v.includes(key(a, x))) ? v.filter((q) => q.split(':')[0] !== a) : [...v.filter((q) => q.split(':')[0] !== a), ...ACTS.map(([x]) => key(a, x))]);
  const allPerms = areas.flatMap((a) => ACTS.map(([x]) => key(a, x)));
  const Perms = ({ v, set, ro, onRo }: { v: string[]; set: (p: string[]) => void; ro: boolean; onRo: (b: boolean) => void }) => { const full = allPerms.length > 0 && allPerms.every((k) => v.includes(k)); return <div>
    <div role="radiogroup" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '4px 0 10px' }}>
      {([[true, 'صلاحية كاملة (كل الأقسام والإجراءات)', 'Full access (every section and action)'], [false, 'صلاحيات محددة (اختاري الأقسام)', 'Specific access (pick sections)']] as [boolean, string, string][]).map(([f, ar, e]) => <label key={String(f)} data-testid={f ? 'acc-full' : 'acc-specific'} style={{ display: 'flex', gap: 7, alignItems: 'center', border: `1.5px solid ${full === f ? ORANGE : LINE}`, background: full === f ? '#FDF8EA' : '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}><input type="radio" name="acc" checked={full === f} onChange={() => set(f ? allPerms : v.length === allPerms.length ? [] : v)} />{en ? e : ar}</label>)}
    </div>
    <div style={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 380, fontSize: 13.5 }}>
      <thead><tr style={{ background: '#F6F8FB' }}><th style={{ textAlign: 'start', padding: '7px 10px' }}>{t('القسم', 'Section')}</th>{ACTS.map(([x, ar, e]) => <th key={x} style={{ padding: '7px 6px', width: 64 }}>{en ? e : ar}</th>)}<th style={{ width: 64 }}>{t('الكل', 'All')}</th></tr></thead>
      <tbody>{areas.map((a) => <tr key={a} style={{ borderTop: `1px solid ${LINE}`, background: v.includes(a) ? '#FDF8EA' : '#fff' }}><td style={{ padding: '6px 10px', fontWeight: 600 }}>{lab(a)}</td>
        {ACTS.map(([x, ar, e]) => <td key={x} style={{ textAlign: 'center' }}><input type="checkbox" aria-label={`${a} ${en ? e : ar}`} data-perm={key(a, x)} checked={v.includes(key(a, x))} onChange={() => set(flip(v, a, x))} style={{ width: 17, height: 17 }} /></td>)}
        <td style={{ textAlign: 'center' }}><input type="checkbox" aria-label={`${a} all`} checked={ACTS.every(([x]) => v.includes(key(a, x)))} onChange={() => set(rowAll(v, a))} style={{ width: 17, height: 17 }} /></td></tr>)}</tbody></table></div>
    <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontWeight: 700 }}><input type="checkbox" checked={ro} onChange={(e) => onRo(e.target.checked)} />{t('قراءة فقط (يمنع كل التعديلات حتى لو الصلاحيات أعلاه مفعّلة)', 'Read only (blocks every change even if ticked above)')}</label></div>; };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('المستخدمون والصلاحيات', 'Users and permissions')}</b><button style={btn(NAVY)} onClick={() => setNu({ fullName: '', email: '', password: '', title: '', perms: [], readOnly: false })}>+ {t('مستخدم جديد', 'New user')}</button></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('اعملي عدد مستخدمين غير محدود، وكل واحد يشوف الأقسام اللي إنتي تحدديها بس. تقدري تعدّلي الصلاحيات أو توقفي المستخدم في أي وقت. حسابك (المالك) له كل الصلاحيات.', 'Create as many users as you like; each sees only the sections you tick. You can change permissions or suspend a user at any time. Your own (owner) account has full access.')}</p>
    <Msg ok={ok} err={err} />
    {nu && <div style={{ border: `2px solid ${ORANGE}`, borderRadius: 12, padding: 12, marginBottom: 12 }}><b>{t('مستخدم جديد', 'New user')}</b>
      <div style={{ ...row, marginTop: 8 }}><Field label={t('اسم المستخدم', 'Username')}><input style={inp} value={nu.fullName} onChange={(e) => setNu({ ...nu, fullName: e.target.value })} /></Field><Field label={t('الوظيفة (اختياري)', 'Job title (optional)')}><input style={inp} value={nu.title} onChange={(e) => setNu({ ...nu, title: e.target.value })} /></Field><Field label={t('البريد (للدخول)', 'Email (login)')}><input style={{ ...inp, direction: 'ltr' }} value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} /></Field><Field label={t('كلمة المرور (8+)', 'Password (8+)')}><input style={{ ...inp, direction: 'ltr' }} type="password" autoComplete="new-password" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} /></Field></div>
      <Perms v={nu.perms} set={(p) => setNu({ ...nu, perms: p })} ro={nu.readOnly} onRo={(b) => setNu({ ...nu, readOnly: b })} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button style={btn(ORANGE)} onClick={create}>{t('إنشاء', 'Create')}</button><button style={btn('#fff', NAVY)} onClick={() => setNu(null)}>{t('إلغاء', 'Cancel')}</button></div></div>}
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 10 }}>{list.map((s, i) => <div key={s.id} style={{ border: `1px solid ${open === s.id ? ORANGE : LINE}`, borderRadius: 12, opacity: s.suspended ? 0.75 : 1 }}>
      <button data-testid="staff-row" onClick={() => setOpen(open === s.id ? 0 : s.id)} style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '11px 14px', cursor: 'pointer', width: '100%' }}>
        <span style={{ width: 34, height: 34, borderRadius: 99, background: NAVY, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{(s.fullName || '?')[0].toUpperCase()}</span>
        <b style={{ fontSize: 15.5 }}>{s.fullName}</b><span dir="ltr" style={{ color: MUTED, fontSize: 13 }}>{s.email}</span>{s.title && <span style={{ color: MUTED, fontSize: 13 }}>· {s.title}</span>}
        <span style={{ marginInlineStart: 'auto', background: s.suspended ? '#FEE2E2' : '#DCFCE7', color: s.suspended ? '#991B1B' : '#166534', borderRadius: 99, padding: '2px 12px', fontSize: 12.5, fontWeight: 800 }}>{s.suspended ? t('موقوف', 'Suspended') : t('شغّال', 'Active')}</span></button>
      {open === s.id && <div style={{ padding: 12, borderTop: `1px solid ${LINE}` }}>
      <div style={row}><Field label={t('اسم المستخدم', 'Username')}><input style={inp} value={s.fullName} onChange={(e) => upd(i, { fullName: e.target.value })} /></Field><Field label={t('الوظيفة', 'Title')}><input style={inp} value={s.title} onChange={(e) => upd(i, { title: e.target.value })} /></Field><Field label={t('البريد', 'Email')}><input style={{ ...inp, direction: 'ltr', background: '#F6F8FB' }} value={s.email} readOnly /></Field><Field label={t('كلمة مرور جديدة (اختياري)', 'New password (optional)')}><input style={{ ...inp, direction: 'ltr' }} type="password" autoComplete="new-password" value={pw[s.id] ?? ''} onChange={(e) => setPw({ ...pw, [s.id]: e.target.value })} /></Field></div>
      <Perms v={s.perms} set={(p) => upd(i, { perms: p })} ro={s.readOnly} onRo={(b) => upd(i, { readOnly: b })} />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}><button style={btn(s.suspended ? '#16A34A' : '#D97706')} onClick={() => save({ ...s, suspended: !s.suspended })}>{s.suspended ? t('تفعيل الحساب', 'Activate') : t('إيقاف مؤقت', 'Suspend')}</button>
        <SetPasswordBtn userId={s.id} t={t} name={s.fullName} />
        <button style={btn(ORANGE)} onClick={() => save(s)}>{t('حفظ', 'Save')}</button><button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', marginInlineStart: 'auto' }} onClick={() => del(s)}>{t('حذف', 'Delete')}</button></div></div>}</div>)}
      {list.length === 0 && !nu && <div style={{ color: MUTED, textAlign: 'center', padding: 16 }}>{t('لسه مفيش مستخدمين. اضغطي "مستخدم جديد".', 'No users yet. Press "New user".')}</div>}</div>
  </Card>;
}

/* ============================ Notifications (admin -> user bell) ============================ */
interface Sent { id: number; audience: string; userLabel: string; title: string; body: string; link: string; createdAt: string }
interface UserHit { id: number; fullName: string; email: string; role: string; phone: string }
export function NotificationsAdmin({ t, en }: { t: T; en: boolean }) {
  const [sent, setSent] = useState<Sent[]>([]); const [show, setShow] = useState(() => new URLSearchParams(location.search).get('new') === '1');
  const [f, setF] = useState({ audience: 'all', userId: 0, title: '', body: '', link: '' }); const [q, setQ] = useState(''); const [hits, setHits] = useState<UserHit[]>([]); const [pick, setPick] = useState<UserHit | null>(null);
  const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const load = () => api<Sent[]>('/admin/notifications').then(setSent).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (f.audience !== 'user' || q.trim().length < 2 || pick) { setHits([]); return; } const h = window.setTimeout(() => api<UserHit[]>(`/admin/notify-users?q=${encodeURIComponent(q)}`).then(setHits).catch(() => setHits([])), 250); return () => window.clearTimeout(h); }, [q, f.audience, pick]);
  const send = () => { setErr(''); setOk(''); api('/admin/notifications', { method: 'POST', body: { ...f, userId: pick?.id ?? 0 } }).then(() => { setOk(t('تم إرسال الإشعار.', 'Notification sent.')); setF({ ...f, title: '', body: '', link: '' }); setPick(null); setQ(''); setShow(false); load(); }).catch((e) => setErr(errText(e))); };
  const aud = (x: Sent) => (x.audience === 'user' ? x.userLabel : x.audience === 'buyers' ? t('كل المشترين', 'All buyers') : x.audience === 'suppliers' ? t('كل الموردين', 'All suppliers') : t('الجميع', 'Everyone'));
  const opts: [string, string, string][] = [['all', 'الجميع', 'Everyone'], ['buyers', 'كل المشترين', 'All buyers'], ['suppliers', 'كل الموردين', 'All suppliers'], ['user', 'مستخدم واحد', 'One user']];
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('الإشعارات', 'Notifications')}</b><button style={btn(ORANGE)} onClick={() => setShow(!show)}>+ {t('إرسال إشعار', 'Send notification')}</button></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('الإشعار بيظهر للمستخدم في جرس الإشعارات على موقعه. ابعتيه لمستخدم واحد (بالاسم أو الهاتف أو البريد) أو لمجموعة.', 'The notification shows in the user bell on their side. Send it to one user (by name, phone or email) or to a group.')}</p>
    <Msg ok={ok} err={err} />
    {show && <div style={{ border: `2px solid ${ORANGE}`, borderRadius: 12, padding: 12, marginBottom: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>{opts.map(([k, ar, e]) => <button key={k} onClick={() => { setF({ ...f, audience: k }); setPick(null); setQ(''); }} style={btn(f.audience === k ? NAVY : '#fff', f.audience === k ? '#fff' : NAVY)}>{en ? e : ar}</button>)}</div>
      {f.audience === 'user' && <div style={{ marginBottom: 10, position: 'relative' }}>
        {pick ? <div style={{ background: '#F6F8FB', borderRadius: 10, padding: '9px 12px', display: 'flex', gap: 8, alignItems: 'center' }}><b>{pick.fullName}</b><span dir="ltr" style={{ color: MUTED, fontSize: 13 }}>{pick.email}{pick.phone ? ` · ${pick.phone}` : ''}</span><button style={{ ...btn('#fff', '#B91C1C'), marginInlineStart: 'auto' }} onClick={() => setPick(null)}>×</button></div>
          : <><input data-testid="notif-search" style={inp} placeholder={t('ابحث بالاسم أو رقم الهاتف أو البريد…', 'Search by name, phone or email…')} value={q} onChange={(e) => setQ(e.target.value)} />
            {hits.length > 0 && <div style={{ border: `1px solid ${LINE}`, borderRadius: 10, marginTop: 4, background: '#fff', maxHeight: 220, overflowY: 'auto' }}>{hits.map((h) => <button key={h.id} data-testid="notif-hit" onClick={() => setPick(h)} style={{ all: 'unset', display: 'block', boxSizing: 'border-box', width: '100%', padding: '8px 12px', cursor: 'pointer', borderBottom: `1px solid ${LINE}` }}><b>{h.fullName}</b> <span style={{ color: MUTED, fontSize: 12.5 }}>({h.role === 'Supplier' ? t('مورد', 'Supplier') : t('مشتري', 'Buyer')})</span><div dir="ltr" style={{ color: MUTED, fontSize: 12.5, textAlign: en ? 'left' : 'right' }}>{h.email}{h.phone ? ` · ${h.phone}` : ''}</div></button>)}</div>}</>}</div>}
      <Field label={t('عنوان الإشعار', 'Title')}><input style={inp} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <div style={{ height: 8 }} /><Field label={t('نص الإشعار (اختياري)', 'Message (optional)')}><textarea style={{ ...inp, minHeight: 70 }} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
      <div style={{ height: 8 }} /><Field label={t('رابط عند الضغط (اختياري، مثال /ar/products)', 'Link when tapped (optional, e.g. /en/products)')}><input style={{ ...inp, direction: 'ltr' }} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}><button style={btn(ORANGE)} onClick={send}>{t('إرسال', 'Send')}</button><button style={btn('#fff', NAVY)} onClick={() => setShow(false)}>{t('إلغاء', 'Cancel')}</button></div></div>}
    <b style={{ fontSize: 15 }}>{t('المرسَل سابقًا', 'Sent')} ({sent.length})</b>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 8, marginTop: 8 }}>{sent.map((x) => <div key={x.id} style={{ border: `1px solid ${LINE}`, borderRadius: 10, padding: '9px 12px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}><div style={{ flex: 1, minWidth: 180 }}><b>{x.title}</b>{x.body && <div style={{ color: '#475569', fontSize: 13.5 }}>{x.body}</div>}<div style={{ color: MUTED, fontSize: 12.5 }}>{t('إلى', 'To')}: {aud(x)} · {new Date(x.createdAt).toLocaleString(en ? 'en-GB' : 'ar-EG')}</div></div><button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C' }} onClick={() => { if (window.confirm(t('حذف الإشعار؟ هيختفي من عند المستخدمين.', 'Delete? It disappears for users.'))) api(`/admin/notifications/${x.id}`, { method: 'DELETE' }).then(load); }}>{t('حذف', 'Delete')}</button></div>)}
      {sent.length === 0 && <div style={{ color: MUTED, textAlign: 'center', padding: 14 }}>{t('لسه ما اتبعتش أي إشعار.', 'Nothing sent yet.')}</div>}</div>
  </Card>;
}

/* ============================ Shipping and carriers (v20z4) ============================ */
interface CarrierF { key: string; labelAr: string; labelEn: string; secret: boolean; value: string }
interface CarrierD { code: string; nameAr: string; nameEn: string; scope: string; docsUrl: string; hasRates: boolean; enabled: boolean; testMode: boolean; live: boolean; fields: CarrierF[] }
interface ShipEv { at: string; status: string; note: string }
interface ShipmentD { id: number; orderId: number; orderNo: string; carrier: string; carrierName: string; carrierNameAr: string; trackingNumber: string; status: string; simulated: boolean; price: number; currency: string; service: string; weightKg: number; toCity: string; note: string; createdAt: string; events: ShipEv[] }
interface ShippableO { id: number; number: string; total: number; status: string; name: string | null; address: string | null; phone: string | null }
export const SHIP_STATUS: Record<string, [string, string, string]> = { created: ['تم إنشاء الشحنة', 'Created', '#64748B'], picked_up: ['تم الاستلام', 'Picked up', '#0B6FB3'], in_transit: ['في الطريق', 'In transit', '#D97706'], out_for_delivery: ['خرجت للتسليم', 'Out for delivery', '#7C3AED'], delivered: ['تم التسليم', 'Delivered', '#16A34A'], returned: ['مرتجعة', 'Returned', '#B45309'], cancelled: ['ملغاة', 'Cancelled', '#64748B'], exception: ['مشكلة في الشحن', 'Exception', '#DC2626'] };
const Badge = ({ c, children }: { c: string; children: ReactNode }) => <span style={{ background: c + '1A', color: c, borderRadius: 999, padding: '3px 10px', fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>;
export function ShippingAdmin({ t, en }: { t: T; en: boolean }) {
  const [sub, setSub] = useState<'shipments' | 'carriers' | 'quote'>('shipments');
  const [perms, setPerms] = useState<{ owner: boolean; perms: string[] } | null>(null);
  useEffect(() => { api<{ owner: boolean; perms: string[] }>('/admin/me').then(setPerms).catch(() => undefined); }, []);
  const can = (a: string) => !perms || perms.owner || perms.perms.includes('shipping' + (a ? ':' + a : ''));
  const tabs: [typeof sub, string, string][] = [['shipments', 'الشحنات', 'Shipments'], ['carriers', 'شركات الشحن والإعدادات', 'Carriers and settings'], ['quote', 'مقارنة الأسعار', 'Rate comparison']];
  return <div style={{ display: 'grid', gap: 12, minWidth: 0 }}>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{tabs.map(([k, a, e]) => <button key={k} onClick={() => setSub(k)} style={{ ...btn(sub === k ? NAVY : '#fff', sub === k ? '#fff' : NAVY), border: `1px solid ${NAVY}` }}>{t(a, e)}</button>)}</div>
    {sub === 'shipments' && <ShipmentsPane t={t} en={en} can={can} />}
    {sub === 'carriers' && <CarriersPane t={t} en={en} can={can} />}
    {sub === 'quote' && <QuotePane t={t} en={en} can={can} />}
  </div>;
}
function ShipmentsPane({ t, en, can }: { t: T; en: boolean; can: (a: string) => boolean }) {
  const [list, setList] = useState<ShipmentD[]>([]); const [orders, setOrders] = useState<ShippableO[]>([]); const [cars, setCars] = useState<CarrierD[]>([]);
  const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [open, setOpen] = useState<number | null>(null); const [show, setShow] = useState(false); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ orderId: 0, carrier: 'bosta', fromCity: 'Cairo', toCity: '', toCountry: 'EG', weightKg: 1, pieces: 1, note: '', manualTracking: '' });
  const load = () => { api<ShipmentD[]>('/admin/shipments').then(setList).catch((e) => setErr(errText(e))); api<ShippableO[]>('/admin/shipments/orders').then(setOrders).catch(() => undefined); api<CarrierD[]>('/admin/carriers').then(setCars).catch(() => undefined); };
  useEffect(() => { load(); }, []);
  const create = () => { setOk(''); setErr(''); if (!f.orderId) { setErr(t('اختاري الطلب أولًا.', 'Pick an order first.')); return; } setBusy(true); api<{ trackingNumber: string; simulated: boolean }>('/admin/shipments', { method: 'POST', body: f }).then((r) => { setOk(t(`تم إنشاء الشحنة. رقم التتبع: ${r.trackingNumber}${r.simulated ? ' (تجريبي)' : ''}`, `Shipment created. Tracking number: ${r.trackingNumber}${r.simulated ? ' (simulated)' : ''}`)); setShow(false); load(); }).catch((e) => setErr(errText(e))).finally(() => setBusy(false)); };
  const track = (id: number) => { setOk(''); setErr(''); api(`/admin/shipments/${id}/track`, { method: 'POST' }).then(() => { setOk(t('تم تحديث الحالة.', 'Status refreshed.')); load(); }).catch((e) => setErr(errText(e))); };
  const setStatus = (id: number, status: string) => api(`/admin/shipments/${id}`, { method: 'PUT', body: { status } }).then(load).catch((e) => setErr(errText(e)));
  const del = (id: number) => { if (!confirm(t('حذف الشحنة؟', 'Delete this shipment?'))) return; api(`/admin/shipments/${id}`, { method: 'DELETE' }).then(load).catch((e) => setErr(errText(e))); };
  const lbl = (s: string) => { const x = SHIP_STATUS[s] ?? [s, s, '#64748B']; return <Badge c={x[2]}>{en ? x[1] : x[0]}</Badge>; };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('الشحنات', 'Shipments')}</b>{can('add') && <button style={btn(ORANGE)} onClick={() => setShow((v) => !v)}>+ {t('شحنة جديدة', 'New shipment')}</button>}</div>
    <Msg ok={ok} err={err} />
    {show && <div style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 12, margin: '10px 0' }}>
      <div style={row}>
        <Field label={t('الطلب', 'Order')}><select style={inp} value={f.orderId} onChange={(e) => { const o = orders.find((x) => x.id === Number(e.target.value)); setF({ ...f, orderId: Number(e.target.value), toCity: f.toCity || '' }); void o; }}><option value={0}>{t('اختاري طلب...', 'Choose an order...')}</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.number} - {o.name || ''} - {o.total}</option>)}</select></Field>
        <Field label={t('شركة الشحن', 'Carrier')}><select style={inp} value={f.carrier} onChange={(e) => setF({ ...f, carrier: e.target.value })}>{cars.map((c) => <option key={c.code} value={c.code}>{en ? c.nameEn : c.nameAr}{c.live ? '' : t(' (تجريبي)', ' (simulated)')}</option>)}</select></Field>
      </div>
      <div style={row}>
        <Field label={t('من مدينة', 'From city')}><input style={inp} value={f.fromCity} onChange={(e) => setF({ ...f, fromCity: e.target.value })} /></Field>
        <Field label={t('إلى مدينة', 'To city')}><input style={inp} value={f.toCity} onChange={(e) => setF({ ...f, toCity: e.target.value })} /></Field>
        <Field label={t('كود الدولة (EG)', 'Country code (EG)')} w={140}><input style={{ ...inp, direction: 'ltr' }} value={f.toCountry} onChange={(e) => setF({ ...f, toCountry: e.target.value })} /></Field>
        <Field label={t('الوزن (كجم)', 'Weight (kg)')} w={110}><input style={inp} type="number" min={0.1} step={0.1} value={f.weightKg} onChange={(e) => setF({ ...f, weightKg: Number(e.target.value) })} /></Field>
        <Field label={t('عدد القطع', 'Pieces')} w={100}><input style={inp} type="number" min={1} value={f.pieces} onChange={(e) => setF({ ...f, pieces: Number(e.target.value) })} /></Field>
      </div>
      <div style={row}>
        <Field label={t('رقم تتبع يدوي (اختياري)', 'Manual tracking number (optional)')}><input style={{ ...inp, direction: 'ltr' }} value={f.manualTracking} onChange={(e) => setF({ ...f, manualTracking: e.target.value })} /></Field>
        <Field label={t('ملاحظة (اختياري)', 'Note (optional)')}><input style={inp} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      </div>
      <button style={btn(NAVY)} disabled={busy} onClick={create}>{busy ? '...' : t('إنشاء الشحنة', 'Create shipment')}</button>
    </div>}
    {list.length === 0 && <div style={{ color: MUTED, padding: 24, textAlign: 'center' }}>{t('لسه مفيش شحنات. اضغطي "شحنة جديدة" واختاري طلب.', 'No shipments yet. Press New shipment and pick an order.')}</div>}
    <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>{list.map((s) => <div key={s.id} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 12 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <b>{s.orderNo}</b><span style={{ color: MUTED }}>{en ? s.carrierName : s.carrierNameAr}</span><span dir="ltr" style={{ fontWeight: 700 }}>{s.trackingNumber}</span>{lbl(s.status)}{s.simulated && <Badge c="#B45309">{t('تجريبي', 'Simulated')}</Badge>}
        {s.price > 0 && <span style={{ color: MUTED, fontSize: 13 }}>{s.price} {s.currency}</span>}
        <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {can('edit') && <button style={btn('#fff', NAVY)} onClick={() => track(s.id)}>{t('تحديث الحالة', 'Refresh status')}</button>}
          <button style={btn('#fff', NAVY)} onClick={() => setOpen(open === s.id ? null : s.id)}>{t('السجل', 'History')}</button>
          {can('delete') && <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C' }} onClick={() => del(s.id)}>{t('حذف', 'Delete')}</button>}
        </span>
      </div>
      {open === s.id && <div style={{ marginTop: 10, borderTop: `1px solid ${LINE}`, paddingTop: 10 }}>
        {can('edit') && <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}><span style={{ color: MUTED, fontSize: 13 }}>{t('تغيير الحالة يدويًا', 'Set status manually')}</span><select style={{ ...inp, width: 220 }} value={s.status} onChange={(e) => setStatus(s.id, e.target.value)}>{Object.keys(SHIP_STATUS).map((k) => <option key={k} value={k}>{en ? SHIP_STATUS[k][1] : SHIP_STATUS[k][0]}</option>)}</select></label>}
        {s.events.map((ev, i) => <div key={i} style={{ fontSize: 13.5, padding: '3px 0', color: NAVY }}>{new Date(ev.at).toLocaleString(en ? 'en-GB' : 'ar-EG')} : <b>{en ? (SHIP_STATUS[ev.status]?.[1] ?? ev.status) : (SHIP_STATUS[ev.status]?.[0] ?? ev.status)}</b> {ev.note && <span style={{ color: MUTED }}>({ev.note})</span>}</div>)}
      </div>}
    </div>)}</div>
  </Card>;
}
function CarriersPane({ t, en, can }: { t: T; en: boolean; can: (a: string) => boolean }) {
  const [cars, setCars] = useState<CarrierD[]>([]); const [ok, setOk] = useState<Record<string, string>>({}); const [err, setErr] = useState<Record<string, string>>({});
  const load = () => api<CarrierD[]>('/admin/carriers').then(setCars).catch((e) => setErr({ all: errText(e) }));
  useEffect(() => { load(); }, []);
  const upd = (code: string, p: Partial<CarrierD>) => setCars((v) => v.map((c) => (c.code === code ? { ...c, ...p } : c)));
  const updF = (code: string, key: string, value: string) => setCars((v) => v.map((c) => (c.code === code ? { ...c, fields: c.fields.map((f) => (f.key === key ? { ...f, value } : f)) } : c)));
  const save = (c: CarrierD) => { setOk({ ...ok, [c.code]: '' }); setErr({}); api('/admin/carriers/' + c.code, { method: 'PUT', body: { enabled: c.enabled, testMode: c.testMode, values: Object.fromEntries(c.fields.map((f) => [f.key, f.value])) } }).then(() => { setOk({ ...ok, [c.code]: t('تم الحفظ.', 'Saved.') }); load(); }).catch((e) => setErr({ [c.code]: errText(e) })); };
  const test = (c: CarrierD) => { setOk({ ...ok, [c.code]: '' }); setErr({}); api<{ ok: boolean; simulated: boolean; message: string }>(`/admin/carriers/${c.code}/test`, { method: 'POST' }).then((r) => { if (r.simulated) setOk({ ...ok, [c.code]: t('الشركة لسه تجريبية: مفيش بيانات اعتماد مفعّلة.', 'Still simulated: no active credentials.') }); else if (r.ok) setOk({ ...ok, [c.code]: t('الاتصال شغال. ', 'Connection works. ') + r.message }); else setErr({ [c.code]: r.message }); }).catch((e) => setErr({ [c.code]: errText(e) })); };
  return <div style={{ display: 'grid', gap: 12 }}>
    <Card><b style={{ fontSize: 18 }}>{t('شركات الشحن', 'Shipping carriers')}</b><p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8, margin: '6px 0 0' }}>{t('كل شركة ليها حساب وبيانات اعتماد خاصة بكِ من عند الشركة نفسها. لحد ما تدخليها وتفعّلي الشركة، الشحنات والأسعار بتكون تجريبية (محاكاة) وبتظهر بعلامة "تجريبي". كلمات السر والمفاتيح بتتحفظ ومش بتظهر تاني.', 'Each carrier needs your own account and credentials from the carrier. Until you enter them and enable the carrier, shipments and rates are simulated and marked Simulated. Secrets are saved and never shown again.')}</p><Msg ok="" err={err.all || ''} /></Card>
    {cars.map((c) => <Card key={c.code}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}><b style={{ fontSize: 17 }}>{en ? c.nameEn : c.nameAr}</b><span style={{ color: MUTED, fontSize: 13 }}>{c.scope}</span>{c.live ? <Badge c="#16A34A">{t('بيانات مُدخلة (حقيقي)', 'Credentials set (live)')}</Badge> : <Badge c="#B45309">{t('تجريبي', 'Simulated')}</Badge>}<a href={c.docsUrl} target="_blank" rel="noreferrer" style={{ marginInlineStart: 'auto', color: ORANGE, fontSize: 13, fontWeight: 700 }}>{t('وثائق الشركة', 'API docs')}</a></div>
      <div style={row}>{c.fields.map((f) => <Field key={f.key} label={en ? f.labelEn : f.labelAr}><input style={{ ...inp, direction: 'ltr' }} type={f.secret ? 'password' : 'text'} autoComplete="new-password" value={f.value} onChange={(e) => updF(c.code, f.key, e.target.value)} disabled={!can('edit')} /></Field>)}</div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={c.enabled} disabled={!can('edit')} onChange={(e) => upd(c.code, { enabled: e.target.checked })} />{t('مفعّلة', 'Enabled')}</label>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={c.testMode} disabled={!can('edit')} onChange={(e) => upd(c.code, { testMode: e.target.checked })} />{t('وضع التجربة (Sandbox)', 'Test mode (sandbox)')}</label>
        {can('edit') && <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 8 }}><button style={btn('#fff', NAVY)} onClick={() => test(c)}>{t('اختبار الاتصال', 'Test connection')}</button><button style={btn(ORANGE)} onClick={() => save(c)}>{t('حفظ', 'Save')}</button></span>}
      </div>
      <Msg ok={ok[c.code] || ''} err={err[c.code] || ''} />
    </Card>)}
  </div>;
}
interface QuoteR { code: string; nameAr: string; nameEn: string; simulated: boolean; error: string | null; rates: { service: string; price: number; currency: string; days: number }[] }
function QuotePane({ t, en, can }: { t: T; en: boolean; can: (a: string) => boolean }) {
  const [q, setQ] = useState({ fromCity: 'Cairo', toCity: '', toCountry: 'EG', weightKg: 1, pieces: 1 }); const [res, setRes] = useState<QuoteR[] | null>(null); const [err, setErr] = useState('');
  const go = () => { setErr(''); api<QuoteR[]>('/admin/shipments/quote', { method: 'POST', body: q }).then(setRes).catch((e) => setErr(errText(e))); };
  return <Card>
    <b style={{ fontSize: 18 }}>{t('مقارنة أسعار الشحن', 'Compare shipping rates')}</b>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('بتظهر الأسعار من شركات الشحن المفعّلة فقط. الأسعار التجريبية تقديرية ومش من الشركة.', 'Shows rates from enabled carriers only. Simulated rates are estimates, not from the carrier.')}</p>
    <div style={row}>
      <Field label={t('من مدينة', 'From city')}><input style={inp} value={q.fromCity} onChange={(e) => setQ({ ...q, fromCity: e.target.value })} /></Field>
      <Field label={t('إلى مدينة', 'To city')}><input style={inp} value={q.toCity} onChange={(e) => setQ({ ...q, toCity: e.target.value })} /></Field>
      <Field label={t('كود الدولة (EG)', 'Country code (EG)')} w={140}><input style={{ ...inp, direction: 'ltr' }} value={q.toCountry} onChange={(e) => setQ({ ...q, toCountry: e.target.value })} /></Field>
      <Field label={t('الوزن (كجم)', 'Weight (kg)')} w={110}><input style={inp} type="number" min={0.1} step={0.1} value={q.weightKg} onChange={(e) => setQ({ ...q, weightKg: Number(e.target.value) })} /></Field>
    </div>
    {can('edit') ? <button style={btn(NAVY)} onClick={go}>{t('احسبي الأسعار', 'Get rates')}</button> : <div style={{ color: MUTED }}>{t('محتاجة صلاحية التعديل.', 'Needs edit permission.')}</div>}
    <Msg ok="" err={err} />
    {res && res.length === 0 && <div style={{ color: MUTED, padding: 14 }}>{t('مفيش شركات مفعّلة. فعّلي شركة من تبويب شركات الشحن.', 'No enabled carriers. Enable one in the Carriers tab.')}</div>}
    <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>{res?.map((r) => <div key={r.code} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 12 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><b>{en ? r.nameEn : r.nameAr}</b>{r.simulated ? <Badge c="#B45309">{t('تجريبي', 'Simulated')}</Badge> : <Badge c="#16A34A">{t('من الشركة', 'From carrier')}</Badge>}</div>
      {r.error && <div style={{ color: '#991B1B', marginTop: 6 }}>{r.error}</div>}
      {r.rates.map((x, i) => <div key={i} style={{ padding: '4px 0', fontSize: 14 }}>{x.service}: <b>{x.price} {x.currency}</b>{x.days > 0 && <span style={{ color: MUTED }}> ({x.days} {t('أيام', 'days')})</span>}</div>)}
    </div>)}</div>
  </Card>;
}


/* ============================ Sidebar icons and menu order ============================ */
const ICON_PATHS: Record<string, string> = {
  overview: 'M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z',
  suppliers: 'M3 21V9l6 3V9l6 3V4h6v17zM7 17h2M13 17h2M17 17h2',
  products: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  categories: 'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01',
  buyers: 'M16 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M9.5 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-2a4 4 0 00-3-3.9M16 3.1a3.5 3.5 0 010 6.8',
  orders: 'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0',
  rfqs: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M8 13h8M8 17h5',
  reviews: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  messages: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  payments: 'M2 6h20v12H2zM2 10h20M6 15h4',
  shipping: 'M1 4h13v12H1zM14 8h4l4 4v4h-8zM6 19.5a1.8 1.8 0 100-.1M18 19.5a1.8 1.8 0 100-.1',
  marketing: 'M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1zM15 9a4 4 0 010 6M18 6a8 8 0 010 12',
  subs: 'M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 7.7l5.4-.8z',
  reports: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  verifications: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5zM8.5 12l2.5 2.5 4.5-5',
  notifications: 'M6 17h12l-1.5-2V11a4.5 4.5 0 00-9 0v4zM10 20h4',
  coupons: 'M3 9a2 2 0 002-2h14a2 2 0 002 2v0a2 2 0 000 6v0a2 2 0 00-2 2H5a2 2 0 00-2-2v0a2 2 0 000-6zM9 9l6 6M9.5 9.5h.01M14.5 14.5h.01',
  tickets: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  banners: 'M3 5h18v14H3zM3 15l5-4 4 3 3-2 6 4M8.5 9.5h.01',
  staff: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 01-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 01-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 012.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 012.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z',
  settings: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',
};
export function MenuIcon({ k, size = 18, color = 'currentColor' }: { k: string; size?: number; color?: string }) {
  const appIcon = 'M7 2.5h10a2.4 2.4 0 012.4 2.4v14.2a2.4 2.4 0 01-2.4 2.4H7a2.4 2.4 0 01-2.4-2.4V4.9A2.4 2.4 0 017 2.5zM11 18.4h2';
  const d = ICON_PATHS[k] ?? (k.startsWith('app') ? appIcon : ICON_PATHS.overview);
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: '0 0 auto' }}><path d={d} /></svg>;
}
/** Settings card: move every sidebar item up or down. Settings itself always stays last. */
export function MenuOrderAdmin({ t, items, order, onSaved }: { t: T; items: [string, string, string][]; order: string[]; onSaved: (o: string[]) => void }) {
  const [list, setList] = useState<string[]>(order); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => setList(order), [order.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const lab = (k: string) => { const i = items.find((x) => x[0] === k); return i ? t(i[1], i[2]) : k; };
  const move = (i: number, d: number) => setList((v) => { const a = [...v]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const save = () => { setOk(''); setErr(''); api('/admin/menu', { method: 'PUT', body: list }).then(() => { onSaved(list); setOk(t('تم حفظ ترتيب القائمة.', 'Menu order saved.')); }).catch((e) => setErr(errText(e))); };
  const reset = () => { setOk(''); api('/admin/menu', { method: 'PUT', body: [] }).then(() => { onSaved([]); setOk(t('رجعت للترتيب الأصلي.', 'Back to the default order.')); }).catch((e) => setErr(errText(e))); };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('ترتيب قائمة لوحة التحكم', 'Dashboard menu order')}</b><div style={{ display: 'flex', gap: 8 }}><button style={btn('#fff', NAVY)} onClick={reset}>{t('الترتيب الأصلي', 'Default order')}</button><button style={btn(ORANGE)} onClick={save}>{t('حفظ الترتيب', 'Save order')}</button></div></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('استخدمي الأسهم لتحريك أي بند لفوق أو لتحت. الإعدادات بتفضل آخر بند دايمًا. الترتيب ده خاص بحسابك.', 'Use the arrows to move any item up or down. Settings always stays last. The order is saved for your account.')}</p>
    <Msg ok={ok} err={err} />
    <div data-testid="menu-order" style={{ display: 'grid', gap: 6 }}>{list.map((k, i) => <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${LINE}`, borderRadius: 10, padding: '6px 10px', color: NAVY }}>
      <MenuIcon k={k} /><span style={{ fontWeight: 700, flex: 1 }}>{lab(k)}</span>
      <button aria-label="up" disabled={i === 0} onClick={() => move(i, -1)} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '4px 10px', opacity: i === 0 ? 0.35 : 1 }}>↑</button>
      <button aria-label="down" disabled={i === list.length - 1} onClick={() => move(i, 1)} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '4px 10px', opacity: i === list.length - 1 ? 0.35 : 1 }}>↓</button>
    </div>)}</div>
  </Card>;
}

/* ============================ Owner sets a user's password ============================ */
/** Button + small popup: the owner admin types a new password (8+ characters) for one account. Only the owner can change passwords. */
export function SetPasswordBtn({ userId, t, name }: { userId: number; t: T; name?: string }) {
  const [open, setOpen] = useState(false); const [pw, setPw] = useState(''); const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [owner, setOwner] = useState(false);
  useEffect(() => { api<{ owner: boolean }>('/admin/me').then((r) => setOwner(r.owner)).catch(() => undefined); }, []);
  if (!owner) return null;
  const go = () => { setErr(''); setOk(''); if (pw.length < 8) { setErr(t('كلمة المرور 8 أحرف على الأقل.', 'At least 8 characters.')); return; } api(`/admin/users/${userId}/password`, { method: 'PUT', body: { password: pw } }).then(() => { setOk(t('تم تعيين كلمة المرور.', 'Password set.')); setPw(''); }).catch((e) => setErr(errText(e))); };
  return <>
    <button data-testid="set-pw" style={btn('#fff', NAVY)} onClick={() => { setOpen(true); setOk(''); setErr(''); }}>{t('كلمة المرور', 'Password')}</button>
    {open && <div role="dialog" onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 2000, display: 'grid', placeItems: 'center', padding: 12 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, padding: 18, width: 'min(420px,100%)', color: NAVY, boxSizing: 'border-box' }}>
        <b style={{ fontSize: 17 }}>{t('تعيين كلمة مرور جديدة', 'Set a new password')}{name ? ` - ${name}` : ''}</b>
        <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('المستخدم نفسه مش بيقدر يغيّر كلمة المرور. سلّمه الكلمة الجديدة بنفسك.', 'The user cannot change the password. Give the new one to them yourself.')}</p>
        <input data-testid="set-pw-input" type="password" autoComplete="new-password" dir="ltr" style={inp} placeholder={t('كلمة المرور الجديدة (8 أحرف على الأقل)', 'New password (8+ characters)')} value={pw} onChange={(e) => setPw(e.target.value)} />
        <Msg ok={ok} err={err} />
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button data-testid="set-pw-save" style={btn(ORANGE)} onClick={go}>{t('حفظ', 'Save')}</button><button style={btn('#fff', NAVY)} onClick={() => setOpen(false)}>{t('إغلاق', 'Close')}</button></div>
      </div></div>}
  </>;
}

/* ============================ Pages & articles ============================ */
interface CustomPageFull extends CustomPageNav { bodyAr?: string; bodyEn?: string }
interface ArticleRow { id: number; slug: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; image: string; excerptAr: string; excerptEn: string; published: boolean; createdAt: string }
const BUILTIN_PAGES: [string, string, string][] = [
  ['الرئيسية', 'Home', 'home'], ['كل المنتجات', 'All products', 'products'], ['الفئات', 'Categories', 'categories'], ['الموردون', 'Suppliers', 'supplier-search'], ['الموردون حسب المنطقة', 'Suppliers by region', 'region-suppliers'],
  ['طلب عروض الأسعار', 'Request for quotation', 'rfq'], ['ضمان التجارة', 'Trade Assurance', 'trade-assurance'], ['تخصيص سريع', 'Fast customization', 'fast-customization'], ['الأعلى تقييمًا', 'Top ranking', 'top-ranking'],
  ['الباقات', 'Plans', 'sell-plans'], ['كن موردًا', 'Become a supplier', 'become-supplier'], ['من نحن', 'About us', 'about'], ['تواصل معنا', 'Contact us', 'contact'], ['الدعم', 'Support', 'support'],
  ['مركز المساعدة', 'Help Center', 'help-center'], ['الإبلاغ عن إساءة', 'Report abuse', 'report-abuse'], ['البحث بالصورة', 'Search by image', 'image-search'], ['Exeu AI', 'Exeu AI', 'ai-mode'],
  ['سياسة الخصوصية', 'Privacy policy', 'privacy'], ['الشروط والأحكام', 'Terms & conditions', 'terms'], ['الاسترداد والإرجاع', 'Returns & refunds', 'returns'], ['سياسة الشحن', 'Shipping policy', 'shipping'],
  ['التوثيق والمراجعة', 'Verification & review', 'verification'], ['المقالات', 'Articles', 'articles']];
const EMPTY_PAGE: CustomPageFull = { slug: '', titleAr: '', titleEn: '', bodyAr: '', bodyEn: '', showHeader: false, showMenu: true, footerCol: -1 };
const EMPTY_ART: ArticleRow = { id: 0, slug: '', titleAr: '', titleEn: '', bodyAr: '', bodyEn: '', image: '', excerptAr: '', excerptEn: '', published: true, createdAt: '' };
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Page manager: built-in pages on/off/delete/restore + custom pages CRUD. */
export function PagesAdmin({ t, en }: { t: T; en: boolean }) {
  const [custom, setCustom] = useState<CustomPageFull[]>([]); const [off, setOff] = useState<string[]>([]); const [deleted, setDeleted] = useState<string[]>([]);
  const [edit, setEdit] = useState<CustomPageFull | null>(null); const [isNew, setIsNew] = useState(false);
  const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api<{ custom: CustomPageFull[]; off: string[]; deleted: string[] }>('/admin/pages').then((r) => { setCustom(r.custom ?? []); setOff(r.off ?? []); setDeleted(r.deleted ?? []); }).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const saveBuiltin = (no: string[], nd: string[]) => { setOk(''); setErr(''); api('/admin/pages-builtin', { method: 'PUT', body: { off: no, deleted: nd } }).then(() => { setOff(no); setDeleted(nd); setOk(t('تم الحفظ.', 'Saved.')); }).catch((e) => setErr(errText(e))); };
  const bn = (slug: string) => { const f = BUILTIN_PAGES.find((b) => b[2] === slug); return en ? f?.[1] ?? slug : f?.[0] ?? slug; };
  const openNew = () => { setIsNew(true); setEdit({ ...EMPTY_PAGE }); };
  const savePage = () => {
    if (!edit) return; setBusy(true); setOk(''); setErr('');
    const req = isNew ? api('/admin/pages', { method: 'POST', body: edit }) : api(`/admin/pages/${encodeURIComponent(edit.slug)}`, { method: 'PUT', body: edit });
    req.then(() => { setOk(t('تم حفظ الصفحة.', 'Page saved.')); setEdit(null); load(); }).catch((e) => setErr(errText(e))).finally(() => setBusy(false));
  };
  const delPage = (slug: string) => { if (!window.confirm(t('متأكدة من حذف الصفحة نهائيًا؟', 'Delete this page for good?'))) return; api(`/admin/pages/${encodeURIComponent(slug)}`, { method: 'DELETE' }).then(load).catch((e) => setErr(errText(e))); };
  const colOpts: [number, string][] = [[-1, t('مش في الفوتر', 'Not in footer')], ...FOOT_COLS.map((c, i) => [i, en ? c.en : c.ar] as [number, string])];
  return <div style={{ display: 'grid', gap: 14 }}>
    <Msg ok={ok} err={err} />
    <Card>
      <b style={{ fontSize: 17 }}>{t('الصفحات الأساسية: إظهار وإيقاف وحذف', 'Built-in pages: show, switch off, delete')}</b>
      <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('الإيقاف بيخفي الصفحة من الموقع والقوائم مؤقتًا. الحذف بيشيلها من الموقع وتقدري ترجعيها من قسم المحذوفات تحت.', 'Switching off hides the page from the site and menus for now. Deleting removes it from the site, and you can bring it back from the deleted section below.')}</p>
      <div style={{ display: 'grid', gap: 6 }}>{BUILTIN_PAGES.filter(([, , sl]) => !deleted.includes(sl)).map(([a, e, sl]) => { const isOff = off.includes(sl); return <div key={sl} style={{ display: 'flex', gap: 10, alignItems: 'center', border: `1px solid ${isOff ? '#F3D6D6' : LINE}`, background: isOff ? '#FDF6F6' : '#fff', borderRadius: 10, padding: '6px 10px' }}>
        <b style={{ flex: 1, fontSize: 14 }}>{en ? e : a}</b>
        <span style={{ fontSize: 12, color: isOff ? '#B91C1C' : '#166534', fontWeight: 800 }}>{isOff ? t('موقوفة', 'Off') : t('ظاهرة', 'Live')}</span>
        <button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '5px 12px' }} onClick={() => saveBuiltin(isOff ? off.filter((x) => x !== sl) : [...off, sl], deleted)}>{isOff ? t('تشغيل', 'Switch on') : t('إيقاف', 'Switch off')}</button>
        <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', padding: '5px 12px' }} onClick={() => { if (window.confirm(t('حذف الصفحة من الموقع؟ تقدري ترجعيها بعدين.', 'Delete the page from the site? You can restore it later.'))) saveBuiltin(off.filter((x) => x !== sl), [...deleted, sl]); }}>{t('حذف', 'Delete')}</button>
      </div>; })}</div>
      {deleted.length > 0 && <>
        <div style={{ height: 10 }} />
        <b style={{ fontSize: 14, color: '#B91C1C' }}>{t('صفحات محذوفة', 'Deleted pages')}</b>
        <div style={{ display: 'grid', gap: 6 }}>{deleted.map((sl) => <div key={sl} style={{ display: 'flex', gap: 10, alignItems: 'center', border: '1px solid #F3D6D6', background: '#FDF6F6', borderRadius: 10, padding: '6px 10px' }}>
          <b style={{ flex: 1, fontSize: 14, color: '#7F1D1D' }}>{bn(sl)}</b>
          <button style={{ ...btn(NAVY), padding: '5px 12px' }} onClick={() => saveBuiltin(off, deleted.filter((x) => x !== sl))}>{t('استرجاع', 'Restore')}</button>
        </div>)}</div>
      </>}
    </Card>
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 17 }}>{t('صفحات مخصصة', 'Custom pages')}</b><button style={btn(NAVY)} onClick={openNew}>+ {t('صفحة جديدة', 'New page')}</button></div>
      <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('صفحة جديدة بعنوان ومحتوى عربي وإنجليزي. اختاري تظهر في شريط الخدمات أو القائمة الجانبية أو عمود في الفوتر، وتقدري ترتبيها من تبويب "الهيدر والقوائم والفوتر".', 'A new page with Arabic and English title and content. Choose to show it in the services strip, the side menu or a footer column, and reorder it from the "Header, menus & footer" tab.')}</p>
      {custom.length === 0 && !edit && <div style={{ color: MUTED, padding: 14, textAlign: 'center' }}>{t('لسه مفيش صفحات مخصصة.', 'No custom pages yet.')}</div>}
      <div style={{ display: 'grid', gap: 6 }}>{custom.map((p) => <div key={p.slug} style={{ display: 'flex', gap: 10, alignItems: 'center', border: `1px solid ${LINE}`, borderRadius: 10, padding: '6px 10px' }}>
        <b style={{ flex: 1, fontSize: 14 }}>{en ? p.titleEn : p.titleAr}</b>
        <span style={{ fontSize: 12, color: MUTED, direction: 'ltr' }}>/{p.slug}</span>
        <button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '5px 12px' }} onClick={() => { setIsNew(false); setEdit({ ...EMPTY_PAGE, ...p }); }}>{t('تعديل', 'Edit')}</button>
        <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', padding: '5px 12px' }} onClick={() => delPage(p.slug)}>{t('حذف', 'Delete')}</button>
      </div>)}</div>
      {edit && <div style={{ border: `1.5px solid ${ORANGE}`, borderRadius: 12, padding: 14, marginTop: 10, display: 'grid', gap: 10 }}>
        <b style={{ color: NAVY }}>{isNew ? t('صفحة جديدة', 'New page') : t('تعديل صفحة', 'Edit page')}</b>
        <div style={row}><Field label={t('العنوان (عربي)', 'Title (AR)')}><input style={inp} value={edit.titleAr} onChange={(e) => setEdit({ ...edit, titleAr: e.target.value })} /></Field><Field label={t('العنوان (إنجليزي)', 'Title (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={edit.titleEn} onChange={(e) => { const v = e.target.value; setEdit({ ...edit, titleEn: v, slug: isNew ? slugify(v) : edit.slug }); }} /></Field>{isNew && <Field label={t('الرابط (حروف لاتينية)', 'Slug (latin)')} w={190}><input style={{ ...inp, direction: 'ltr' }} value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: slugify(e.target.value) })} /></Field>}</div>
        <Field label={t('المحتوى (عربي)', 'Content (AR)')}><textarea style={{ ...inp, minHeight: 110 }} value={edit.bodyAr ?? ''} onChange={(e) => setEdit({ ...edit, bodyAr: e.target.value })} /></Field>
        <Field label={t('المحتوى (إنجليزي)', 'Content (EN)')}><textarea style={{ ...inp, minHeight: 110, direction: 'ltr' }} value={edit.bodyEn ?? ''} onChange={(e) => setEdit({ ...edit, bodyEn: e.target.value })} /></Field>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}><input type="checkbox" checked={edit.showHeader} onChange={(e) => setEdit({ ...edit, showHeader: e.target.checked })} />{t('رابط في شريط الخدمات', 'Link in services strip')}</label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}><input type="checkbox" checked={edit.showMenu} onChange={(e) => setEdit({ ...edit, showMenu: e.target.checked })} />{t('رابط في القائمة الجانبية', 'Link in side menu')}</label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}>{t('عمود الفوتر', 'Footer column')}<select style={{ ...inp, width: 'auto' }} value={edit.footerCol} onChange={(e) => setEdit({ ...edit, footerCol: Number(e.target.value) })}>{colOpts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
        </div>
        <div style={{ display: 'flex', gap: 8 }}><button style={btn(ORANGE)} disabled={busy} onClick={savePage}>{busy ? '...' : t('حفظ الصفحة', 'Save page')}</button><button style={btn('#fff', NAVY)} onClick={() => setEdit(null)}>{t('إلغاء', 'Cancel')}</button></div>
      </div>}
    </Card>
  </div>;
}

/** Articles manager: list, create, edit, publish/unpublish, delete. */
export function ArticlesAdmin({ t, en }: { t: T; en: boolean }) {
  const [list, setList] = useState<ArticleRow[]>([]); const [edit, setEdit] = useState<ArticleRow | null>(null); const [isNew, setIsNew] = useState(false);
  const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api<ArticleRow[]>('/admin/articles').then((r) => setList(r ?? [])).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const save = () => {
    if (!edit) return; setBusy(true); setOk(''); setErr('');
    const req = isNew ? api('/admin/articles', { method: 'POST', body: edit }) : api(`/admin/articles/${edit.id}`, { method: 'PUT', body: edit });
    req.then(() => { setOk(t('تم حفظ المقال.', 'Article saved.')); setEdit(null); load(); }).catch((e) => setErr(errText(e))).finally(() => setBusy(false));
  };
  const del = (a: ArticleRow) => { if (!window.confirm(t(`حذف المقال "${a.titleAr}" نهائيًا؟`, `Delete "${a.titleEn}" for good?`))) return; api(`/admin/articles/${a.id}`, { method: 'DELETE' }).then(load).catch((e) => setErr(errText(e))); };
  const togglePub = (a: ArticleRow) => api(`/admin/articles/${a.id}`, { method: 'PUT', body: { published: !a.published } }).then(load).catch((e) => setErr(errText(e)));
  const pickImg = async (f?: File) => { if (!f || !edit) return; setBusy(true); setErr(''); try { const u = await upload(f); setEdit({ ...edit, image: u }); } catch (e) { setErr(errText(e)); } setBusy(false); };
  return <Card>
    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}><b style={{ fontSize: 18 }}>{t('المقالات', 'Articles')}</b><button style={btn(NAVY)} onClick={() => { setIsNew(true); setEdit({ ...EMPTY_ART }); }}>+ {t('مقال جديد', 'New article')}</button></div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.8 }}>{t('المقالات بتظهر في صفحة "المقالات" على الموقع. المقال غير المنشور محفوظ هنا بس ومش ظاهر للزوار.', 'Articles appear on the site\'s Articles page. An unpublished article is kept here but hidden from visitors.')}</p>
    <Msg ok={ok} err={err} />
    {list.length === 0 && !edit && <div style={{ color: MUTED, padding: 14, textAlign: 'center' }}>{t('لسه مفيش مقالات.', 'No articles yet.')}</div>}
    <div style={{ display: 'grid', gap: 6 }}>{list.map((a) => <div key={a.id} style={{ display: 'flex', gap: 10, alignItems: 'center', border: `1px solid ${LINE}`, borderRadius: 10, padding: '6px 10px' }}>
      {a.image && <img src={a.image} alt="" style={{ width: 52, height: 38, objectFit: 'cover', borderRadius: 6, flex: '0 0 auto' }} />}
      <b style={{ flex: 1, fontSize: 14 }}>{en ? a.titleEn : a.titleAr}</b>
      <button style={{ ...btn('#fff', a.published ? '#166534' : '#B91C1C'), border: `1px solid ${a.published ? '#166534' : '#B91C1C'}`, padding: '5px 12px' }} onClick={() => togglePub(a)}>{a.published ? t('منشور', 'Live') : t('غير منشور', 'Draft')}</button>
      <button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '5px 12px' }} onClick={() => { setIsNew(false); setEdit({ ...EMPTY_ART, ...a }); }}>{t('تعديل', 'Edit')}</button>
      <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', padding: '5px 12px' }} onClick={() => del(a)}>{t('حذف', 'Delete')}</button>
    </div>)}</div>
    {edit && <div style={{ border: `1.5px solid ${ORANGE}`, borderRadius: 12, padding: 14, marginTop: 12, display: 'grid', gap: 10 }}>
      <b style={{ color: NAVY }}>{isNew ? t('مقال جديد', 'New article') : t('تعديل مقال', 'Edit article')}</b>
      <div style={row}><Field label={t('العنوان (عربي)', 'Title (AR)')}><input style={inp} value={edit.titleAr} onChange={(e) => setEdit({ ...edit, titleAr: e.target.value })} /></Field><Field label={t('العنوان (إنجليزي)', 'Title (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={edit.titleEn} onChange={(e) => { const v = e.target.value; setEdit({ ...edit, titleEn: v, slug: isNew ? slugify(v) : edit.slug }); }} /></Field><Field label={t('الرابط (حروف لاتينية)', 'Slug (latin)')} w={190}><input style={{ ...inp, direction: 'ltr' }} value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: slugify(e.target.value) })} /></Field></div>
      <div style={row}><Field label={t('مقتطف قصير (عربي)', 'Short excerpt (AR)')}><input style={inp} value={edit.excerptAr} onChange={(e) => setEdit({ ...edit, excerptAr: e.target.value })} /></Field><Field label={t('مقتطف قصير (إنجليزي)', 'Short excerpt (EN)')}><input style={{ ...inp, direction: 'ltr' }} value={edit.excerptEn} onChange={(e) => setEdit({ ...edit, excerptEn: e.target.value })} /></Field></div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {edit.image && <img src={edit.image} alt="" style={{ width: 120, height: 72, objectFit: 'cover', borderRadius: 8, border: `1px solid ${LINE}` }} />}
        <label style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, cursor: 'pointer' }}>{busy ? '...' : t('رفع صورة', 'Upload image')}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => pickImg(e.target.files?.[0])} /></label>
        {edit.image && <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C' }} onClick={() => setEdit({ ...edit, image: '' })}>{t('إزالة الصورة', 'Remove image')}</button>}
      </div>
      <Field label={t('المحتوى (عربي)', 'Content (AR)')}><textarea style={{ ...inp, minHeight: 160 }} value={edit.bodyAr} onChange={(e) => setEdit({ ...edit, bodyAr: e.target.value })} /></Field>
      <Field label={t('المحتوى (إنجليزي)', 'Content (EN)')}><textarea style={{ ...inp, minHeight: 160, direction: 'ltr' }} value={edit.bodyEn} onChange={(e) => setEdit({ ...edit, bodyEn: e.target.value })} /></Field>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}><input type="checkbox" checked={edit.published} onChange={(e) => setEdit({ ...edit, published: e.target.checked })} />{t('منشور على الموقع', 'Published on the site')}</label>
      <div style={{ display: 'flex', gap: 8 }}><button style={btn(ORANGE)} disabled={busy} onClick={save}>{busy ? '...' : t('حفظ المقال', 'Save article')}</button><button style={btn('#fff', NAVY)} onClick={() => setEdit(null)}>{t('إلغاء', 'Cancel')}</button></div>
    </div>}
  </Card>;
}
