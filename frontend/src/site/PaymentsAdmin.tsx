import { useEffect, useState, type CSSProperties } from 'react';
import { api } from '../lib/api';
import { DEFAULT_METHODS, ICONS, PayIcon, feeText, kindLabel, type PayM } from './payMethods';

const NAVY = '#0B2F62', ORANGE = '#C0922B', MUTED = '#6B7A90', LINE = '#E6EAF0';
type T = (a: string, e: string) => string;
const btn = (bg: string, fg = '#fff'): CSSProperties => ({ background: bg, color: fg, border: 0, borderRadius: 8, padding: '8px 14px', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' });
const inp: CSSProperties = { border: `1px solid ${LINE}`, borderRadius: 8, padding: '9px 10px', fontFamily: 'inherit', fontSize: 14, width: '100%', boxSizing: 'border-box', background: '#fff' };
const Field = ({ label, children, w }: { label: string; children: React.ReactNode; w?: number }) => <label style={{ display: 'block', flex: w ? `0 0 ${w}px` : 1, minWidth: 130 }}><div style={{ fontSize: 12.5, color: MUTED, marginBottom: 3 }}>{label}</div>{children}</label>;
const row: CSSProperties = { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 };
const norm = (p: Partial<PayM>, i: number): PayM => ({ code: '', nameAr: '', nameEn: '', enabled: false, order: i + 1, kind: 'manual', icon: 'other', feeType: 'none', feeValue: 0, minAmount: null, maxAmount: null, ...p, instructionsAr: p.instructionsAr ?? p.instructions ?? '', instructionsEn: p.instructionsEn ?? '' } as PayM);
const KIND_COLOR: Record<string, [string, string]> = { cod: ['#E4EEF8', '#1D4E89'], manual: ['#FEF3C7', '#92400E'], gateway: ['#F3E8FF', '#6B21A8'] };

export function PaymentMethodsAdmin({ t, en }: { t: T; en: boolean }) {
  const [list, setList] = useState<PayM[]>([]); const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState<number | null>(null); const [ok, setOk] = useState(''); const [err, setErr] = useState(''); const [dirty, setDirty] = useState(false);
  useEffect(() => { api<PayM[] | { items: PayM[] }>('/appadmin/settings/payments').then((r) => { const a = Array.isArray(r) ? r : r.items ?? []; setList(a.map(norm).sort((x, y) => x.order - y.order)); setLoaded(true); }).catch((e) => { setErr(String((e as Error).message || '')); setLoaded(true); }); }, []);
  const mut = (f: (v: PayM[]) => PayM[]) => { setList((v) => f(v).map((x, i) => ({ ...x, order: i + 1 }))); setDirty(true); setOk(''); };
  const upd = (i: number, p: Partial<PayM>) => { setList((v) => v.map((x, j) => (j === i ? { ...x, ...p } : x))); setDirty(true); setOk(''); };
  const move = (i: number, d: number) => mut((v) => { const a = [...v]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const missing = DEFAULT_METHODS.filter((d) => !list.some((x) => x.code === d.code));
  const save = () => {
    setErr(''); setOk('');
    const codes = list.map((x) => x.code.trim()); const bad = list.findIndex((x, i) => !/^[a-z0-9_]{2,30}$/.test(x.code.trim()) || codes.indexOf(x.code.trim()) !== i || !x.nameAr.trim() || !x.nameEn.trim());
    if (bad >= 0) { setOpen(bad); setErr(t('كل طريقة تحتاج كودًا فريدًا بحروف إنجليزية صغيرة وأرقام و_ (مثل my_wallet)، واسمًا بالعربي والإنجليزي.', 'Every method needs a unique code (lowercase letters, digits, _) and an Arabic and English name.')); return; }
    const body = list.map((x) => ({ ...x, code: x.code.trim(), instructions: x.instructionsAr ?? '', feeValue: Number(x.feeValue) || 0 }));
    api('/appadmin/settings/payments', { method: 'PUT', body }).then(() => { setOk(t('تم الحفظ. الموقع والتطبيق هيعرضوا الطرق المفعّلة فقط.', 'Saved. The site and the app now show the enabled methods only.')); setDirty(false); }).catch((e) => setErr(String((e as Error).message || '')));
  };
  return <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, minWidth: 0, boxSizing: 'border-box', maxWidth: '100%' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
      <b style={{ fontSize: 18, color: NAVY }}>{t('طرق الدفع', 'Payment methods')}</b>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button style={btn(NAVY)} onClick={() => { mut((v) => [...v, norm({ kind: 'manual', enabled: false }, v.length)]); setOpen(list.length); }}>+ {t('إضافة طريقة', 'Add method')}</button>
        {missing.length > 0 && <button style={btn('#fff', NAVY) as CSSProperties} onClick={() => { mut((v) => [...v, ...missing.map((m, i) => ({ ...m, order: v.length + i + 1 }))]); }}><span style={{ border: `1px solid ${NAVY}`, borderRadius: 8, padding: '7px 13px', display: 'inline-block', margin: '-8px -14px' }}>{t(`إضافة الطرق الجاهزة (${missing.length})`, `Add standard methods (${missing.length})`)}</span></button>}
        <button style={{ ...btn(ORANGE), opacity: dirty ? 1 : .55 }} onClick={save}>{t('حفظ', 'Save')}</button>
      </div>
    </div>
    <p style={{ color: MUTED, fontSize: 13.5, lineHeight: 1.85, margin: '4px 0 10px' }}>{t('الطرق المفعّلة بس هي اللي تظهر للمشترى في الموقع والتطبيق. ممكن تضيفى أى طريقة تانية بنفسك.', 'Only enabled methods appear to buyers on the site and in the app. You can add any other method yourself.')}</p>
    <div style={{ background: '#FFF8E6', border: '1px solid #F3D68A', color: '#7A5200', borderRadius: 10, padding: '9px 12px', fontSize: 13.5, lineHeight: 1.8, marginBottom: 12 }}>
      <b>{t('مهم:', 'Important:')}</b> {t('مفيش بوابة دفع حقيقية متصلة. «عند الاستلام» و«تأكيد يدوي» بيعرضوا التعليمات للمشترى والدفع بيتأكد يدويًا. طرق «يحتاج بوابة دفع» (البطاقة، ميزة، فوري، Apple Pay، Google Pay، PayPal) معروضة بس ومقفولة لحد ما حساب التاجر ومفاتيح البوابة يتسجلوا.', 'No real payment gateway is connected. "Pay on delivery" and "Manual confirm" methods only show instructions and payments are confirmed by hand. "Needs gateway keys" methods (card, Meeza, Fawry, Apple Pay, Google Pay, PayPal) are display only and stay off until a merchant account and keys are set up.')}
    </div>
    {ok && <div role="status" style={{ background: '#DCFCE7', color: '#166534', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{ok}</div>}
    {err && <div role="alert" style={{ background: '#FEE2E2', color: '#991B1B', padding: '8px 12px', borderRadius: 8, margin: '8px 0' }}>{err}</div>}
    {loaded && list.length === 0 && <div style={{ color: MUTED, padding: 18, textAlign: 'center' }}>{t('لا توجد طرق دفع بعد. اضغطى «إضافة الطرق الجاهزة».', 'No payment methods yet. Press "Add standard methods".')}</div>}
    <div style={{ display: 'grid', gap: 10 }}>{list.map((p, i) => { const kc = KIND_COLOR[p.kind] ?? KIND_COLOR.manual; return <div key={i} style={{ border: `1px solid ${open === i ? ORANGE : LINE}`, borderRadius: 12, padding: 12, opacity: p.enabled ? 1 : .86 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ width: 40, height: 40, borderRadius: 10, background: '#F4F6F9', display: 'grid', placeItems: 'center', flexShrink: 0 }}><PayIcon k={p.icon} size={24} /></span>
        <div style={{ flex: 1, minWidth: 150 }}><b>{en ? p.nameEn || p.nameAr : p.nameAr || p.nameEn || t('طريقة جديدة', 'New method')}</b><div style={{ fontSize: 12.5, color: MUTED }} dir="ltr">{p.code || '—'}{feeText(p, en) ? ` · ${feeText(p, en)}` : ''}</div></div>
        <span style={{ background: kc[0], color: kc[1], borderRadius: 99, padding: '3px 11px', fontSize: 12, fontWeight: 700 }}>{kindLabel(p.kind, en)}</span>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}><input type="checkbox" checked={p.enabled} onChange={(e) => upd(i, { enabled: e.target.checked })} />{p.enabled ? t('مفعّلة', 'On') : t('مقفولة', 'Off')}</label>
        <button aria-label={t('أعلى', 'Move up')} disabled={i === 0} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '6px 10px', opacity: i === 0 ? .4 : 1 }} onClick={() => move(i, -1)}>▲</button>
        <button aria-label={t('أسفل', 'Move down')} disabled={i === list.length - 1} style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}`, padding: '6px 10px', opacity: i === list.length - 1 ? .4 : 1 }} onClick={() => move(i, 1)}>▼</button>
        <button style={{ ...btn('#fff', NAVY), border: `1px solid ${LINE}` }} onClick={() => setOpen(open === i ? null : i)}>{open === i ? t('إغلاق', 'Close') : t('تعديل', 'Edit')}</button>
      </div>
      {open === i && <div style={{ marginTop: 12, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
        <div style={row}>
          <Field label={t('الكود (لا يتغير بعد الحفظ)', 'Code (do not change after saving)')} w={190}><input dir="ltr" style={inp} value={p.code} onChange={(e) => upd(i, { code: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })} /></Field>
          <Field label={t('الاسم بالعربي', 'Arabic name')}><input style={inp} value={p.nameAr} onChange={(e) => upd(i, { nameAr: e.target.value })} /></Field>
          <Field label={t('الاسم بالإنجليزي', 'English name')}><input dir="ltr" style={inp} value={p.nameEn} onChange={(e) => upd(i, { nameEn: e.target.value })} /></Field>
        </div>
        <div style={row}>
          <Field label={t('الأيقونة', 'Icon')} w={170}><select style={inp} value={p.icon ?? 'other'} onChange={(e) => upd(i, { icon: e.target.value })}>{ICONS.map(([k, a, e2]) => <option key={k} value={k}>{en ? e2 : a}</option>)}</select></Field>
          <Field label={t('النوع', 'Type')} w={200}><select style={inp} value={p.kind} onChange={(e) => upd(i, { kind: e.target.value })}><option value="cod">{t('عند الاستلام', 'Pay on delivery')}</option><option value="manual">{t('تأكيد يدوي', 'Manual confirm')}</option><option value="gateway">{t('يحتاج بوابة دفع', 'Needs gateway keys')}</option></select></Field>
          <Field label={t('الرسوم', 'Fee')} w={140}><select style={inp} value={p.feeType ?? 'none'} onChange={(e) => upd(i, { feeType: e.target.value })}><option value="none">{t('بدون', 'None')}</option><option value="percent">%</option><option value="fixed">{t('مبلغ ثابت', 'Fixed (EGP)')}</option></select></Field>
          {p.feeType && p.feeType !== 'none' && <Field label={t('قيمة الرسوم', 'Fee value')} w={120}><input type="number" min={0} style={inp} value={p.feeValue ?? 0} onChange={(e) => upd(i, { feeValue: Number(e.target.value) })} /></Field>}
        </div>
        <div style={row}>
          <Field label={t('أقل مبلغ للطلب (ج.م)', 'Min order (EGP)')} w={170}><input type="number" min={0} style={inp} value={p.minAmount ?? ''} onChange={(e) => upd(i, { minAmount: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
          <Field label={t('أكبر مبلغ للطلب (ج.م)', 'Max order (EGP)')} w={170}><input type="number" min={0} style={inp} value={p.maxAmount ?? ''} onChange={(e) => upd(i, { maxAmount: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
        </div>
        <div style={row}>
          <Field label={t('التعليمات للمشترى بالعربي', 'Buyer instructions (Arabic)')}><textarea style={{ ...inp, minHeight: 70 }} value={p.instructionsAr ?? ''} onChange={(e) => upd(i, { instructionsAr: e.target.value })} /></Field>
          <Field label={t('التعليمات للمشترى بالإنجليزي', 'Buyer instructions (English)')}><textarea dir="ltr" style={{ ...inp, minHeight: 70 }} value={p.instructionsEn ?? ''} onChange={(e) => upd(i, { instructionsEn: e.target.value })} /></Field>
        </div>
        <button style={{ ...btn('#fff', '#B91C1C'), border: '1px solid #B91C1C' }} onClick={() => { if (window.confirm(t('حذف طريقة الدفع دي؟', 'Delete this payment method?'))) { mut((v) => v.filter((_, j) => j !== i)); setOpen(null); } }}>{t('حذف', 'Delete')}</button>
      </div>}
    </div>; })}</div>
    {dirty && <div style={{ marginTop: 12, color: '#92400E', fontSize: 13.5 }}>{t('فيه تعديلات لسه ما اتحفظتش.', 'You have unsaved changes.')}</div>}
  </div>;
}
