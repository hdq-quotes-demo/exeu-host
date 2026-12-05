import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { api, getSession } from '../lib/api';

/**
 * "التطبيق" group in the admin console: the mobile app's own dashboard, in the same console and behind the same login.
 * Every screen here reads and writes /api/appadmin/* (see AppController.cs). The app itself reads the result live from
 * /api/app/config, so a change saved here shows up in the app on its next refresh - no rebuild, no new APK.
 */
const NAVY = '#0B2F62', ORANGE = '#C0922B', MUTED = '#6B7A90', LINE = '#E6EAF0', INK = '#0A2A5E';
type T = (a: string, e: string) => string;
const btn = (bg: string, fg = '#fff'): CSSProperties => ({ background: bg, color: fg, border: 0, borderRadius: 8, padding: '8px 14px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const inp: CSSProperties = { border: `1px solid ${LINE}`, borderRadius: 8, padding: '9px 10px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box', background: '#fff' };
const row: CSSProperties = { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 };
const errText = (e: unknown) => String((e as Error).message || '');
const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, minWidth: 0, boxSizing: 'border-box', maxWidth: '100%', ...style }}>{children}</div>;
const Field = ({ label, children, w }: { label: string; children: ReactNode; w?: number }) => <label style={{ display: 'block', flex: w ? `0 0 ${w}px` : 1, minWidth: 130 }}><div style={{ fontSize: 12.5, color: MUTED, marginBottom: 3 }}>{label}</div>{children}</label>;
const Msg = ({ ok, err }: { ok: string; err: string }) => <>{ok && <div role="status" style={{ background: '#DCFCE7', color: '#166534', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{ok}</div>}{err && <div role="alert" style={{ background: '#FEE2E2', color: '#991B1B', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{err}</div>}</>;
const Head = ({ t, ar, en, note, right }: { t: T; ar: string; en: string; note: string; right?: ReactNode }) => <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}><b style={{ fontSize: 18 }}>{t(ar, en)}</b>{right}</div>;
const Hint = ({ children }: { children: ReactNode }) => <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.85, margin: '4px 0 12px' }}>{children}</p>;
async function uploadImg(file: File): Promise<string> {
  const fd = new FormData(); fd.append('file', file);
  const r = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd });
  const j = (await r.json()) as { url?: string; error?: string }; if (!r.ok || !j.url) throw new Error(j.error || 'upload failed'); return j.url;
}

/* ============================ theme ============================ */
interface Theme { primary: string; secondary: string; button: string; buttonText: string; background: string; text: string; muted: string; border: string; accent: string; dark: boolean }
const THEME_FIELDS: [keyof Theme, string, string][] = [['primary', 'اللون الأساسي (البرتقالي)', 'Primary'], ['secondary', 'الكحلي', 'Navy'], ['button', 'لون الأزرار', 'Button'], ['buttonText', 'نص الأزرار', 'Button text'], ['background', 'الخلفية', 'Background'], ['text', 'النص', 'Text'], ['muted', 'النص الباهت', 'Muted text'], ['border', 'الحدود', 'Borders'], ['accent', 'لون التمييز', 'Accent']];
export function AppThemeAdmin({ t }: { t: T; en: boolean }) {
  const [v, setV] = useState<Theme | null>(null); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<Theme>('/appadmin/settings/theme').then(setV).catch((e) => setErr(errText(e))); }, []);
  const save = () => { if (!v) return; setOk(''); setErr(''); api('/appadmin/settings/theme', { method: 'PUT', body: v }).then(() => setOk(t('تم حفظ الألوان. التطبيق هياخدها في أول تحديث.', 'Colours saved. The app picks them up on its next refresh.'))).catch((e) => setErr(errText(e))); };
  return <Card>
    <Head t={t} ar="ألوان التطبيق" en="App colours" note="" right={<button data-testid="app-theme-save" style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>} />
    <Hint>{t('دي نفس ألوان الموقع. أي تغيير هنا بيتطبق على التطبيق كله من غير ما نعمل نسخة جديدة.', 'These are the same colours as the site. A change here applies across the app without a new build.')}</Hint>
    <Msg ok={ok} err={err} />
    {v && <><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
      {THEME_FIELDS.map(([k, ar, e]) => <div key={k} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 10 }}>
        <div style={{ fontSize: 12.5, color: MUTED, marginBottom: 6 }}>{t(ar, e)}</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="color" aria-label={k} value={String(v[k])} onChange={(ev) => setV({ ...v, [k]: ev.target.value.toUpperCase() })} style={{ width: 44, height: 36, border: `1px solid ${LINE}`, borderRadius: 8, background: '#fff', padding: 2 }} />
          <input dir="ltr" style={inp} value={String(v[k])} onChange={(ev) => setV({ ...v, [k]: ev.target.value.toUpperCase() })} />
        </div></div>)}
    </div>
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, fontWeight: 700 }}><input type="checkbox" checked={v.dark} onChange={(e) => setV({ ...v, dark: e.target.checked })} />{t('وضع ليلي افتراضي', 'Dark mode by default')}</label>
    <div style={{ marginTop: 14, border: `1px dashed ${LINE}`, borderRadius: 12, padding: 12, background: v.background }}>
      <div style={{ background: v.secondary, color: '#fff', borderRadius: 10, padding: '10px 14px', fontWeight: 800 }}>Exeu</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <span style={{ background: v.button, color: v.buttonText, borderRadius: 8, padding: '8px 14px', fontWeight: 700 }}>{t('اشترِ الآن', 'Buy now')}</span>
        <span style={{ color: v.text, fontWeight: 700, alignSelf: 'center' }}>{t('سعر المنتج', 'Product price')}</span>
        <span style={{ color: v.muted, alignSelf: 'center' }}>{t('نص باهت', 'Muted text')}</span>
        <span style={{ background: v.accent, borderRadius: 99, padding: '4px 10px', fontWeight: 700, fontSize: 12 }}>{t('جديد', 'New')}</span>
      </div></div></>}
  </Card>;
}

