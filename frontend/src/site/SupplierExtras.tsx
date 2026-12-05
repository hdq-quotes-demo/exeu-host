import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, getSession, setSession, dashboardSlug } from '../lib/api';
import { boundData } from '../design/bindings';
import { egp } from './money';

type Lang = 'ar' | 'en';
const NAVY = '#0F2A47', ORANGE = '#C0922B';
const CATS: [string, string, string][] = [['1', 'ملابس ومنسوجات', 'Apparel & textiles'], ['2', 'غذاء وزراعة', 'Food & agriculture'], ['3', 'أثاث وأخشاب', 'Furniture & wood'], ['4', 'سيراميك ورخام', 'Ceramics & marble'], ['5', 'جلود وحقائب', 'Leather & bags'], ['6', 'كيماويات وبلاستيك', 'Chemicals & plastics']];
const inp = (en: boolean) => ({ width: '100%', boxSizing: 'border-box' as const, padding: '11px 12px', margin: '5px 0', border: '1px solid #D5DCE6', borderRadius: 10, fontSize: 15, fontFamily: 'inherit', direction: (en ? 'ltr' : 'rtl') as 'ltr' | 'rtl' });

/** Add / edit product with a real image upload. kind = 'product' or 'product-edit:<id>'. */
export function ProductModal({ kind, lang, onClose, admin }: { kind: string; lang: Lang; onClose: () => void; admin?: { suppliers: { id: number; name: string }[]; reload: () => void } }) {
  const en = lang === 'en';
  const base = admin ? '/admin' : '/supplier';
  const [supId, setSupId] = useState(String(admin?.suppliers[0]?.id ?? '')); const [approved, setApproved] = useState(true);
  const editId = kind.startsWith('product-edit:') ? Number(kind.split(':')[1]) : 0;
  const [why, setWhy] = useState('');
  const [cats, setCats] = useState<[string, string, string][]>(CATS);
  useEffect(() => { api<{ id: number; nameAr: string; nameEn: string }[]>('/categories').then((r) => { if (r.length) setCats(r.map((c) => [String(c.id), c.nameAr, c.nameEn])); }).catch(() => undefined); }, []);
  const [oldPrice, setOldPrice] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [ptype, setPtype] = useState<'' | 'simple' | 'variable'>('simple'); const [colorsTxt, setColorsTxt] = useState(''); const [sizesTxt, setSizesTxt] = useState(''); const [packTxt, setPackTxt] = useState(''); const [cName, setCName] = useState(''); const [cVals, setCVals] = useState('');
  const [f, setF] = useState({ titleAr: '', titleEn: '', descriptionAr: '', descriptionEn: '', priceMin: '', priceMax: '', moq: '', categoryId: '', imageUrl: '' });
  const [err, setErr] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = (k: string) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  useEffect(() => {
    if (!editId) return;
    api<{ supplierId?: number; approved?: boolean; images?: string[]; oldPrice?: number | null; options?: { attrs?: { type: string; nameAr: string; values: string[] }[] } | null; rejectReason?: string; titleAr: string; titleEn: string; descriptionAr: string; descriptionEn: string; priceMin: number; priceMax: number; moq: number; categoryId: number; imageUrl?: string }>(`${base}/products/${editId}`)
      .then((d) => { if (admin) { setSupId(String(d.supplierId ?? '')); setApproved(!!d.approved); } setWhy(d.rejectReason ?? ''); setImages(d.images?.length ? d.images : d.imageUrl ? [d.imageUrl] : []); setOldPrice(d.oldPrice ? String(d.oldPrice) : ''); const at = d.options?.attrs ?? []; setPtype(at.length ? 'variable' : 'simple'); const g = (t: string) => (at.find((x) => x.type === t)?.values ?? []).join('، '); setColorsTxt(g('colors')); setSizesTxt(g('sizes')); setPackTxt(g('packaging')); const cu = at.find((x) => x.type === 'custom'); setCName(cu?.nameAr ?? ''); setCVals((cu?.values ?? []).join('، ')); setF({ titleAr: d.titleAr, titleEn: d.titleEn, descriptionAr: d.descriptionAr ?? '', descriptionEn: d.descriptionEn ?? '', priceMin: String(d.priceMin), priceMax: String(d.priceMax), moq: String(d.moq), categoryId: String(d.categoryId || ''), imageUrl: d.imageUrl ?? '' }); })
      .catch(() => setErr(en ? 'Could not load the product.' : 'تعذّر تحميل المنتج.'));
  }, [editId]);
  const upload = async (files?: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files).slice(0, Math.max(0, 8 - images.length));
    if (list.some((x) => x.size > 5_000_000)) { setErr(en ? 'Each image must be under 5 MB.' : 'كل صورة لازم تكون أقل من 5 ميجا.'); return; }
    setBusy(true); setErr('');
    try {
      const urls: string[] = [];
      for (const file0 of list) {
        const fd = new FormData(); fd.append('file', file0);
        const res = await fetch(`/api${base}/upload`, { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((j as { error?: string }).error || 'upload');
        urls.push((j as { url: string }).url);
      }
      setImages((v) => [...v, ...urls]);
    } catch { setErr(en ? 'Image upload failed. Use JPG, PNG or WebP under 5 MB.' : 'فشل رفع الصورة. استخدم JPG أو PNG أو WebP أقل من 5 ميجا.'); } finally { setBusy(false); if (file.current) file.current.value = ''; }
  };
  const save = async () => {
    if (!f.titleAr.trim() && !f.titleEn.trim()) { setErr(en ? 'Enter the product name.' : 'اكتب اسم المنتج.'); return; }
    if (!(Number(f.priceMin) > 0)) { setErr(en ? 'Enter the lowest price.' : 'اكتب أقل سعر.'); return; }
    setBusy(true); setErr('');
    try {
      const body = { categoryId: Number(f.categoryId || 0), titleEn: f.titleEn || f.titleAr, titleAr: f.titleAr || f.titleEn, descriptionEn: f.descriptionEn, descriptionAr: f.descriptionAr, priceMin: Number(f.priceMin), priceMax: Number(f.priceMax || f.priceMin), moq: 1, moqUnit: 'pcs', imageUrl: images[0] ?? '', images, oldPrice: Number(oldPrice) > 0 ? Number(oldPrice) : null, productType: ptype, colors: ptype === 'variable' ? colorsTxt : '', sizes: ptype === 'variable' ? sizesTxt : '', packaging: ptype === 'variable' ? packTxt : '', customName: ptype === 'variable' ? cName : '', customValues: ptype === 'variable' ? cVals : '', published: true, ...(admin ? { supplierId: Number(supId), approved } : {}) };
      if (editId) await api(`${base}/products/${editId}`, { method: 'PUT', body }); else await api(`${base}/products`, { method: 'POST', body });
      setMsg(editId ? (en ? 'Saved.' : 'تم الحفظ.') : (en ? 'Added. It will show after admin approval.' : 'تمت الإضافة. المنتج هيظهر بعد موافقة الإدارة.'));
      if (admin) { admin.reload(); onClose(); } else setTimeout(() => window.location.reload(), 1100);
    } catch (e) { setErr(String((e as Error).message || (en ? 'Could not save.' : 'تعذّر الحفظ.'))); setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(en ? 'Remove this product from your store?' : 'إخفاء المنتج ده من متجرك؟')) return;
    try { await api(`/supplier/products/${editId}`, { method: 'DELETE' }); window.location.reload(); } catch { setErr(en ? 'Could not remove.' : 'تعذّر الإخفاء.'); }
  };
  const lab = (a: string, b: string) => <div style={{ fontSize: 13, color: '#475569', marginTop: 6 }}>{en ? b : a}</div>;
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,28,46,.55)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: en ? 'ltr' : 'rtl' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 16, padding: 22, width: 'min(94vw, 420px)', maxHeight: '90vh', overflowY: 'auto', fontFamily: 'Cairo, Inter, sans-serif' }}>
        <b style={{ fontSize: 20, color: NAVY }}>{editId ? (en ? 'Edit product' : 'تعديل المنتج') : (en ? 'Add a new product' : 'إضافة منتج جديد')}</b>
        {admin && <><div style={{ fontSize: 13, color: '#475569', marginTop: 8 }}>{en ? 'Supplier / factory' : 'المورد / المصنع'}</div><select style={inp(en)} value={supId} onChange={(e) => setSupId(e.target.value)}>{admin.suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></>}
        {why && <div style={{ background: '#FEF2F2', color: '#991B1B', borderRadius: 10, padding: '8px 12px', margin: '8px 0', fontSize: 14 }}>{en ? 'Rejected by admin: ' : 'تم رفض المنتج من الإدارة. السبب: '}{why}{en ? '. Edit and save to send it for review again.' : '. عدّل واحفظ لإعادة إرساله للمراجعة.'}</div>}
        <div style={{ margin: '10px 0 4px', fontWeight: 800, color: NAVY }}>{en ? 'Is it a simple or a variable product? (optional)' : 'هل هو منتج بسيط ولا متعدد؟ (اختياري)'}</div>
        <div style={{ display: 'flex', gap: 8 }}>{([['simple', 'بسيط (بدون ألوان أو مقاسات)', 'Simple (no colors or sizes)'], ['variable', 'متعدد (ألوان / مقاسات / خيارات)', 'Variable (colors / sizes / options)']] as const).map(([v, a, b]) => <label key={v} style={{ flex: 1, border: `2px solid ${ptype === v ? ORANGE : '#D5DCE6'}`, background: ptype === v ? '#FBF3DC' : '#fff', borderRadius: 10, padding: '8px 10px', fontSize: 14, fontWeight: 700, cursor: 'pointer', display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" name="ptype" checked={ptype === v} onChange={() => setPtype(v)} />{en ? b : a}</label>)}</div>
        <div style={{ margin: '12px 0 2px', fontWeight: 800, color: NAVY }}>{en ? 'Category (optional, choose where the product appears)' : 'الفئة (اختياري، اختار القسم اللي هيظهر فيه المنتج)'}</div>
        <select style={inp(en)} value={f.categoryId} onChange={set('categoryId')}><option value="">{en ? 'Choose a category (optional)' : 'اختر الفئة (اختياري)'}</option>{cats.map(([id, a, b]) => <option key={id} value={id}>{en ? b : a}</option>)}</select>
        {lab('صور المنتج (لحد 8 صور، أول صورة هي الرئيسية)', 'Product photos (up to 8, the first is the main one)')}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '6px 0', alignItems: 'center' }}>
          {images.map((u, i) => <div key={u} style={{ position: 'relative', width: 72, height: 72, borderRadius: 10, overflow: 'hidden', border: `2px solid ${i === 0 ? ORANGE : '#D5DCE6'}` }}><img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /><button aria-label="remove" onClick={() => setImages((v) => v.filter((x) => x !== u))} style={{ position: 'absolute', top: 2, insetInlineEnd: 2, width: 20, height: 20, borderRadius: 10, border: 0, background: 'rgba(15,28,46,.75)', color: '#fff', cursor: 'pointer', lineHeight: '18px', padding: 0 }}>×</button></div>)}
          {images.length < 8 && <button disabled={busy} onClick={() => file.current?.click()} style={{ width: 72, height: 72, borderRadius: 10, border: `1px dashed ${NAVY}`, background: '#F4F6FA', color: NAVY, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', fontSize: 12 }}>{busy ? '…' : (en ? '+ Add photos' : '+ أضف صور')}</button>}
          <input ref={file} type="file" multiple accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => void upload(e.target.files)} />
        </div>
        <input style={inp(en)} placeholder={en ? 'Product name (Arabic)' : 'اسم المنتج بالعربي'} value={f.titleAr} onChange={set('titleAr')} />
        <input style={inp(en)} placeholder={en ? 'Product name (English)' : 'اسم المنتج بالإنجليزي'} value={f.titleEn} onChange={set('titleEn')} />
        <textarea style={{ ...inp(en), minHeight: 64 }} placeholder={en ? 'Description (Arabic)' : 'الوصف بالعربي'} value={f.descriptionAr} onChange={set('descriptionAr')} />
        <textarea style={{ ...inp(en), minHeight: 64 }} placeholder={en ? 'Description (English)' : 'الوصف بالإنجليزي'} value={f.descriptionEn} onChange={set('descriptionEn')} />
        <input style={inp(en)} type="number" placeholder={en ? 'Lowest price after discount (US$)' : 'أقل سعر (بعد الخصم) بالدولار'} value={f.priceMin} onChange={set('priceMin')} />
        <input style={inp(en)} type="number" placeholder={en ? 'Highest price after discount (US$)' : 'أعلى سعر (بعد الخصم) بالدولار'} value={f.priceMax} onChange={set('priceMax')} />
        <input style={inp(en)} type="number" placeholder={en ? 'Price BEFORE discount (optional, US$)' : 'السعر قبل الخصم (اختياري) بالدولار'} value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} />
        {ptype === 'variable' && <>
          <div style={{ color: '#64748B', fontSize: 13, margin: '8px 0 2px' }}>{en ? 'Fill only the options you have (all optional). Separate values with commas.' : 'كل الخيارات اختيارية. اكتب اللي عندك بس، وافصل بين القيم بفاصلة.'}</div>
          <input style={inp(en)} placeholder={en ? 'Colors (e.g. White, Black)' : 'الألوان (مثال: أبيض، أسود)'} value={colorsTxt} onChange={(e) => setColorsTxt(e.target.value)} />
          <input style={inp(en)} placeholder={en ? 'Sizes (e.g. S, M, L, XL)' : 'المقاسات (مثال: S، M، L، XL)'} value={sizesTxt} onChange={(e) => setSizesTxt(e.target.value)} />
          <input style={inp(en)} placeholder={en ? 'Packaging options (optional)' : 'خيارات التغليف (اختياري)'} value={packTxt} onChange={(e) => setPackTxt(e.target.value)} />
          <input style={inp(en)} placeholder={en ? 'Other option name (e.g. Material)' : 'اسم خيار آخر (مثال: الخامة)'} value={cName} onChange={(e) => setCName(e.target.value)} />
          {cName.trim() && <input style={inp(en)} placeholder={en ? 'Values of that option' : 'قيم الخيار ده، بفاصلة'} value={cVals} onChange={(e) => setCVals(e.target.value)} />}
        </>}
        {admin && <label style={{ display: 'flex', gap: 8, margin: '8px 0', alignItems: 'center' }}><input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />{en ? 'Approved (publicly visible)' : 'مقبول ويظهر للعامة'}</label>}
        {err && <div style={{ color: '#B91C1C', fontSize: 14, margin: '4px 0' }}>{err}</div>}
        {msg && <div style={{ color: '#15803D', fontSize: 14, margin: '4px 0' }}>{msg}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button disabled={busy} onClick={save} style={{ flex: 1, padding: 12, border: 0, borderRadius: 10, background: ORANGE, color: '#fff', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>{editId ? (en ? 'Save' : 'حفظ') : (en ? 'Add' : 'إضافة')}</button>
          <button onClick={onClose} style={{ padding: '12px 16px', border: '1px solid #D5DCE6', borderRadius: 10, background: '#fff', fontSize: 16, fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Close' : 'إغلاق'}</button>
        </div>
        {editId > 0 && !admin && <button onClick={remove} style={{ marginTop: 8, width: '100%', padding: 10, border: 0, background: 'transparent', color: '#B91C1C', fontFamily: 'inherit', cursor: 'pointer' }}>{en ? 'Remove product from my store' : 'إخفاء المنتج من متجري'}</button>}
      </div>
    </div>
  );
}

export function openEditProduct(index: number) {
  const r = (boundData['supplier-products'] as { id: number }[] | undefined)?.[index];
  if (r) window.dispatchEvent(new CustomEvent('exeu-open-modal', { detail: 'product-edit:' + r.id }));
}

export interface Onb { company: string; companyAr: string; city: string; hasDescription: boolean; products: number; approvedProducts: number; status: 'Approved' | 'Pending' | 'Rejected' | 'Expired'; rejectReason: string; plan: string; pay?: { state: 'none' | 'submitted' | 'confirmed' | 'rejected'; code?: string; months?: string; note?: string | null } }

/** Brand-highlights the admin's name inside a message. */
export function withShahy(text: string): React.ReactNode {
  const parts = text.split(/(شاهى ماما|Shahy Mama)/);
  return parts.map((p, i) => (i % 2 === 1 ? <b key={i} style={{ color: ORANGE, fontWeight: 900, background: '#FFF1E6', borderRadius: 6, padding: '1px 7px', whiteSpace: 'nowrap' }}>{p}</b> : p));
}

/** Opens by itself right after ANY registration (URL has ?registered=1), on top of the next screen (plan step, waiting screen or dashboard). */
export function RegisteredNotice() {
  const loc = useLocation(); const nav = useNavigate();
  const lang: Lang = loc.pathname.startsWith('/en') ? 'en' : 'ar'; const en = lang === 'en';
  const on = new URLSearchParams(loc.search).get('registered') === '1';
  const s = getSession();
  if (!on || !s) return null;
  const t = (a: string, b: string) => (en ? b : a);
  const sup = s.user.role === 'Supplier';
  const close = () => { const q = new URLSearchParams(loc.search); q.delete('registered'); const qs = q.toString(); nav(loc.pathname + (qs ? '?' + qs : ''), { replace: true }); };
  return (
    <div data-testid="reg-done" role="dialog" style={{ position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(15,28,46,.6)', display: 'grid', placeItems: 'center', padding: 14, direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif' }}>
      <div style={{ background: '#fff', border: `2px solid ${ORANGE}`, borderRadius: 18, padding: 26, width: 'min(460px,100%)', maxHeight: '92vh', overflowY: 'auto', textAlign: 'center', boxSizing: 'border-box' }}>
        <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden><circle cx="26" cy="26" r="24" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" /><path d="M15 27l8 8 14-16" fill="none" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div style={{ fontSize: 24, fontWeight: 900, color: NAVY, margin: '6px 0' }}>{t('تم التسجيل بنجاح', 'Registration done')}</div>
        <div style={{ color: '#334155', lineHeight: 1.9, fontSize: 16 }}>
          <b>{s.user.fullName}</b>
          {sup ? <>
            <div>{t('تم استلام طلبك كمورد.', 'We received your supplier request.')}</div>
            <div>{withShahy(t('الإدارة (شاهى ماما) هتراجع حسابك وتقبله. مش هتقدر تدخل لوحة المورد أو تضيف منتجات إلا بعد موافقتها.', 'The admin (Shahy Mama) will review and accept your account. You can open the supplier dashboard and add products only after approval.'))}</div>
            <div>{t('كمّل الخطوات اللي بعد كده (اختيار الباقة).', 'Continue with the next steps (choose your plan).')}</div>
          </> : <>
            <div>{t('حسابك جاهز ومفيش موافقة مطلوبة. تقدر تبدأ تتصفح المنتجات وتطلب عروض أسعار من الموردين دلوقتي.', 'Your account is ready and no approval is needed. You can browse products and request quotes from suppliers now.')}</div>
            <div>{withShahy(t('أهلاً بيك من شاهى ماما وفريق Exeu. لو احتجت أي مساعدة كلمنا على support@exeu.example.', 'Welcome from Shahy Mama and the Exeu team. If you need any help, write to support@exeu.example.'))}</div>
          </>}
        </div>
        <button data-testid="reg-done-ok" onClick={close} style={{ marginTop: 16, padding: '11px 26px', border: 0, borderRadius: 12, background: ORANGE, color: '#fff', fontWeight: 800, fontFamily: 'inherit', fontSize: 16, cursor: 'pointer' }}>{sup ? t('متابعة', 'Continue') : t('ابدأ', 'Get started')}</button>
      </div>
    </div>
  );
}

export function SupplierWelcomePage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const nav = useNavigate();
  const s = getSession();
  const [o, setO] = useState<Onb | null>(null);
  useEffect(() => { document.documentElement.dir = en ? 'ltr' : 'rtl'; api<Onb>('/supplier/onboarding').then(setO).catch(() => undefined); }, [en]);
  if (!s || s.user.role !== 'Supplier') return <Navigate to={`/${lang}/sign-in`} replace />;
  const t = (a: string, b: string) => (en ? b : a);
  const name = o ? (en ? o.company : o.companyAr || o.company) : '';
  const wrap = (children: React.ReactNode, wide = false) => (
    <div style={{ minHeight: '100vh', background: '#F4F6FA', direction: en ? 'ltr' : 'rtl', fontFamily: 'Cairo, Inter, sans-serif', padding: '24px 14px 60px' }}>
      <div style={{ maxWidth: wide ? 1040 : 720, margin: '0 auto' }}>
        <Link to={`/${lang}/home`} style={{ color: NAVY, fontWeight: 800, textDecoration: 'none' }}>Exeu</Link>
        {children}
      </div>
    </div>
  );
  if (o && o.status !== 'Approved' && o.status !== 'Rejected' && (o.status === 'Expired' || ((o.pay?.state ?? 'none') !== 'submitted' && o.pay?.state !== 'confirmed'))) return wrap(<PlanPayStep lang={lang} name={name} expired={o.status === 'Expired'} rejectedNote={o.pay?.state === 'rejected' ? (o.pay.note ?? '') : null} onSent={() => api<Onb>('/supplier/onboarding').then(setO)} />, true);
  if (o && o.status !== 'Approved') {
    const rej = o.status === 'Rejected';
    return wrap(<div style={{ background: '#fff', border: `2px solid ${rej ? '#B91C1C' : ORANGE}`, borderRadius: 18, padding: 26, margin: '16px 0', textAlign: 'center' }}>
      <div style={{ fontSize: 46 }}>{rej ? '✕' : '⏳'}</div>
      <div style={{ fontSize: 24, fontWeight: 900, color: NAVY, margin: '6px 0' }}>{rej ? t('تم رفض طلب التسجيل', 'Your application was not approved') : t('تم التسجيل بنجاح', 'Registration done')}</div>
      <div style={{ color: '#334155', lineHeight: 1.9, fontSize: 16 }}>{rej
        ? <>{t('للأسف الإدارة لم توافق على طلبك.', 'The admin did not approve your application.')}{o.rejectReason && <div style={{ background: '#FEF2F2', borderRadius: 10, padding: '8px 12px', margin: '10px 0', color: '#991B1B' }}>{t('السبب: ', 'Reason: ')}{o.rejectReason}</div>}<div>{t('تواصل معنا على support@exeu.example لإعادة المراجعة.', 'Contact support@exeu.example to ask for a new review.')}</div></>
        : <>{name && <b>{name}</b>}<div>{o.pay?.state === 'confirmed' ? t('تم تأكيد استلام الدفع. بانتظار قبول الإدارة لحسابك.', 'Your payment was confirmed. Waiting for the admin to accept your account.') : (o?.pay?.code === 'trial' ? t('طلبك قيد المراجعة. هتفعّل الإدارة تجربتك المجانية (7 أيام) بعد قبول حسابك.', 'Your request is under review. The admin will activate your 7-day free trial when your account is accepted.') : t('استلمنا إثبات الدفع. الإدارة هتراجعه وتأكد الاستلام وبعدها تقبل حسابك.', 'We received your payment proof. The admin will confirm receipt and then accept your account.'))}</div><div>{withShahy(t('مش هتقدر تدخل لوحة المورد أو تضيف منتجات إلا بعد موافقة الإدارة (شاهى ماما). حاول تدخل تانى بعد ما نراجع طلبك.', 'You can open the supplier dashboard and add products once the admin (Shahy Mama) approves you. Please sign in again after we review your application.'))}</div></>}</div>
      <button onClick={() => { setSession(null); nav(`/${lang}/home`); }} style={{ marginTop: 16, padding: '11px 22px', border: `1px solid ${NAVY}`, borderRadius: 12, background: '#fff', color: NAVY, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>{t('تسجيل الخروج', 'Sign out')}</button>
    </div>);
  }
  const profileDone = !!o && o.hasDescription && !!o.city;
  const steps: { done: boolean; title: string; text: string; btn: string; go: () => void }[] = [
    { done: profileDone, title: t('١. أكمل بيانات شركتك', '1. Complete your company profile'), text: t('اسم الشركة، المدينة، ونبذة عنكم. المشترين بيشوفوها قبل ما يتواصلوا معاك.', 'Company name, city and a short description. Buyers read it before contacting you.'), btn: t('إعدادات المتجر', 'Store settings'), go: () => nav(`/${lang}/supplier-store-settings`) },
    { done: !!o && o.products > 0, title: t('٢. أضف أول منتج', '2. Add your first product'), text: t('صورة، اسم، وصف، سعر وأقل كمية للطلب. كل منتج بيتراجع من الإدارة قبل ما يظهر للمشترين.', 'Photo, name, description, price and minimum order. Every product is reviewed by the admin before buyers see it.'), btn: t('أضف منتجًا', 'Add a product'), go: () => nav(`/${lang}/supplier-products?add=1`) },
    { done: !!o && o.approvedProducts > 0, title: t('٣. موافقة الإدارة على المنتج', '3. Admin approves your product'), text: t('تقدر تتابع حالة كل منتج (قيد المراجعة / نشط / مرفوض مع السبب) في صفحة المنتجات. لتعديل منتج اضغط على حالته.', 'Follow each product status (pending / active / rejected with reason) on the Products page. Tap the status to edit a product.'), btn: t('منتجاتي', 'My products'), go: () => nav(`/${lang}/supplier-products`) },
    { done: false, title: t('٤. استقبل طلبات الأسعار والطلبات', '4. Receive RFQs and orders'), text: t('لما مشتري يطلب عرض سعر أو يشتري منك، بيظهر في لوحتك وتقدر ترد وتحدّث حالة الطلب.', 'When a buyer asks for a quote or orders, it appears in your dashboard and you can reply and update the order.'), btn: t('طلبات عروض الأسعار', 'RFQ inbox'), go: () => nav(`/${lang}/supplier-rfq-inbox`) },
  ];
  return wrap(<>
    <div style={{ background: NAVY, color: '#fff', borderRadius: 18, padding: '22px 22px', margin: '14px 0' }}>
      <div style={{ fontSize: 24, fontWeight: 900 }}>{t('أهلًا بيك في إكسيو', 'Welcome to Exeu')} {name}</div>
      <div style={{ marginTop: 6, color: '#C9D6E8', lineHeight: 1.8 }}>{t('تمت الموافقة على حسابك كمورد. من هنا بتبيع لمشترين من مصر والعالم: بتعرض منتجاتك، بتستقبل طلبات الأسعار والطلبات، وبتتواصل مع المشتري مباشرة.', 'Your supplier account is approved. Show your products, receive quote requests and orders, and talk to buyers directly.')}</div>
      <button onClick={() => nav(`/${lang}/supplier-dashboard`)} style={{ marginTop: 14, padding: '12px 22px', border: 0, borderRadius: 12, background: ORANGE, color: '#fff', fontSize: 17, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>{t('الذهاب للوحة المورد', 'Go to my supplier dashboard')}</button>
    </div>
    <b style={{ fontSize: 18, color: NAVY }}>{t('ابدأ في 4 خطوات', 'Get started in 4 steps')}</b>
    {steps.map((st, i) => (
      <div key={i} style={{ background: '#fff', border: '1px solid #E3E8EF', borderRadius: 14, padding: '14px 16px', margin: '10px 0', display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: '0 0 30px', height: 30, borderRadius: 15, background: st.done ? '#16A34A' : '#E3E8EF', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{st.done ? '✓' : ''}</div>
        <div style={{ flex: 1 }}><div style={{ fontWeight: 800, color: NAVY }}>{st.title}</div><div style={{ color: '#475569', fontSize: 14, lineHeight: 1.7 }}>{st.text}</div></div>
        <button onClick={st.go} style={{ padding: '9px 14px', border: `1px solid ${NAVY}`, borderRadius: 10, background: '#fff', color: NAVY, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' }}>{st.btn}</button>
      </div>
    ))}
  </>);
}

/** Gate used by the supplier pages: returns the status, or null while loading. */
export function useSupplierStatus(active: boolean): Onb | null {
  const [o, setO] = useState<Onb | null>(null);
  useEffect(() => { if (active) api<Onb>('/supplier/onboarding').then(setO).catch(() => undefined); }, [active]);
  return o;
}

interface Dash { company: string; companyAr: string; inquiries: number; newRfqs: number; orders: number; revenue: number; weeklyRevenue: number[]; recent: { number: string; status: string; total: number; buyer?: string; productEn?: string; productAr?: string }[] }
interface PRow { id: number; titleEn: string; titleAr: string; priceMin: number; priceMax: number; moq: number; imageUrl?: string; status: string; rejectReason?: string }

/** Native seller home (Alibaba Seller Center style, in our colours). */
export function SupplierHome() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en';
  const nav = useNavigate(); const s = getSession(); const L = `/${lang}`;
  const onb = useSupplierStatus(!!s && s.user.role === 'Supplier');
  const [d, setD] = useState<Dash | null>(null); const [prods, setProds] = useState<PRow[]>([]); const [convs, setConvs] = useState<{ id: number; buyer: string; last: string | null }[]>([]);
  useEffect(() => { document.documentElement.dir = en ? 'ltr' : 'rtl'; }, [en]);
  useEffect(() => { if (onb?.status === 'Approved') { api<Dash>('/supplier/dashboard').then(setD).catch(() => undefined); api<PRow[]>('/supplier/products').then(setProds).catch(() => undefined); api<typeof convs>('/supplier/conversations').then(setConvs).catch(() => undefined); } }, [onb?.status]);
  if (!s || s.user.role !== 'Supplier') return <Navigate to={`${L}/sign-in`} replace />;
  if (onb && onb.status !== 'Approved') return <Navigate to={`${L}/supplier-welcome`} replace />;
  const t = (a: string, b: string) => (en ? b : a);
  const hr = new Date().getHours();
  const hello = hr < 12 ? t('صباح الخير', 'Good morning') : t('مساء الخير', 'Good evening');
  const name = d ? (en ? d.company : d.companyAr || d.company) : '';
  const side: [string, string, string, string][] = [['🏠', 'الرئيسية', 'Home', 'supplier-dashboard'], ['📦', 'المنتجات', 'Products', 'supplier-products'], ['📝', 'طلبات العروض', 'RFQ', 'supplier-rfq-inbox'], ['💬', 'الرسائل والاستفسارات', 'Inquiries', 'supplier-messages'], ['🧾', 'الطلبات', 'Orders', 'supplier-orders'], ['📈', 'التحليلات', 'Analytics', 'supplier-analytics'], ['📣', 'التسويق', 'Marketing', 'supplier-plan-billing'], ['🏭', 'ملف الشركة', 'Company profile', 'supplier-store-settings'], ['⚙️', 'الإعدادات', 'Settings', 'supplier-store-settings']];
  const kpis: [string, string, string, string][] = [['الاستفسارات', 'Inquiries', String(d?.inquiries ?? 0), '#7C3AED'], ['طلبات عروض جديدة', 'New RFQs', String(d?.newRfqs ?? 0), '#2563EB'], ['الطلبات', 'Orders', String(d?.orders ?? 0), ORANGE], ['الإيرادات', 'Revenue', egp(d?.revenue ?? 0, lang), '#16A34A']];
  const w = d?.weeklyRevenue ?? []; const max = Math.max(1, ...w);
  const pts = w.map((v, i) => `${(i / Math.max(1, w.length - 1)) * 560 + 20},${170 - (v / max) * 140}`).join(' ');
  const actions: [string, string, string, string][] = [['📦', 'أضف منتجًا', 'Add products', `${L}/supplier-products?add=1`], ['🏪', 'إدارة المتجر', 'Manage store', `${L}/supplier-store-settings`], ['🏷️', 'ردّ على طلب عرض', 'Reply to RFQ', `${L}/supplier-rfq-inbox`], ['📣', 'الباقة والتسويق', 'Plan & marketing', `${L}/supplier-plan-billing`], ['📋', 'إدارة الطلبات', 'Manage orders', `${L}/supplier-orders`], ['💬', 'الرسائل', 'Messages', `${L}/supplier-messages`], ['📊', 'التحليلات', 'Analytics', `${L}/supplier-analytics`], ['⚙️', 'تحديث الملف', 'Update profile', `${L}/supplier-store-settings`]];
  const card = { background: '#fff', borderRadius: 14, border: '1px solid #E8ECF2', padding: 16 } as const;
  const stLbl: Record<string, [string, string, string]> = { Active: ['نشط', 'Active', '#16A34A'], Pending: ['قيد المراجعة', 'In review', '#B45309'], Rejected: ['مرفوض', 'Rejected', '#B91C1C'] };
  return (
    <div className="sup-root" style={{ display: 'flex', minHeight: '100vh', background: '#F4F6FA', fontFamily: 'Cairo, Inter, sans-serif', direction: en ? 'ltr' : 'rtl', color: NAVY }}>
      <style>{'@media(max-width:700px){.sup-root{flex-direction:column}.sup-side{position:fixed!important;top:0;bottom:0;inset-inline-start:0;width:min(82vw,290px)!important;flex:none!important;height:100dvh!important;z-index:80;transform:translateX(var(--sx));transition:transform .22s;box-shadow:0 0 30px rgba(0,0,0,.4)}.sup-chk:checked~.sup-side{transform:none}.sup-chk:checked~.sup-scrim{display:block}.sup-burger{display:flex!important}.sup-main{padding:62px 12px 60px!important}}.sup-burger{display:none;position:fixed;top:10px;inset-inline-end:10px;z-index:70;width:44px;height:44px;border-radius:12px;background:#0B2F62;color:#E3BC5B;border:1.5px solid #D9B45B;align-items:center;justify-content:center;font-size:22px;cursor:pointer}.sup-scrim{display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:75}.sup-chk{position:absolute;opacity:0;pointer-events:none}'}</style><style>{`.sup-side{--sx:${en ? '-105%' : '105%'}}`}</style>
      <input type="checkbox" id="supmenu" className="sup-chk" aria-label="menu" />
      <label htmlFor="supmenu" className="sup-burger" aria-label="menu">☰</label>
      <label htmlFor="supmenu" className="sup-scrim" />
      <aside style={{ width: 230, flex: '0 0 230px', background: NAVY, color: '#fff',  position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }} className="sup-side">
        <Link to={`${L}/home`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', color: '#fff', textDecoration: 'none' }}><img alt="Exeu" src="/img/footer-logo-5.png" style={{ height: 80, width: 'auto', maxWidth: '68%', objectFit: 'contain' }} /><small style={{ fontWeight: 700, opacity: 0.85, fontSize: 12 }}>{t('مركز المورد', 'Seller Center')}</small></Link>
        {side.map(([ic, a, b, to], i) => <Link key={i} to={`${L}/${to}`} style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '2px 10px', padding: '10px 12px', borderRadius: 10, textDecoration: 'none', fontWeight: 700, color: i === 0 ? '#E3BC5B' : '#fff', background: i === 0 ? 'rgba(227,188,91,.18)' : 'transparent' }}><span>{ic}</span>{en ? b : a}</Link>)}
      </aside>
      <main className="sup-main" style={{ flex: 1, minWidth: 0, padding: '18px 20px 70px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div><div style={{ fontSize: 26, fontWeight: 900 }}>{hello}{name ? `، ${name}` : ''}</div><div style={{ color: '#64748B' }}>{t('ملخص نشاط متجرك اليوم', 'Here is your business overview for today')}</div></div>
          <div style={{ display: 'flex', gap: 8 }}><Link to={`${L}/supplier-welcome`} style={{ padding: '9px 14px', borderRadius: 10, border: `1px solid ${NAVY}`, textDecoration: 'none', color: NAVY, fontWeight: 700 }}>{t('دليل البدء', 'Getting started')}</Link><button onClick={() => { setSession(null); nav(`${L}/home`); }} style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid #D5DCE6', background: '#fff', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>{t('تسجيل الخروج', 'Sign out')}</button></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12, margin: '14px 0' }}>
          {kpis.map(([a, b, v, c], i) => <div key={i} style={{ ...card, borderTop: `3px solid ${c}` }}><div style={{ color: '#64748B', fontSize: 14 }}>{en ? b : a}</div><div style={{ fontSize: 28, fontWeight: 900 }}>{v}</div></div>)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 12 }}>
          <div style={card}><b style={{ fontSize: 18 }}>{t('أداء المتجر (آخر 12 أسبوعًا)', 'Business performance (last 12 weeks)')}</b>
            <svg viewBox="0 0 600 190" style={{ width: '100%', marginTop: 8 }}><polyline fill="none" stroke={ORANGE} strokeWidth="3" points={pts} />{w.map((v, i) => <circle key={i} cx={(i / Math.max(1, w.length - 1)) * 560 + 20} cy={170 - (v / max) * 140} r="3.5" fill={ORANGE} />)}<line x1="20" y1="170" x2="580" y2="170" stroke="#E3E8EF" /></svg>
            {!w.some((v) => v > 0) && <div style={{ color: '#64748B', fontSize: 14 }}>{t('لسه مفيش مبيعات. أول طلب هيظهر هنا.', 'No sales yet. Your first order will show here.')}</div>}
          </div>
          <div style={card}><b style={{ fontSize: 18 }}>{t('إجراءات سريعة', 'Quick actions')}</b>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginTop: 10 }}>
              {actions.map(([ic, a, b, to], i) => <Link key={i} to={to} style={{ textDecoration: 'none', color: NAVY, background: '#F4F6FA', borderRadius: 12, padding: '12px 4px', textAlign: 'center', fontSize: 13, fontWeight: 700 }}><div style={{ fontSize: 24 }}>{ic}</div>{en ? b : a}</Link>)}
            </div></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 12, marginTop: 12 }}>
          <div style={card}><div style={{ display: 'flex', justifyContent: 'space-between' }}><b style={{ fontSize: 18 }}>{t('آخر الاستفسارات', 'Recent inquiries')}</b><Link to={`${L}/supplier-messages`} style={{ color: '#2563EB', textDecoration: 'none' }}>{t('عرض الكل', 'View all')}</Link></div>
            {convs.length === 0 && <div style={{ color: '#64748B', padding: '14px 0' }}>{t('مفيش استفسارات لسه.', 'No inquiries yet.')}</div>}
            {convs.slice(0, 4).map((c) => <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid #EEF1F5' }}><div style={{ flex: 1, minWidth: 0 }}><b>{c.buyer}</b><div style={{ color: '#64748B', fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last}</div></div><Link to={`${L}/supplier-messages?c=${c.id}`} style={{ padding: '6px 14px', border: `1px solid ${ORANGE}`, borderRadius: 8, color: ORANGE, textDecoration: 'none', fontWeight: 700 }}>{t('رد', 'Reply')}</Link></div>)}
          </div>
          <div style={card}><div style={{ display: 'flex', justifyContent: 'space-between' }}><b style={{ fontSize: 18 }}>{t('منتجاتك', 'Your products')}</b><Link to={`${L}/supplier-products`} style={{ color: '#2563EB', textDecoration: 'none' }}>{t('عرض الكل', 'View all')}</Link></div>
            {prods.length === 0 && <div style={{ color: '#64748B', padding: '14px 0' }}>{t('لسه ما أضفتش منتجات.', 'No products yet.')} <Link to={`${L}/supplier-products?add=1`} style={{ color: ORANGE, fontWeight: 700 }}>{t('أضف أول منتج', 'Add your first product')}</Link></div>}
            {prods.slice(0, 4).map((p) => { const st = stLbl[p.status] ?? stLbl.Pending; return <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid #EEF1F5' }}>
              <div style={{ width: 52, height: 52, borderRadius: 10, background: '#F4F6FA', overflow: 'hidden', flex: '0 0 52px' }}>{p.imageUrl && <img src={p.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>
              <div style={{ flex: 1, minWidth: 0 }}><b>{en ? p.titleEn : p.titleAr}</b><div style={{ color: '#64748B', fontSize: 13 }}>{egp(p.priceMin, lang)} - {egp(p.priceMax, lang)}</div></div>
              <span style={{ color: st[2], fontWeight: 700, fontSize: 13 }}>{en ? st[1] : st[0]}</span></div>; })}
          </div>
        </div>
        <div style={{ ...card, marginTop: 12 }}><b style={{ fontSize: 18 }}>{t('آخر الطلبات', 'Recent orders')}</b>
          {(d?.recent ?? []).length === 0 && <div style={{ color: '#64748B', padding: '14px 0' }}>{t('لسه مفيش طلبات.', 'No orders yet.')}</div>}
          {(d?.recent ?? []).map((r) => <div key={r.number} style={{ display: 'flex', gap: 10, padding: '10px 0', borderTop: '1px solid #EEF1F5', flexWrap: 'wrap' }}><b style={{ flex: '0 0 110px' }}>#{r.number}</b><span style={{ flex: 1 }}>{r.buyer} {en ? r.productEn : r.productAr}</span><span>{egp(r.total, lang)}</span><span style={{ color: '#64748B' }}>{r.status}</span></div>)}
        </div>
      </main>
    </div>
  );
}

export function SupplierGuideButton({ lang, bottom }: { lang: Lang; bottom: number }) {
  if (getSession()?.user.role !== 'Supplier') return null;
  return <Link to={`/${lang}/supplier-welcome`} style={{ position: 'fixed', insetInlineStart: 14, bottom, zIndex: 950, background: ORANGE, color: '#fff', borderRadius: 24, padding: '8px 14px', fontSize: 13.5, fontWeight: 800, fontFamily: 'Cairo, Inter, sans-serif', textDecoration: 'none' }}>{lang === 'en' ? 'Getting started' : 'دليل البدء'}</Link>;
}

interface PlanOpt { days?: number; popular?: boolean; code: string; nameAr: string; nameEn: string; maxProducts: number; prices: { m1: number; m3: number; m6: number; m12: number }; featuresAr: string[]; featuresEn: string[] }
const PERIODS: [1 | 3 | 6 | 12, string, string, 'm1' | 'm3' | 'm6' | 'm12'][] = [[1, 'شهر', '1 month', 'm1'], [3, '3 شهور', '3 months', 'm3'], [6, '6 شهور', '6 months', 'm6'], [12, 'سنة', '1 year', 'm12']];
/** Step shown right after supplier sign-up: choose plan, pay by Vodafone Cash (manual), upload the transfer screenshot. */
function PlanPayStep({ lang, name, rejectedNote, onSent, expired }: { lang: Lang; name: string; rejectedNote: string | null; onSent: () => void; expired?: boolean }) {
  const en = lang === 'en'; const t = (a: string, b: string) => (en ? b : a);
  const q = new URLSearchParams(window.location.search);
  const [plans, setPlans] = useState<PlanOpt[]>([]); const [code, setCode] = useState(q.get('plan') ?? ''); const [months, setMonths] = useState<1 | 3 | 6 | 12>(([1, 3, 6, 12].includes(Number(q.get('m'))) ? Number(q.get('m')) : 1) as 1 | 3 | 6 | 12);
  const [vf, setVf] = useState('01009891335'); const [ref, setRef] = useState(''); const [proof, setProof] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { api<PlanOpt[]>('/plans').then((r) => { const paid = r.filter((p) => p.prices.m1 > 0 || ((p.days ?? 0) > 0 && !expired)); setPlans(paid); setCode((c) => (paid.some((p) => p.code === c) ? c : paid[0]?.code ?? '')); }).catch(() => undefined); api<{ vodafone: string }>('/payment-info').then((r) => setVf(r.vodafone)).catch(() => undefined); }, []);
  const plan = plans.find((p) => p.code === code); const isTrial = !!plan && plan.prices.m1 <= 0; const price = plan ? plan.prices[PERIODS.find((x) => x[0] === months)![3]] : 0;
  const upload = async (f?: File) => { if (!f) return; if (f.size > 5_000_000) { setErr(t('الصورة لازم تكون أقل من 5 ميجا.', 'The image must be under 5 MB.')); return; } setBusy(true); setErr('');
    try { const fd = new FormData(); fd.append('file', f); const r = await fetch('/api/supplier/upload', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('x'); setProof((j as { url: string }).url); } catch { setErr(t('فشل رفع الصورة. استخدم JPG أو PNG أو WebP.', 'Upload failed. Use JPG, PNG or WebP.')); } finally { setBusy(false); if (file.current) file.current.value = ''; } };
  const send = async () => { if (!plan) return; if (!proof && !isTrial) { setErr(t('ارفع صورة التحويل الأول.', 'Upload the transfer screenshot first.')); return; } setBusy(true); setErr('');
    try { await api('/supplier/pay', { method: 'POST', body: { code: plan.code, months, method: isTrial ? '' : 'Vodafone Cash', reference: ref, proofUrl: isTrial ? '' : proof } }); onSent(); } catch (e) { const m = String((e as Error).message || ''); setErr(m.includes('trial_used') ? t('التجربة المجانية اتستخدمت قبل كده بنفس البريد أو رقم الواتساب. اختار باقة مدفوعة.', 'The free trial was already used with this email or WhatsApp number. Choose a paid plan.') : m || t('تعذّر الإرسال.', 'Could not send.')); setBusy(false); } };
  const card = { background: '#fff', border: '1px solid #E3E8EF', borderRadius: 16, padding: 18, margin: '12px 0' } as const;
  return <div>
    {expired && <div style={{ background: '#FEF2F2', border: '2px solid #B91C1C', color: '#991B1B', borderRadius: 14, padding: '12px 16px', margin: '12px 0', fontWeight: 800, lineHeight: 1.8 }}>{t('لقد انتهت فترتك التجريبية، يرجى اختيار الباقة المناسبة والدفع للاستمرار', 'Your trial period has ended. Please choose the suitable plan and pay to continue.')}<div style={{ fontWeight: 600, fontSize: 14, marginTop: 4 }}>{t('لوحة المورد مقفولة ومينفعش تضيف أو تعدّل منتجات لحد ما تجدّد.', 'The dashboard is locked and you cannot add or edit products until you renew.')}</div></div>}
    <div style={{ ...card, background: NAVY, color: '#fff', border: 0 }}><div style={{ fontSize: 22, fontWeight: 900 }}>{expired ? t('جدّد باقتك', 'Renew your plan') : t('تم التسجيل بنجاح', 'Registration done')}{name ? ` ${name}` : ''}</div><div style={{ color: '#C9D6E8', lineHeight: 1.8, marginTop: 4 }}>{t('عشان نفعّل حسابك كمورد: اختار الباقة، حوّل المبلغ فودافون كاش، وارفع صورة التحويل. الإدارة بتأكد الاستلام وتقبل حسابك.', 'To activate your supplier account: choose a plan, send the amount by Vodafone Cash and upload the transfer screenshot. The admin confirms receipt and accepts your account.')}</div></div>
    {rejectedNote !== null && <div style={{ background: '#FEF2F2', color: '#991B1B', borderRadius: 12, padding: '10px 14px' }}>{t('إثبات الدفع السابق لم يُقبل.', 'Your previous payment proof was not accepted.')} {rejectedNote} {t('ارفع إثبات جديد.', 'Please send a new proof.')}</div>}
    <b style={{ color: NAVY, fontSize: 18 }}>{t('١. اختر الباقة', '1. Choose your plan')}</b>
    <style>{PLAN_CSS}</style>
    <OfferCards plans={plans} en={en} selCode={code} selMonths={months} onPick={(c, m) => { setCode(c); setMonths(m); }} />
    {!isTrial && <>
    <b style={{ color: NAVY, fontSize: 18, display: 'block', marginTop: 18 }}>{t('٢. حوّل المبلغ', '2. Send the payment')}</b>
    <div style={card}><div style={{ lineHeight: 2 }}>{t('حوّل', 'Transfer')} <b style={{ color: ORANGE, fontSize: 20 }}>{price.toLocaleString('en-US')} {t('ج.م', 'EGP')}</b> {t('على فودافون كاش رقم', 'by Vodafone Cash to')} <b dir="ltr" style={{ fontSize: 20, color: NAVY }}>{vf}</b></div><div style={{ color: '#64748B', fontSize: 13, marginTop: 4 }}>{t('الدفع يدوي: مفيش بوابة دفع إلكتروني متوصلة. الباقة بتتفعّل بعد ما الإدارة تأكد استلام المبلغ.', 'Payment is manual: no online payment gateway is connected. The plan is activated after the admin confirms the money arrived.')}</div></div>
    <b style={{ color: NAVY, fontSize: 18 }}>{t('٣. ارفع صورة التحويل', '3. Upload the transfer screenshot')}</b>
    <div style={card}>
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => void upload(e.target.files?.[0])} />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{proof && <img alt="" src={proof} style={{ height: 110, borderRadius: 10, border: '1px solid #D5DCE6' }} />}<button disabled={busy} onClick={() => file.current?.click()} style={{ padding: '11px 18px', borderRadius: 10, border: `1px dashed ${NAVY}`, background: '#F4F6FA', color: NAVY, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' }}>{busy ? '…' : proof ? t('تغيير الصورة', 'Change image') : t('+ اختر صورة التحويل', '+ Choose the screenshot')}</button></div>
      <input style={{ ...inp(en), marginTop: 10 }} dir="ltr" placeholder={t('رقم العملية (اختياري)', 'Transaction reference (optional)')} value={ref} onChange={(e) => setRef(e.target.value)} />
    </div>
    </>}
    {isTrial && <div style={{ ...card, background: '#F0FDF4', borderColor: '#BBF7D0', lineHeight: 1.9 }}>{t('التجربة المجانية مش محتاجة تحويل. بعد موافقة الإدارة على حسابك بتشتغل 7 أيام، وبعدها لوحة المورد بتتقفل لحد ما تختار باقة مدفوعة.', 'The free trial needs no payment. After the admin accepts your account it runs for 7 days, then the dashboard locks until you choose a paid plan.')}</div>}
    {err && <div style={{ color: '#B91C1C', margin: '6px 0' }}>{err}</div>}
    <button disabled={busy || !plan} onClick={send} style={{ width: '100%', padding: 14, border: 0, borderRadius: 12, background: ORANGE, color: '#fff', fontSize: 17, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>{isTrial ? t('ابدأ التجربة المجانية (بانتظار قبول الإدارة)', 'Request the free trial') : t('إرسال إثبات الدفع للمراجعة', 'Send the payment proof for review')}</button>
  </div>;
}

export const PLAN_CSS = `.plc{transition:transform .25s ease,box-shadow .25s ease;box-shadow:0 2px 12px rgba(20,33,61,.07)}.plc:hover{transform:translateY(-6px);box-shadow:0 16px 36px rgba(192,146,43,.28)}.plc.on{box-shadow:0 0 0 3px rgba(192,146,43,.35),0 12px 30px rgba(192,146,43,.25)}.plc.rec{animation:plglow 2.6s ease-in-out infinite}@keyframes plglow{0%,100%{box-shadow:0 0 0 2px rgba(192,146,43,.3),0 0 14px rgba(192,146,43,.22)}50%{box-shadow:0 0 0 3px rgba(192,146,43,.65),0 0 32px rgba(192,146,43,.5)}}@media (prefers-reduced-motion:reduce){.plc,.plc.rec{animation:none;transition:none}}`;


/** One card per offer: the free trial, then every paid plan at 1 / 3 / 6 / 12 months, all visible at once. */
export interface OfferPlan { code: string; nameAr: string; nameEn: string; maxProducts: number; popular?: boolean; days?: number; prices?: { m1: number; m3: number; m6: number; m12: number }; featuresAr?: string[]; featuresEn?: string[] }
const OFFER_PERIODS: [1 | 3 | 6 | 12, 'm1' | 'm3' | 'm6' | 'm12', string, string][] = [[1, 'm1', 'شهر واحد', '1 month'], [3, 'm3', '3 شهور', '3 months'], [6, 'm6', '6 شهور', '6 months'], [12, 'm12', 'سنة كاملة', '1 year']];
export function OfferCards({ plans, en, selCode, selMonths, onPick, cta }: { plans: OfferPlan[]; en: boolean; selCode: string; selMonths: number; onPick: (code: string, months: 1 | 3 | 6 | 12) => void; cta?: string }) {
  const t = (a: string, b: string) => (en ? b : a);
  const offers: { key: string; p: OfferPlan; m: 1 | 3 | 6 | 12; price: number; free: boolean; rec: boolean; label: string; save: number }[] = [];
  for (const p of plans) {
    const pr = p.prices ?? { m1: 0, m3: 0, m6: 0, m12: 0 };
    if (pr.m1 <= 0) { offers.push({ key: p.code + ':0', p, m: 1, price: 0, free: true, rec: false, label: t('تجربة مجانية', 'Free trial'), save: 0 }); continue; }
    for (const [m, k, a, b] of OFFER_PERIODS) offers.push({ key: p.code + ':' + m, p, m, price: pr[k], free: false, rec: !!p.popular && m === 6, label: en ? b : a, save: m > 1 ? Math.max(0, pr.m1 * m - pr[k]) : 0 });
  }
  return <>
    <style>{PLAN_CSS}</style>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 16, padding: '16px 2px 8px', alignItems: 'stretch' }}>
      {offers.map((o) => { const on = o.p.code === selCode && (o.free || o.m === selMonths); const feats = [o.free ? t(`${o.p.days ?? 7} أيام تجربة`, `${o.p.days ?? 7}-day trial`) : '', t(`حتى ${o.p.maxProducts} منتج`, `Up to ${o.p.maxProducts} products`), ...((en ? o.p.featuresEn : o.p.featuresAr) ?? []).filter(Boolean)].filter(Boolean);
        return <div key={o.key} className={`plc${o.rec ? ' rec' : ''}${on ? ' on' : ''}`} onClick={() => onPick(o.p.code, o.m)} style={{ position: 'relative', background: '#fff', borderRadius: 18, padding: '24px 18px 18px', display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer', border: `2.5px solid ${on || o.rec ? ORANGE : o.free ? '#86EFAC' : '#E3E8EF'}` }}>
          {o.rec && <span style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: ORANGE, color: '#fff', borderRadius: 99, padding: '3px 14px', fontWeight: 800, fontSize: 12.5, whiteSpace: 'nowrap' }}>{t('الأكثر طلبًا', 'Recommended')}</span>}
          {o.free && <span style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: '#16A34A', color: '#fff', borderRadius: 99, padding: '3px 14px', fontWeight: 800, fontSize: 12.5, whiteSpace: 'nowrap' }}>{t('جرّب مجانًا', 'Try free')}</span>}
          <b style={{ fontSize: 18, color: NAVY, textAlign: 'center' }}>{o.free ? (en ? o.p.nameEn : o.p.nameAr) : o.label}</b>
          <div style={{ textAlign: 'center' }}>{o.free ? <span style={{ fontSize: 30, fontWeight: 900, color: '#16A34A' }}>{t('مجانًا', 'Free')}</span> : <><span style={{ fontSize: 34, fontWeight: 900, color: on || o.rec ? ORANGE : NAVY }}>{o.price.toLocaleString('en-US')}</span> <span style={{ color: '#64748B' }}>{t('ج.م', 'EGP')}</span></>}</div>
          {o.save > 0 && <div style={{ textAlign: 'center', color: '#15803D', fontWeight: 800, fontSize: 13 }}>{t(`وفّر ${o.save.toLocaleString('en-US')} ج.م`, `Save ${o.save.toLocaleString('en-US')} EGP`)}</div>}
          <div style={{ height: 1, background: '#E3E8EF' }} />
          <div style={{ color: '#334155', fontSize: 14, lineHeight: 1.7, display: 'grid', gap: 6 }}>{feats.map((x) => <div key={x} style={{ display: 'flex', gap: 8 }}><span style={{ color: '#15803D', fontWeight: 800 }}>✓</span>{x}</div>)}</div>
          <div style={{ marginTop: 'auto', textAlign: 'center', padding: '10px 0', borderRadius: 11, background: on || o.rec ? ORANGE : '#fff', border: `2px solid ${ORANGE}`, color: on || o.rec ? '#fff' : ORANGE, fontWeight: 800 }}>{on ? t('تم الاختيار ✓', 'Selected ✓') : (cta ?? t('اختر الباقة', 'Choose plan'))}</div>
        </div>; })}
    </div></>;
}