/* ============================ ticker ============================ */
interface Ticker { enabled: boolean; ar: string[]; en: string[]; speed: number; showOnHome: boolean }
export function AppTickerAdmin({ t }: { t: T; en: boolean }) {
  const [v, setV] = useState<Ticker | null>(null); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<Ticker>('/appadmin/settings/ticker').then(setV).catch((e) => setErr(errText(e))); }, []);
  const save = () => { if (!v) return; setOk(''); setErr(''); api('/appadmin/settings/ticker', { method: 'PUT', body: v }).then(() => setOk(t('تم حفظ الشريط.', 'Ticker saved.'))).catch((e) => setErr(errText(e))); };
  return <Card>
    <Head t={t} ar="الشريط المتحرك" en="Ticker" note="" right={<button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>} />
    <Hint>{t('الشريط اللي بيمشي فوق في التطبيق. كل سطر رسالة.', 'The scrolling strip at the top of the app. One message per line.')}</Hint>
    <Msg ok={ok} err={err} />
    {v && <>
      <div style={row}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={v.enabled} onChange={(e) => setV({ ...v, enabled: e.target.checked })} />{t('مفعّل', 'Enabled')}</label>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={v.showOnHome} onChange={(e) => setV({ ...v, showOnHome: e.target.checked })} />{t('يظهر في الرئيسية', 'Show on home')}</label>
        <Field label={t('السرعة (5 - 200)', 'Speed (5 - 200)')} w={200}><input type="number" min={5} max={200} style={inp} value={v.speed} onChange={(e) => setV({ ...v, speed: Number(e.target.value) })} /></Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 12 }}>
        <Field label={t('بالعربي (سطر لكل رسالة)', 'Arabic (one per line)')}><textarea style={{ ...inp, minHeight: 120 }} value={v.ar.join('\n')} onChange={(e) => setV({ ...v, ar: e.target.value.split('\n') })} /></Field>
        <Field label={t('بالإنجليزي (سطر لكل رسالة)', 'English (one per line)')}><textarea dir="ltr" style={{ ...inp, minHeight: 120 }} value={v.en.join('\n')} onChange={(e) => setV({ ...v, en: e.target.value.split('\n') })} /></Field>
      </div></>}
  </Card>;
}

/* ============================ banners ============================ */
interface ABanner { id: number; imageUrl: string; titleAr: string; titleEn: string; buttonAr: string; buttonEn: string; target: string; active: boolean; order: number; from: string | null; to: string | null }
const emptyBanner = (): ABanner => ({ id: 0, imageUrl: '', titleAr: '', titleEn: '', buttonAr: '', buttonEn: '', target: '', active: true, order: 0, from: null, to: null });
export function AppBannersAdmin({ t }: { t: T; en: boolean }) {
  const [list, setList] = useState<ABanner[]>([]); const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api<ABanner[]>('/appadmin/settings/banners').then((r) => setList(r.map((b, i) => ({ ...b, order: b.order || i + 1 })))).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const upd = (i: number, p: Partial<ABanner>) => setList((v) => v.map((b, j) => (j === i ? { ...b, ...p } : b)));
  const save = () => { setOk(''); setErr(''); api('/appadmin/settings/banners', { method: 'PUT', body: list }).then(() => { setOk(t('تم حفظ بانرات التطبيق.', 'App banners saved.')); load(); }).catch((e) => setErr(errText(e))); };
  const pick = (i: number, f: File) => { setBusy(true); setErr(''); uploadImg(f).then((url) => upd(i, { imageUrl: url })).catch((e) => setErr(errText(e))).finally(() => setBusy(false)); };
  return <Card>
    <Head t={t} ar="بانرات التطبيق" en="App banners" note="" right={<div style={{ display: 'flex', gap: 8 }}><button style={btn(NAVY)} onClick={() => setList((v) => [...v, { ...emptyBanner(), order: v.length + 1 }])}>+ {t('بانر جديد', 'New banner')}</button><button style={btn(ORANGE)} onClick={save}>{t('حفظ الكل', 'Save all')}</button></div>} />
    <Hint>{t('الصور اللي بتلف في أول التطبيق. تقدرى تحددى ميعاد بداية ونهاية لكل بانر.', 'The images that rotate at the top of the app. Each banner can have a start and end date.')}</Hint>
    <Msg ok={ok} err={err} />{busy && <div style={{ color: MUTED, fontSize: 13 }}>{t('بيتم رفع الصورة…', 'Uploading image…')}</div>}
    <div style={{ display: 'grid', gap: 12 }}>{list.map((b, i) => <div key={i} style={{ border: `1px solid ${LINE}`, borderRadius: 12, padding: 12 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: '0 0 190px' }}>
          <div style={{ height: 90, borderRadius: 10, background: '#F4F6F9', border: `1px solid ${LINE}`, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>{b.imageUrl ? <img alt="" src={b.imageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ color: MUTED, fontSize: 12 }}>{t('مفيش صورة', 'No image')}</span>}</div>
          <label style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, display: 'inline-block', marginTop: 6, textAlign: 'center', width: '100%', boxSizing: 'border-box' }}>{t('اختارى صورة', 'Pick image')}<input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(i, f); }} /></label>
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={row}><Field label={t('العنوان بالعربي', 'Arabic title')}><input style={inp} value={b.titleAr} onChange={(e) => upd(i, { titleAr: e.target.value })} /></Field><Field label={t('العنوان بالإنجليزي', 'English title')}><input dir="ltr" style={inp} value={b.titleEn} onChange={(e) => upd(i, { titleEn: e.target.value })} /></Field></div>
          <div style={row}><Field label={t('نص الزرار عربي', 'Arabic button')}><input style={inp} value={b.buttonAr} onChange={(e) => upd(i, { buttonAr: e.target.value })} /></Field><Field label={t('نص الزرار إنجليزي', 'English button')}><input dir="ltr" style={inp} value={b.buttonEn} onChange={(e) => upd(i, { buttonEn: e.target.value })} /></Field></div>
          <div style={row}><Field label={t('الرابط عند الضغط', 'Tap target')}><input dir="ltr" style={inp} placeholder="/ar/products" value={b.target} onChange={(e) => upd(i, { target: e.target.value })} /></Field><Field label={t('الترتيب', 'Order')} w={110}><input type="number" style={inp} value={b.order} onChange={(e) => upd(i, { order: Number(e.target.value) })} /></Field></div>
          <div style={row}><Field label={t('من تاريخ', 'From')}><input type="date" style={inp} value={b.from ? b.from.slice(0, 10) : ''} onChange={(e) => upd(i, { from: e.target.value || null })} /></Field><Field label={t('إلى تاريخ', 'To')}><input type="date" style={inp} value={b.to ? b.to.slice(0, 10) : ''} onChange={(e) => upd(i, { to: e.target.value || null })} /></Field></div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', gap: 7, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={b.active} onChange={(e) => upd(i, { active: e.target.checked })} />{t('ظاهر', 'Active')}</label>
            <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', marginInlineStart: 'auto' }} onClick={() => setList((v) => v.filter((_, j) => j !== i))}>{t('حذف', 'Delete')}</button>
          </div></div></div></div>)}
      {list.length === 0 && <div style={{ color: MUTED, textAlign: 'center', padding: 16 }}>{t('مفيش بانرات. اضغطى "بانر جديد".', 'No banners yet. Press "New banner".')}</div>}</div>
  </Card>;
}

/* ============================ sign-in methods ============================ */
interface SignIn { google: boolean; email: boolean; whatsAppLink: boolean; whatsAppNumber: string; whatsAppOtp: boolean; sms: boolean; whatsAppProvider: string; smsProvider: string; googleClientId: string }
interface Secret { name: string; isSet: boolean }
export function AppSignInAdmin({ t }: { t: T; en: boolean }) {
  const [v, setV] = useState<SignIn | null>(null); const [sec, setSec] = useState<Secret[]>([]); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const [keyName, setKeyName] = useState(''); const [keyVal, setKeyVal] = useState('');
  const loadSec = () => api<Secret[]>('/appadmin/secrets').then(setSec).catch(() => undefined);
  useEffect(() => { api<SignIn>('/appadmin/settings/signin').then(setV).catch((e) => setErr(errText(e))); loadSec(); }, []);
  const save = () => { if (!v) return; setOk(''); setErr(''); api('/appadmin/settings/signin', { method: 'PUT', body: v }).then(() => setOk(t('تم حفظ طرق الدخول.', 'Sign-in methods saved.'))).catch((e) => setErr(errText(e))); };
  const putKey = () => { setOk(''); setErr(''); api(`/appadmin/secrets/${keyName}`, { method: 'PUT', body: { value: keyVal } }).then(() => { setOk(t('تم حفظ المفتاح (مش بيظهر تاني).', 'Key saved (it never shows again).')); setKeyVal(''); loadSec(); }).catch((e) => setErr(errText(e))); };
  const LAB: Record<string, string> = { 'twilio.sid': 'Twilio SID', 'twilio.token': 'Twilio token', 'twilio.wa_from': 'Twilio WhatsApp من', 'twilio.sms_from': 'Twilio SMS من', 'gateway.card.public': 'بوابة الدفع - المفتاح العام', 'gateway.card.secret': 'بوابة الدفع - المفتاح السري' };
  const SW: [keyof SignIn, string, string][] = [['google', 'دخول بجوجل', 'Google sign-in'], ['email', 'بريد وكلمة مرور', 'Email and password'], ['whatsAppLink', 'دخول بواتساب (ربط)', 'WhatsApp link'], ['whatsAppOtp', 'كود على واتساب', 'WhatsApp code'], ['sms', 'كود SMS', 'SMS code']];
  return <Card>
    <Head t={t} ar="طرق الدخول للتطبيق" en="App sign-in methods" note="" right={<button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>} />
    <Hint>{t('شغّلى الطرق اللي عايزاها. أي طريقة ليها مزود مش مظبوط بتفضل مقفولة تلقائيًا لحد ما تحطى مفاتيحه.', 'Turn on the methods you want. A method whose provider is not configured stays off automatically until its keys are saved.')}</Hint>
    <Msg ok={ok} err={err} />
    {v && <>
      <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>{SW.map(([k, ar, e]) => <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, border: `1px solid ${LINE}`, borderRadius: 10, padding: '8px 12px' }}><input type="checkbox" checked={Boolean(v[k])} onChange={(ev) => setV({ ...v, [k]: ev.target.checked })} />{t(ar, e)}</label>)}</div>
      <div style={row}>
        <Field label={t('رقم واتساب للمساعدة', 'WhatsApp number')}><input dir="ltr" style={inp} value={v.whatsAppNumber} onChange={(e) => setV({ ...v, whatsAppNumber: e.target.value })} /></Field>
        <Field label={t('مزود واتساب', 'WhatsApp provider')}><select style={inp} value={v.whatsAppProvider} onChange={(e) => setV({ ...v, whatsAppProvider: e.target.value })}><option value="none">{t('بدون', 'None')}</option><option value="twilio">Twilio</option><option value="dev">Dev</option></select></Field>
        <Field label={t('مزود SMS', 'SMS provider')}><select style={inp} value={v.smsProvider} onChange={(e) => setV({ ...v, smsProvider: e.target.value })}><option value="none">{t('بدون', 'None')}</option><option value="twilio">Twilio</option><option value="dev">Dev</option></select></Field>
        <Field label={t('Google Client ID', 'Google Client ID')}><input dir="ltr" style={inp} value={v.googleClientId} onChange={(e) => setV({ ...v, googleClientId: e.target.value })} /></Field>
      </div></>}
    <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 8, paddingTop: 12 }}>
      <b style={{ fontSize: 15 }}>{t('مفاتيح المزودين (مشفّرة)', 'Provider keys (encrypted)')}</b>
      <Hint>{t('المفاتيح بتتخزن مشفّرة ومش بتظهر تاني بعد الحفظ. لو حبيتى تمسحى مفتاح، احفظيه فاضي.', 'Keys are stored encrypted and never shown again. To clear one, save it empty.')}</Hint>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>{sec.map((s) => <span key={s.name} style={{ background: s.isSet ? '#DCFCE7' : '#F4F6F9', color: s.isSet ? '#166534' : MUTED, borderRadius: 99, padding: '4px 12px', fontSize: 12.5, fontWeight: 700 }}>{LAB[s.name] ?? s.name} · {s.isSet ? t('محفوظ', 'set') : t('فاضي', 'empty')}</span>)}</div>
      <div style={{ ...row, alignItems: 'end' }}>
        <Field label={t('المفتاح', 'Key')} w={240}><select style={inp} value={keyName} onChange={(e) => setKeyName(e.target.value)}><option value="">{t('اختارى', 'Choose')}</option>{sec.map((s) => <option key={s.name} value={s.name}>{LAB[s.name] ?? s.name}</option>)}</select></Field>
        <Field label={t('القيمة', 'Value')}><input dir="ltr" type="password" autoComplete="off" style={inp} value={keyVal} onChange={(e) => setKeyVal(e.target.value)} /></Field>
        <button style={{ ...btn(NAVY), height: 38 }} disabled={!keyName} onClick={putKey}>{t('حفظ المفتاح', 'Save key')}</button>
      </div></div>
  </Card>;
}

export { PaymentMethodsAdmin as AppPaymentsAdmin } from './PaymentsAdmin';

/* ============================ texts, features, maintenance ============================ */
interface General { apkUrl?: string; maintenance: boolean; minVersion: string; features: Record<string, boolean>; texts: Record<string, string> }
const TEXT_KEYS: [string, string, string][] = [['appName', 'اسم التطبيق', 'App name'], ['tagline', 'الجملة التعريفية', 'Tagline'], ['supportPhone', 'رقم الدعم', 'Support phone'], ['supportWhatsApp', 'واتساب الدعم', 'Support WhatsApp'], ['emptyCart', 'رسالة السلة الفاضية', 'Empty cart message'], ['orderThanks', 'رسالة بعد الطلب', 'After-order thanks']];
const FEATURE_KEYS: [string, string, string][] = [['rfq', 'طلبات عروض الأسعار', 'RFQs'], ['imageSearch', 'البحث بالصورة', 'Image search'], ['reviews', 'التقييمات', 'Reviews']];
export function AppTextsAdmin({ t }: { t: T; en: boolean }) {
  const [v, setV] = useState<General | null>(null); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { api<General>('/appadmin/settings/general').then((r) => setV({ ...r, features: r.features ?? {}, texts: r.texts ?? {} })).catch((e) => setErr(errText(e))); }, []);
  const save = () => { if (!v) return; setOk(''); setErr(''); if (v.apkUrl && !/^https:\/\//.test(v.apkUrl.trim())) { setErr(t('رابط التحميل لازم يبدأ بـ https://', 'The download link must start with https://')); return; } api('/appadmin/settings/general', { method: 'PUT', body: v }).then(() => setOk(t('تم الحفظ.', 'Saved.'))).catch((e) => setErr(errText(e))); };
  const setText = (k: string, s: string) => setV(v ? { ...v, texts: { ...v.texts, [k]: s } } : v);
  const setFeat = (k: string, b: boolean) => setV(v ? { ...v, features: { ...v.features, [k]: b } } : v);
  return <Card>
    <Head t={t} ar="نصوص التطبيق والإعدادات العامة" en="App texts and general settings" note="" right={<button style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>} />
    <Hint>{t('النصوص هنا بتظهر جوه التطبيق زي ما تكتبيها بالظبط.', 'The texts here appear in the app exactly as you type them.')}</Hint>
    <Msg ok={ok} err={err} />
    {v && <>
      <div style={row}><Field label={t('رابط تحميل التطبيق (زر التحميل في الموقع)', 'App download link (site download button)')}><input data-testid="apk-url" dir="ltr" placeholder="https://github.com/.../releases/tag/v1.1.5" style={inp} value={v.apkUrl ?? ''} onChange={(e) => setV({ ...v, apkUrl: e.target.value.trim() })} /></Field></div>
      <div style={row}>
        <Field label={t('أقل إصدار مسموح', 'Minimum allowed version')} w={220}><input dir="ltr" style={inp} value={v.minVersion} onChange={(e) => setV({ ...v, minVersion: e.target.value })} /></Field>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, border: `1px solid ${v.maintenance ? '#E5392B' : LINE}`, background: v.maintenance ? '#FEF2F2' : '#fff', borderRadius: 10, padding: '8px 14px', alignSelf: 'end' }}><input type="checkbox" checked={v.maintenance} onChange={(e) => setV({ ...v, maintenance: e.target.checked })} />{t('وضع الصيانة (يقفل التطبيق)', 'Maintenance mode (closes the app)')}</label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12, marginBottom: 12 }}>
        {TEXT_KEYS.map(([k, ar, e]) => <Field key={k} label={t(ar, e)}><input style={inp} value={v.texts[k] ?? ''} onChange={(ev) => setText(k, ev.target.value)} /></Field>)}
      </div>
      <b style={{ fontSize: 15 }}>{t('خصائص مفعّلة في التطبيق', 'Features switched on in the app')}</b>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 8 }}>{FEATURE_KEYS.map(([k, ar, e]) => <label key={k} style={{ display: 'flex', gap: 7, alignItems: 'center', fontWeight: 700 }}><input type="checkbox" checked={v.features[k] !== false} onChange={(ev) => setFeat(k, ev.target.checked)} />{t(ar, e)}</label>)}</div>
    </>}
  </Card>;
}

/* ============================ app staff and permissions ============================ */
interface AStaff { id: number; fullName: string; email: string; title: string; perms: string[]; readOnly: boolean; suspended: boolean; createdAt: string }
export const APP_AREA_LABEL: Record<string, [string, string]> = { appusers: ['مستخدمو التطبيق', 'App users'], appstaff: ['فريق التطبيق', 'App team'], apptheme: ['ألوان التطبيق', 'App colours'], appbanners: ['بانرات التطبيق', 'App banners'], appticker: ['الشريط المتحرك', 'App ticker'], apptexts: ['نصوص التطبيق', 'App texts'], appsignin: ['طرق الدخول', 'Sign-in methods'], apppayments: ['طرق الدفع', 'Payment methods'], appnotifications: ['إشعارات التطبيق', 'App notifications'], appsettings: ['إعدادات التطبيق', 'App settings'], applogs: ['سجل التطبيق', 'App log'], apphome: ['أقسام الرئيسية', 'Home sections'] };
export function AppStaffAdmin({ t, en }: { t: T; en: boolean }) {
  const [areas, setAreas] = useState<string[]>([]); const [sens, setSens] = useState<string[]>([]); const [list, setList] = useState<AStaff[]>([]);
  const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [open, setOpen] = useState(0);
  const [nu, setNu] = useState<{ fullName: string; email: string; password: string; title: string; perms: string[]; readOnly: boolean } | null>(null);
  const [pw, setPw] = useState<Record<number, string>>({});
  const load = () => api<{ areas: string[]; sensitive: string[]; staff: AStaff[] }>('/appadmin/staff').then((r) => { setAreas(r.areas); setSens(r.sensitive); setList(r.staff); }).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const lab = (a: string) => (en ? APP_AREA_LABEL[a]?.[1] : APP_AREA_LABEL[a]?.[0]) ?? a;
  const upd = (i: number, p: Partial<AStaff>) => setList((v) => v.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const ACTS: [string, string, string][] = [['', 'عرض', 'View'], ['add', 'إضافة', 'Add'], ['edit', 'تعديل', 'Edit'], ['delete', 'حذف', 'Delete']];
  const key = (a: string, x: string) => (x ? `${a}:${x}` : a);
  const actsFor = (a: string) => (sens.includes(a) ? ACTS : ACTS.slice(0, 1));
  const flip = (v: string[], a: string, x: string): string[] => {
    const k = key(a, x), has = v.includes(k);
    if (has) return x === '' ? v.filter((q) => q.split(':')[0] !== a) : v.filter((q) => q !== k);
    const n = [...v, k]; return x === '' || n.includes(a) ? n : [...n, a];
  };
  const allPerms = areas.flatMap((a) => actsFor(a).map(([x]) => key(a, x)));
  const Perms = ({ v, set, ro, onRo }: { v: string[]; set: (p: string[]) => void; ro: boolean; onRo: (b: boolean) => void }) => <div style={{ overflowX: 'auto' }}>
    <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 360, fontSize: 13.5 }}>
      <thead><tr style={{ background: '#F6F8FB' }}><th style={{ textAlign: 'start', padding: '7px 10px' }}>{t('القسم', 'Section')}</th><th style={{ padding: '7px 6px', width: 60 }}>{t('عرض', 'View')}</th><th style={{ padding: '7px 6px', width: 60 }}>{t('تعديل', 'Edit')}</th></tr></thead>
      <tbody>{areas.map((a) => <tr key={a} style={{ borderTop: `1px solid ${LINE}`, background: v.includes(a) ? '#FDF8EA' : '#fff' }}>
        <td style={{ padding: '6px 10px', fontWeight: 600 }}>{lab(a)}</td>
        <td style={{ textAlign: 'center' }}><input type="checkbox" aria-label={`${a} view`} checked={v.includes(a)} onChange={() => set(flip(v, a, ''))} style={{ width: 17, height: 17 }} /></td>
        <td style={{ textAlign: 'center' }}>{sens.includes(a) ? <input type="checkbox" aria-label={`${a} edit`} checked={v.includes(key(a, 'edit'))} onChange={() => set(flip(v, a, 'edit'))} style={{ width: 17, height: 17 }} /> : <input type="checkbox" aria-label={`${a} edit`} checked={v.includes(a)} onChange={() => set(flip(v, a, ''))} style={{ width: 17, height: 17 }} />}</td>
      </tr>)}</tbody></table>
    <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontWeight: 700 }}><input type="checkbox" checked={ro} onChange={(e) => onRo(e.target.checked)} />{t('قراءة فقط', 'Read only')}</label></div>;
  const create = () => { if (!nu) return; setOk(''); setErr(''); api('/appadmin/staff', { method: 'POST', body: nu }).then(() => { setNu(null); setOk(t('تم إنشاء حساب التطبيق.', 'App account created.')); load(); }).catch((e) => setErr(errText(e))); };
  const save = (s: AStaff) => { setOk(''); setErr(''); api(`/appadmin/staff/${s.id}`, { method: 'PUT', body: { fullName: s.fullName, title: s.title, perms: s.perms, readOnly: s.readOnly, suspended: s.suspended, password: pw[s.id] || undefined } }).then(() => { setOk(t('تم الحفظ.', 'Saved.')); setPw((p) => ({ ...p, [s.id]: '' })); load(); }).catch((e) => setErr(errText(e))); };
  const del = (s: AStaff) => { if (window.confirm(t(`حذف ${s.fullName}؟`, `Delete ${s.fullName}?`))) api(`/appadmin/staff/${s.id}`, { method: 'DELETE' }).then(load).catch((e) => setErr(errText(e))); };
  return <Card>
    <Head t={t} ar="فريق التطبيق وصلاحياته" en="App team and permissions" note="" right={<button style={btn(NAVY)} onClick={() => setNu({ fullName: '', email: '', password: '', title: '', perms: [], readOnly: false })}>+ {t('حساب جديد', 'New account')}</button>} />
    <Hint>{t('كل حساب بيشوف أقسام التطبيق اللي تحدديها بس. الصلاحية بتتحدد لكل قسم على حدة، مش بنوع الحساب.', 'Each account sees only the app sections you tick. Access is decided per section, not by account type.')}</Hint>
    <Msg ok={ok} err={err} />
    {nu && <div style={{ border: `2px solid ${ORANGE}`, borderRadius: 12, padding: 12, marginBottom: 12 }}>
      <div style={{ ...row, marginTop: 4 }}><Field label={t('الاسم', 'Name')}><input style={inp} value={nu.fullName} onChange={(e) => setNu({ ...nu, fullName: e.target.value })} /></Field><Field label={t('الوظيفة', 'Title')}><input style={inp} value={nu.title} onChange={(e) => setNu({ ...nu, title: e.target.value })} /></Field><Field label={t('البريد', 'Email')}><input dir="ltr" style={inp} value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} /></Field><Field label={t('كلمة المرور (8+)', 'Password (8+)')}><input dir="ltr" type="password" autoComplete="new-password" style={inp} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} /></Field></div>
      <Perms v={nu.perms} set={(p) => setNu({ ...nu, perms: p })} ro={nu.readOnly} onRo={(b) => setNu({ ...nu, readOnly: b })} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button style={btn(ORANGE)} onClick={create}>{t('إنشاء', 'Create')}</button><button style={btn('#fff', NAVY)} onClick={() => setNu(null)}>{t('إلغاء', 'Cancel')}</button></div></div>}
    <div style={{ display: 'grid', gap: 10 }}>{list.map((s, i) => <div key={s.id} style={{ border: `1px solid ${open === s.id ? ORANGE : LINE}`, borderRadius: 12 }}>
      <button onClick={() => setOpen(open === s.id ? 0 : s.id)} style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '11px 14px', cursor: 'pointer', width: '100%' }}>
        <b style={{ fontSize: 15.5 }}>{s.fullName}</b><span dir="ltr" style={{ color: MUTED, fontSize: 13 }}>{s.email}</span>
        <span style={{ marginInlineStart: 'auto', background: s.suspended ? '#FEE2E2' : '#DCFCE7', color: s.suspended ? '#991B1B' : '#166534', borderRadius: 99, padding: '2px 12px', fontSize: 12.5, fontWeight: 800 }}>{s.suspended ? t('موقوف', 'Suspended') : t('شغّال', 'Active')}</span></button>
      {open === s.id && <div style={{ padding: 12, borderTop: `1px solid ${LINE}` }}>
        <div style={row}><Field label={t('الاسم', 'Name')}><input style={inp} value={s.fullName} onChange={(e) => upd(i, { fullName: e.target.value })} /></Field><Field label={t('الوظيفة', 'Title')}><input style={inp} value={s.title} onChange={(e) => upd(i, { title: e.target.value })} /></Field><Field label={t('كلمة مرور جديدة', 'New password')}><input dir="ltr" type="password" autoComplete="new-password" style={inp} value={pw[s.id] ?? ''} onChange={(e) => setPw({ ...pw, [s.id]: e.target.value })} /></Field></div>
        <Perms v={s.perms} set={(p) => upd(i, { perms: p })} ro={s.readOnly} onRo={(b) => upd(i, { readOnly: b })} />
        <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}><button style={btn(s.suspended ? '#16A34A' : '#D97706')} onClick={() => save({ ...s, suspended: !s.suspended })}>{s.suspended ? t('تفعيل', 'Activate') : t('إيقاف', 'Suspend')}</button><button style={btn(ORANGE)} onClick={() => save(s)}>{t('حفظ', 'Save')}</button><button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', marginInlineStart: 'auto' }} onClick={() => del(s)}>{t('حذف', 'Delete')}</button></div></div>}</div>)}
      {list.length === 0 && !nu && <div style={{ color: MUTED, textAlign: 'center', padding: 16 }}>{t('لسه مفيش حسابات للتطبيق.', 'No app accounts yet.')}</div>}</div>
  </Card>;
}

/* ============================ notifications to app users ============================ */
interface ANotif { id: number; audience: string; userLabel: string; title: string; body: string; createdAt: string }
interface UserHit { id: number; fullName: string; email: string; role: string; suspended: boolean }
export function AppNotificationsAdmin({ t }: { t: T; en: boolean }) {
  const [list, setList] = useState<ANotif[]>([]); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const [aud, setAud] = useState('all'); const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [link, setLink] = useState('');
  const [q, setQ] = useState(''); const [hits, setHits] = useState<UserHit[]>([]); const [userId, setUserId] = useState(0); const [userLabel, setUserLabel] = useState('');
  const load = () => api<ANotif[]>('/appadmin/notifications').then(setList).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (aud !== 'user') return; api<{ items: UserHit[] }>(`/appadmin/users?q=${encodeURIComponent(q)}`).then((r) => setHits(r.items)).catch(() => undefined); }, [aud, q]);
  const send = () => { setOk(''); setErr(''); if (aud === 'user' && !userId) { setErr(t('اختارى المستخدم.', 'Pick the user.')); return; } api('/appadmin/notifications', { method: 'POST', body: { audience: aud, userId, title, body, link } }).then(() => { setOk(t('تم إرسال الإشعار، هيظهر في جرس المستخدم وفي التطبيق.', 'Notification sent; it shows in the user bell and in the app.')); setTitle(''); setBody(''); setLink(''); setUserId(0); setUserLabel(''); load(); }).catch((e) => setErr(errText(e))); };
  const del = (id: number) => api(`/appadmin/notifications/${id}`, { method: 'DELETE' }).then(load).catch((e) => setErr(errText(e)));
  return <Card>
    <Head t={t} ar="إشعارات التطبيق" en="App notifications" note="" />
    <Hint>{t('الإشعار بيوصل لجرس المستخدم جوه الموقع وفي التطبيق. اختارى الجميع أو فئة أو مستخدم واحد.', 'The notice lands in the user bell on the site and in the app. Send to everyone, a group, or one user.')}</Hint>
    <Msg ok={ok} err={err} />
    <div style={row}>
      <Field label={t('المستلمون', 'Audience')} w={200}><select style={inp} value={aud} onChange={(e) => setAud(e.target.value)}><option value="all">{t('الجميع', 'Everyone')}</option><option value="buyers">{t('كل المشترين', 'All buyers')}</option><option value="suppliers">{t('كل الموردين', 'All suppliers')}</option><option value="user">{t('مستخدم واحد', 'One user')}</option></select></Field>
      {aud === 'user' && <><Field label={t('دورى على المستخدم', 'Search user')}><input style={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('اسم أو بريد', 'Name or email')} /></Field>
        <Field label={t('المستخدم', 'User')} w={260}><select style={inp} value={userId} onChange={(e) => { const id = Number(e.target.value); setUserId(id); const h = hits.find((x) => x.id === id); setUserLabel(h ? `${h.fullName} (${h.email})` : ''); }}><option value={0}>{t('اختارى', 'Choose')}</option>{hits.map((h) => <option key={h.id} value={h.id}>{h.fullName} - {h.email}</option>)}</select></Field></>}
    </div>
    <div style={row}><Field label={t('العنوان', 'Title')}><input style={inp} value={title} onChange={(e) => setTitle(e.target.value)} /></Field><Field label={t('الرابط (اختياري)', 'Link (optional)')}><input dir="ltr" style={inp} placeholder="/ar/orders-details" value={link} onChange={(e) => setLink(e.target.value)} /></Field></div>
    <Field label={t('النص', 'Body')}><textarea style={{ ...inp, minHeight: 80 }} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button style={btn(ORANGE)} onClick={send}>{t('إرسال', 'Send')}</button>{aud === 'user' && userLabel && <span style={{ color: MUTED, fontSize: 13, alignSelf: 'center' }}>{userLabel}</span>}</div>
    <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 14, paddingTop: 10 }}>
      <b style={{ fontSize: 15 }}>{t('آخر الإشعارات', 'Recent notifications')}</b>
      <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>{list.map((n) => <div key={n.id} style={{ display: 'flex', gap: 10, alignItems: 'center', border: `1px solid ${LINE}`, borderRadius: 10, padding: '8px 12px', flexWrap: 'wrap' }}>
        <b style={{ fontSize: 14 }}>{n.title}</b><span style={{ color: MUTED, fontSize: 12.5 }}>{n.userLabel || n.audience}</span>
        <span style={{ color: MUTED, fontSize: 12, marginInlineStart: 'auto' }}>{String(n.createdAt).slice(0, 16).replace('T', ' ')}</span>
        <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C', padding: '4px 10px' }} onClick={() => del(n.id)}>{t('حذف', 'Delete')}</button></div>)}
        {list.length === 0 && <div style={{ color: MUTED, padding: 8 }}>{t('مفيش إشعارات لسه.', 'No notifications yet.')}</div>}</div></div>
  </Card>;
}

/* ============================ app users ============================ */
export function AppUsersAdmin({ t }: { t: T; en: boolean }) {
  const [items, setItems] = useState<UserHit[]>([]); const [total, setTotal] = useState(0); const [page, setPage] = useState(1); const [q, setQ] = useState('');
  const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const load = () => api<{ total: number; items: UserHit[] }>(`/appadmin/users?q=${encodeURIComponent(q)}&page=${page}`).then((r) => { setTotal(r.total); setItems(r.items); }).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (u: UserHit) => { setOk(''); setErr(''); api(`/appadmin/users/${u.id}/suspend`, { method: 'PUT', body: { suspended: !u.suspended } }).then(() => { setOk(u.suspended ? t('تم تفعيل الحساب.', 'Account activated.') : t('تم إيقاف الحساب.', 'Account suspended.')); load(); }).catch((e) => setErr(errText(e))); };
  return <Card>
    <Head t={t} ar="مستخدمو التطبيق" en="App users" note="" />
    <Hint>{t('نفس حسابات الموقع بالظبط - المستخدم اللي بيدخل من التطبيق هو نفسه اللي بيدخل من الموقع.', 'The very same accounts as the site: a user who signs in from the app is the same person on the site.')}</Hint>
    <Msg ok={ok} err={err} />
    <div style={{ ...row, alignItems: 'end' }}><Field label={t('بحث', 'Search')}><input style={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('اسم أو بريد', 'Name or email')} /></Field><button style={{ ...btn(NAVY), height: 38 }} onClick={() => { setPage(1); load(); }}>{t('بحث', 'Search')}</button></div>
    <div style={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 520, fontSize: 13.5 }}>
      <thead><tr style={{ background: '#F6F8FB' }}><th style={{ textAlign: 'start', padding: '8px 10px' }}>{t('الاسم', 'Name')}</th><th style={{ textAlign: 'start', padding: '8px 10px' }}>{t('البريد', 'Email')}</th><th style={{ padding: '8px 10px' }}>{t('النوع', 'Type')}</th><th style={{ padding: '8px 10px' }}>{t('الحالة', 'Status')}</th><th /></tr></thead>
      <tbody>{items.map((u) => <tr key={u.id} style={{ borderTop: `1px solid ${LINE}` }}>
        <td style={{ padding: '8px 10px', fontWeight: 700 }}>{u.fullName}</td><td dir="ltr" style={{ padding: '8px 10px', color: MUTED }}>{u.email}</td>
        <td style={{ padding: '8px 10px', textAlign: 'center' }}>{u.role}</td>
        <td style={{ padding: '8px 10px', textAlign: 'center' }}><span style={{ background: u.suspended ? '#FEE2E2' : '#DCFCE7', color: u.suspended ? '#991B1B' : '#166534', borderRadius: 99, padding: '2px 10px', fontSize: 12, fontWeight: 800 }}>{u.suspended ? t('موقوف', 'Suspended') : t('شغّال', 'Active')}</span></td>
        <td style={{ padding: '8px 10px' }}><button style={{ ...btn(u.suspended ? '#16A34A' : '#D97706'), padding: '4px 10px' }} onClick={() => toggle(u)}>{u.suspended ? t('تفعيل', 'Activate') : t('إيقاف', 'Suspend')}</button></td></tr>)}</tbody></table></div>
    {items.length === 0 && <div style={{ color: MUTED, textAlign: 'center', padding: 16 }}>{t('مفيش نتائج.', 'No results.')}</div>}
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10, color: MUTED, fontSize: 13 }}><span>{t('إجمالي', 'Total')}: {total}</span>
      <button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}` }} disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>←</button>
      <span>{page}</span><button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}` }} disabled={page * 30 >= total} onClick={() => setPage((p) => p + 1)}>→</button></div>
  </Card>;
}

/* ============================ app log ============================ */
interface LogRow { at: string; who: string; action: string; detail: string }
export function AppLogsAdmin({ t }: { t: T; en: boolean }) {
  const [list, setList] = useState<LogRow[]>([]); const [err, setErr] = useState('');
  useEffect(() => { api<LogRow[]>('/appadmin/logs').then(setList).catch((e) => setErr(errText(e))); }, []);
  return <Card>
    <Head t={t} ar="سجل التطبيق" en="App log" note="" />
    <Hint>{t('كل تعديل اتعمل على إعدادات التطبيق ومين اللي عمله.', 'Every change made to the app settings, and who made it.')}</Hint>
    <Msg ok="" err={err} />
    <div style={{ overflowX: 'auto' }}><table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 480, fontSize: 13.5 }}>
      <thead><tr style={{ background: '#F6F8FB' }}><th style={{ textAlign: 'start', padding: '8px 10px' }}>{t('الوقت', 'When')}</th><th style={{ textAlign: 'start', padding: '8px 10px' }}>{t('مين', 'Who')}</th><th style={{ textAlign: 'start', padding: '8px 10px' }}>{t('إيه', 'What')}</th><th style={{ textAlign: 'start', padding: '8px 10px' }}>{t('تفاصيل', 'Details')}</th></tr></thead>
      <tbody>{list.map((r, i) => <tr key={i} style={{ borderTop: `1px solid ${LINE}` }}><td style={{ padding: '7px 10px', color: MUTED, whiteSpace: 'nowrap' }}>{String(r.at).slice(0, 16).replace('T', ' ')}</td><td style={{ padding: '7px 10px', fontWeight: 700 }}>{r.who}</td><td style={{ padding: '7px 10px' }}>{r.action}</td><td style={{ padding: '7px 10px', color: MUTED }}>{r.detail}</td></tr>)}</tbody></table></div>
    {list.length === 0 && <div style={{ color: MUTED, textAlign: 'center', padding: 16 }}>{t('السجل فاضي.', 'The log is empty.')}</div>}
  </Card>;
}

/* ============================ home sections (website home + app home) ============================ */
interface HomeSec { id: string; ar: string; en: string; visible: boolean; count: number; titleAr?: string; titleEn?: string; accent?: string; bgColor?: string }
export function AppHomeSectionsAdmin({ t, en }: { t: T; en: boolean }) {
  const [list, setList] = useState<HomeSec[]>([]); const [ok, setOk] = useState(''); const [err, setErr] = useState('');
  const load = () => api<HomeSec[]>('/appadmin/settings/homesections').then(setList).catch((e) => setErr(errText(e)));
  useEffect(() => { load(); }, []);
  const upd = (i: number, p: Partial<HomeSec>) => setList((v) => v.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const move = (i: number, d: number) => setList((v) => { const a = [...v]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const save = () => { setOk(''); setErr(''); api('/appadmin/settings/homesections', { method: 'PUT', body: list }).then(() => setOk(t('تم الحفظ. الصفحة الرئيسية في الموقع والتطبيق اتغيرت.', 'Saved. The home page on the site and in the app both changed.'))).catch((e) => setErr(errText(e))); };
  return <Card>
    <Head t={t} ar="أقسام الصفحة الرئيسية" en="Home sections" note="" right={<button data-testid="home-sections-save" style={btn(ORANGE)} onClick={save}>{t('حفظ', 'Save')}</button>} />
    <Hint>{t('كل قسم هنا بيتحكم فيه سطر: شغّليه أو خفيه، وحددى عدد المنتجات اللي تظهر فيه. نفس الحفظ بيغيّر الرئيسية في الموقع وفي التطبيق مع بعض.', 'One row per block: switch it on or off and set how many products it shows. One save changes the home page on the site and in the app together.')}</Hint>
    <Msg ok={ok} err={err} />
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 96px 120px', gap: 8, fontSize: 12.5, color: MUTED, padding: '0 4px' }}>
        <span>{t('القسم', 'Section')}</span><span style={{ textAlign: 'center' }}>{t('ظاهر', 'Visible')}</span><span style={{ textAlign: 'center' }}>{t('عدد المنتجات', 'Products')}</span>
      </div>
      {list.map((s, i) => <div key={s.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 96px 120px', gap: 8, alignItems: 'center', border: `1px solid ${s.visible ? LINE : '#F3D6D6'}`, background: s.visible ? '#fff' : '#FDF6F6', borderRadius: 12, padding: '8px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
            <button aria-label="up" disabled={i === 0} onClick={() => move(i, -1)} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '1px 7px', fontSize: 11, opacity: i === 0 ? 0.35 : 1 }}>↑</button>
            <button aria-label="down" disabled={i === list.length - 1} onClick={() => move(i, 1)} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '1px 7px', fontSize: 11, opacity: i === list.length - 1 ? 0.35 : 1 }}>↓</button>
          </span>
          <div style={{ minWidth: 0 }}>
            <b style={{ fontSize: 14.5, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{en ? s.en : s.ar}</b>
            <span dir="ltr" style={{ color: MUTED, fontSize: 11.5 }}>{s.id}</span>
          </div>
        </div>
        <label style={{ display: 'flex', justifyContent: 'center', cursor: 'pointer' }}>
          <input data-testid={`sec-visible-${s.id}`} type="checkbox" checked={s.visible} onChange={(e) => upd(i, { visible: e.target.checked })} style={{ width: 20, height: 20 }} />
        </label>
        <input data-testid={`sec-count-${s.id}`} type="number" min={0} max={100} disabled={!s.visible} style={{ ...inp, textAlign: 'center', background: s.visible ? '#fff' : '#F4F6F9' }} value={s.count} onChange={(e) => upd(i, { count: Number(e.target.value) })} />
        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
          <label style={{ flex: '1 1 160px', fontSize: 12, color: MUTED }}>{t('العنوان (عربي)', 'Title (AR)')}<input data-testid={`sec-tar-${s.id}`} maxLength={80} placeholder={s.ar} style={inp} value={s.titleAr ?? ''} onChange={(e) => upd(i, { titleAr: e.target.value })} /></label>
          <label style={{ flex: '1 1 160px', fontSize: 12, color: MUTED }}>{t('العنوان (إنجليزي)', 'Title (EN)')}<input maxLength={80} placeholder={s.en} dir="ltr" style={inp} value={s.titleEn ?? ''} onChange={(e) => upd(i, { titleEn: e.target.value })} /></label>
          <label style={{ fontSize: 12, color: MUTED }}>{t('لون التمييز', 'Accent')}<input type="color" style={{ ...inp, padding: 2, height: 38, width: 56 }} value={s.accent || '#C0922B'} onChange={(e) => upd(i, { accent: e.target.value })} /></label>
          <label style={{ fontSize: 12, color: MUTED }}>{t('لون الخلفية', 'Background')}<input type="color" style={{ ...inp, padding: 2, height: 38, width: 56 }} value={s.bgColor || '#ffffff'} onChange={(e) => upd(i, { bgColor: e.target.value })} /></label>
          <button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}` }} onClick={() => upd(i, { titleAr: '', titleEn: '', accent: '', bgColor: '' })}>{t('الافتراضي', 'Reset')}</button>
        </div>
      </div>)}
    </div>
    <Hint>{t('عدد المنتجات من 0 لـ 40. الأقسام اللي مش فيها منتجات (زي الشريط والضمان) عددها صفر ومالوش تأثير.', 'The product count runs 0 to 40. Blocks that carry no products (the quote strip, the assurance block) sit at zero and the number has no effect.')}</Hint>
  </Card>;
}
