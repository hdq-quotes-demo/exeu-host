import { PLAN_CSS, OfferCards, type OfferPlan } from './SupplierExtras';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, getSession, ensureGuest } from '../lib/api';
import { CATEGORIES, catSrc } from './data';
import { BG, INK, LINE, MUTED, NAVY, ORANGE, SiteShell, type Lang } from './SiteShell';
import { egp } from './money';
import { ProductCard, type Prod, type Cat } from './pages';
import { FavButton } from './favs';
import { PayIcon, usePayMethods, usePayMethodAll, instrOf, nameOf, feeText, kindLabel } from './payMethods';
import { useViewportWidth } from '../lib/useViewportWidth';
const PROOF_RE = /\[\[proof:(\/api\/uploads\/[A-Za-z0-9._-]+)\]\]/;
const PROOF_CODES = ['vodafone_cash', 'instapay', 'bank_transfer'];
const splitProof = (n?: string | null) => { const m = PROOF_RE.exec(n ?? ''); return { text: (n ?? '').replace(PROOF_RE, '').trim(), proof: m ? m[1] : '' }; };
const ProofImg = ({ url, label }: { url: string; label: string }) => <div style={{ marginTop: 6 }}><b>{label}</b><br /><a href={url} target="_blank" rel="noreferrer"><img alt={label} src={url} style={{ maxWidth: 220, maxHeight: 260, borderRadius: 10, border: '1px solid #D5DCE6', marginTop: 4 }} /></a></div>;

const useLang = (): Lang => (useParams().lang === 'en' ? 'en' : 'ar');
const wrap: React.CSSProperties = { maxWidth: 1280, margin: '0 auto', padding: '0 16px' };
const card: React.CSSProperties = { background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 18 };
const btnO: React.CSSProperties = { background: ORANGE, color: '#fff', border: 0, borderRadius: 12, padding: '13px 22px', fontWeight: 800, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', textAlign: 'center', display: 'inline-block' };
const btnW: React.CSSProperties = { ...btnO, background: '#fff', color: NAVY, border: `1.5px solid ${NAVY}` };
const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '12px 13px', border: '1px solid #D5DCE6', borderRadius: 10, fontSize: 15, fontFamily: 'inherit', background: '#fff' };

/* ---------- toast + add to cart ---------- */
export function toast(msg: string, to?: { label: string; href: string }) { window.dispatchEvent(new CustomEvent('exeu-toast', { detail: { msg, to } })); }
export function Toaster() {
  const [t, setT] = useState<{ msg: string; to?: { label: string; href: string } } | null>(null);
  useEffect(() => {
    let h: ReturnType<typeof setTimeout>;
    const on = (e: Event) => { setT((e as CustomEvent).detail); clearTimeout(h); h = setTimeout(() => setT(null), 3200); };
    window.addEventListener('exeu-toast', on); return () => { window.removeEventListener('exeu-toast', on); clearTimeout(h); };
  }, []);
  if (!t) return null;
  return <div role="status" style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 84, zIndex: 2000, background: NAVY, color: '#fff', padding: '11px 18px', borderRadius: 14, boxShadow: '0 8px 28px rgba(0,0,0,.28)', fontFamily: 'Cairo, Inter, sans-serif', fontSize: 14.5, fontWeight: 700, display: 'flex', gap: 14, alignItems: 'center', maxWidth: '92vw' }}>
    <span>✓ {t.msg}</span>{t.to && <a href={t.to.href} style={{ color: '#FFD27A', textDecoration: 'underline' }}>{t.to.label}</a>}</div>;
}
export async function addToCart(pid: number, qty: number, lang: Lang, nav: (to: string) => void) {
  const en = lang === 'en';
  if (!(await ensureGuest())) { toast(en ? 'Could not start your cart. Try again.' : 'تعذّر بدء السلة، حاول مرة أخرى.'); return false; }
  try {
    await api('/buyer/cart', { method: 'POST', body: { productId: pid, quantity: qty } });
    const c = await api<{ items: unknown[] }>('/buyer/cart').catch(() => null);
    window.dispatchEvent(new CustomEvent('exeu-cart', { detail: c?.items.length ?? 0 }));
    toast(en ? `Added to cart${c ? ` (${c.items.length} in cart)` : ''}` : `تمت الإضافة للسلة${c ? ` (${c.items.length} في السلة)` : ''}`, { label: en ? 'View cart' : 'عرض السلة', href: `/${lang}/shopping-cart` });
    return true;
  } catch (e) { const m = String((e as Error).message || ''); toast(m && !/^\d+$/.test(m) ? m : en ? 'Could not add to cart.' : 'تعذّرت الإضافة للسلة.'); void nav; return false; }
}

/* ---------- Product page ---------- */
interface Detail { images?: string[]; oldPrice?: number | null; options?: { sample?: boolean; attrs?: { type: string; nameAr: string; nameEn: string; values: string[] }[] } | null; product: Prod & { currency?: string }; descriptionEn: string; descriptionAr: string; category?: { id: number; slug?: string; nameEn?: string; nameAr?: string }; supplier?: { id: number; companyNameEn: string; companyNameAr: string; verified?: boolean; country?: string; city?: string; yearsInBusiness?: number } }
interface Rev { count: number; average: number; dist: number[]; items: { id: number; authorName: string; rating: number; title: string; body: string; createdAt: string }[] }
const Stars = ({ n, size = 16 }: { n: number; size?: number }) => <span aria-label={`${n}/5`} style={{ color: '#E3BC5B', fontSize: size, letterSpacing: 1 }}>{[1, 2, 3, 4, 5].map((i) => (i <= Math.round(n) ? '★' : '☆'))}</span>;

export function ProductPage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const nav = useNavigate(); const [sp] = useSearchParams(); const w = useViewportWidth(); const mob = w < 820;
  const [id, setId] = useState(Number(sp.get('id')) || 0);
  const [d, setD] = useState<Detail | null>(null);
  const [rev, setRev] = useState<Rev | null>(null);
  const [rel, setRel] = useState<Prod[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [sel, setSel] = useState<Record<number, number>>({}); const [ship, setShip] = useState(0);
  const [tab, setTab] = useState<'details' | 'specs' | 'reviews'>('details');
  const [rf, setRf] = useState({ rating: 0, title: '', body: '' }); const [rmsg, setRmsg] = useState('');
  useEffect(() => {
    let pid = id;
    const go = async () => {
      if (!pid) { const l = await api<{ items: Prod[] }>('/products?pageSize=1').catch(() => ({ items: [] as Prod[] })); pid = l.items[0]?.id ?? 0; setId(pid); }
      if (!pid) return;
      api<Detail>(`/products/${pid}`).then((r) => { setD(r); setQty(1); setImg(0); window.scrollTo(0, 0); }).catch(() => setD(null));
      api<Rev>(`/products/${pid}/reviews`).then(setRev).catch(() => undefined);
      api<Prod[]>(`/products/${pid}/related`).then(setRel).catch(() => undefined);
    };
    void go(); api<Cat[]>('/categories').then(setCats).catch(() => undefined);
  }, [id]);
  useEffect(() => { const n = Number(sp.get('id')); if (n && n !== id) setId(n); }, [sp]);
  const p = d?.product;
  const catSlug = cats.find((c) => c.id === p?.categoryId)?.slug ?? CATEGORIES[0].slug;
  const catImg = CATEGORIES.find((c) => c.slug === catSlug)?.img ?? 'materials';
  const gallery = useMemo(() => {
    if (d?.images && d.images.length > 1) return d.images;
    const first = p?.imageUrl || catSrc(catImg);
    const others = CATEGORIES.filter((c) => c.img !== catImg).slice(0, 4).map((c) => catSrc(c.img));
    return [first, catSrc(catImg), ...others].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
  }, [p?.imageUrl, catImg, d?.images]);
  if (!p) return <SiteShell lang={lang}><div style={{ ...wrap, padding: 60, color: MUTED }}>{t('جارٍ تحميل المنتج…', 'Loading product…')}</div></SiteShell>;
  const moq = 1; // no minimum order quantity
  const tiers = [
    { from: moq, to: moq * 5 - 1, price: p.priceMax },
    { from: moq * 5, to: moq * 20 - 1, price: (p.priceMin + p.priceMax) / 2 },
    { from: moq * 20, to: 0, price: p.priceMin },
  ];
  const unit = qty >= tiers[2].from ? tiers[2].price : qty >= tiers[1].from ? tiers[1].price : tiers[0].price;
  const SW: Record<string, string> = { 'أبيض': '#FFFFFF', white: '#FFFFFF', 'أسود': '#222222', black: '#222222', 'أحمر': '#D32F2F', red: '#D32F2F', 'أزرق': '#1C5BB5', blue: '#1C5BB5', 'أخضر': '#2E8B57', green: '#2E8B57', 'أصفر': '#F2C230', yellow: '#F2C230', 'رمادي': '#8A8F98', gray: '#8A8F98', grey: '#8A8F98', 'بني': '#7B4B2A', brown: '#7B4B2A', 'برتقالي': '#C0922B', orange: '#C0922B', 'وردي': '#F4A6C0', pink: '#F4A6C0', 'بنفسجي': '#7B4BA6', purple: '#7B4BA6', 'طبيعي': '#E8D9BE', natural: '#E8D9BE', 'بيج': '#E8D9BE', beige: '#E8D9BE' };
  const opt = d?.options;
  type Attr = { name: string; vals: [string, string | null][] };
  const attrs: Attr[] = !opt ? [] : opt.sample
    ? [{ name: t('اللون', 'Color'), vals: [[t('طبيعي', 'Natural'), '#E8D9BE'], [t('أبيض', 'White'), '#FFFFFF'], [t('أزرق', 'Blue'), '#1C5BB5'], [t('أسود', 'Black'), '#222']] }, { name: t('التغليف', 'Packing'), vals: [[t('تغليف قياسي', 'Standard packing'), null], [t('تغليف بعلامتك', 'Custom-branded packing'), null]] }]
    : (opt.attrs ?? []).map((x) => ({ name: en ? x.nameEn : x.nameAr, vals: x.values.map((n) => [n, x.type === 'colors' ? (SW[n.trim().toLowerCase()] ?? '#C9D0DA') : null] as [string, string | null]) }));
  const pick = (i: number) => Math.min(sel[i] ?? 0, Math.max(0, (attrs[i]?.vals.length ?? 1) - 1));
  const ships = [[t('شحن عادي', 'Normal shipping'), t('10-20 يومًا', '10-20 days'), 0.04], [t('شحن سريع', 'Fast shipping'), t('3-5 أيام', '3-5 days'), 0.15]] as [string, string, number][];
  const shipCost = unit * qty * ships[ship][2];
  const title = en ? p.titleEn : p.titleAr; const desc = en ? d.descriptionEn : d.descriptionAr;
  const sup = d.supplier; const supName = en ? sup?.companyNameEn ?? p.supplierNameEn : sup?.companyNameAr ?? p.supplierNameAr;
  const opts = `${attrs.map((x, i) => `${x.name}: ${x.vals[pick(i)][0]}; `).join('')}${t('الشحن', 'Shipping')}: ${ships[ship][0]}`;
  const buyNow = async () => { if (!(await ensureGuest())) { toast(t('تعذّر بدء الشراء، حاول مرة أخرى.', 'Could not start checkout. Try again.')); return; } nav(`/${lang}/checkout?buy=${p.id}&qty=${qty}&opts=${encodeURIComponent(opts)}`); };
  const specs: [string, string][] = [
    [t('الفئة', 'Category'), en ? (CATEGORIES.find((c) => c.slug === catSlug)?.en ?? '') : (CATEGORIES.find((c) => c.slug === catSlug)?.ar ?? '')],
    [t('بلد المنشأ', 'Place of origin'), t('مصر', 'Egypt')],
    [t('وقت التجهيز', 'Lead time'), t('7-15 يومًا حسب الكمية', '7-15 days depending on quantity')], [t('ضمان التجارة', 'Trade Assurance'), t('مشمول', 'Included')],
    [t('التخصيص', 'Customization'), t('متاح (الشعار والتغليف)', 'Available (logo, packaging)')], [t('العينات', 'Samples'), t('متاحة عند الطلب', 'Available on request')],
  ];
  const submitReview = async () => {
    setRmsg('');
    if (!getSession()) { setRmsg(t('سجّل الدخول لكتابة تقييم.', 'Sign in to write a review.')); return; }
    if (!rf.rating) { setRmsg(t('اختر عدد النجوم.', 'Choose a star rating.')); return; }
    try { await api('/buyer/reviews', { method: 'POST', body: { productId: p.id, rating: rf.rating, title: rf.title, body: rf.body } }); setRf({ rating: 0, title: '', body: '' }); setRmsg(t('شكرًا! تقييمك قيد المراجعة وسيظهر بعد موافقة الإدارة.', 'Thanks! Your review is awaiting admin approval and will appear once approved.')); }
    catch (e) { setRmsg(String((e as Error).message || t('تعذّر الإرسال.', 'Could not submit.'))); }
  };
  const tabB = (k: typeof tab, a: string) => <button key={k} onClick={() => setTab(k)} style={{ border: 0, background: 'none', padding: '12px 4px', fontFamily: 'inherit', fontWeight: 800, fontSize: 15, color: tab === k ? ORANGE : INK, borderBottom: `3px solid ${tab === k ? ORANGE : 'transparent'}`, cursor: 'pointer' }}>{a}</button>;
  const chip = (on: boolean): React.CSSProperties => ({ padding: '8px 14px', borderRadius: 10, border: `1.5px solid ${on ? ORANGE : '#D5DCE6'}`, background: on ? '#FBF3DC' : '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, color: INK });
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, paddingTop: 18, paddingBottom: 40 }}>
        <div style={{ fontSize: 13, color: MUTED, marginBottom: 12 }}><Link to={`/${lang}/home`} style={{ color: MUTED }}>{t('الرئيسية', 'Home')}</Link> › <Link to={`/${lang}/category/${catSlug}`} style={{ color: MUTED }}>{en ? CATEGORIES.find((c) => c.slug === catSlug)?.en : CATEGORIES.find((c) => c.slug === catSlug)?.ar}</Link></div>
        <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '1.05fr 1.2fr', gap: 22, alignItems: 'start' }}>
          {/* gallery */}
          <div style={{ display: 'flex', flexDirection: mob ? 'column-reverse' : 'row', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: mob ? 'row' : 'column', gap: 8, overflowX: 'auto' }}>
              {gallery.map((g, i) => <button key={g} onClick={() => setImg(i)} aria-label={`image ${i + 1}`} style={{ border: `2px solid ${i === img ? ORANGE : LINE}`, borderRadius: 10, padding: 0, width: 64, height: 64, flex: '0 0 auto', overflow: 'hidden', cursor: 'pointer', background: BG }}><img alt="" src={g} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></button>)}
            </div>
            <div style={{ flex: 1, borderRadius: 16, overflow: 'hidden', background: BG, border: `1px solid ${LINE}`, aspectRatio: '1 / 1' }}><img alt={title} src={gallery[img]} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></div>
          </div>
          {/* info */}
          <div>
            <h1 style={{ margin: '0 0 8px', fontSize: mob ? 22 : 26, color: INK, lineHeight: 1.4 }}>{title}</h1>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, color: MUTED, flexWrap: 'wrap' }}>
              <Stars n={rev?.average ?? 0} /> <b style={{ color: INK }}>{rev?.average || '–'}</b><a href="#reviews" onClick={() => setTab('reviews')} style={{ color: MUTED }}>({rev?.count ?? 0} {t('تقييم', 'reviews')})</a><span>· {p.sold} {t('مبيعات', 'sold')}</span>
            </div>
            <div style={{ ...card, marginTop: 14, background: '#FFF7F1', borderColor: '#F7D9C6' }}>
              {d?.oldPrice && d.oldPrice > p.priceMax && <div style={{ textAlign: 'center', marginBottom: 6, fontSize: 15 }}><span style={{ color: MUTED }}>{t('السعر قبل الخصم', 'Price before discount')}: </span><s style={{ color: MUTED, fontWeight: 700 }}>{egp(d.oldPrice, lang)}</s> <span style={{ background: '#16A34A', color: '#fff', borderRadius: 8, padding: '2px 8px', fontSize: 13, fontWeight: 800 }}>{t('خصم', 'Save')} {Math.round((1 - p.priceMax / d.oldPrice) * 100)}%</span></div>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {tiers.map((tr, i) => <div key={i} style={{ textAlign: 'center', padding: 6, borderInlineEnd: i < 2 ? `1px solid #F0D9C9` : 0, opacity: unit === tr.price ? 1 : .75 }}>
                  <div style={{ fontSize: 12.5, color: MUTED }}>{tr.to ? `${tr.from} - ${tr.to}` : `≥ ${tr.from}`} {p.moqUnit}</div>
                  <div style={{ fontWeight: 800, color: ORANGE, fontSize: mob ? 16 : 20 }}>{egp(tr.price, lang)}</div></div>)}
              </div>
              <div style={{ fontSize: 12, color: MUTED, marginTop: 6 }}>{t('أسعار الشرائح تقديرية تُحسب من نطاق سعر المورد.', 'Tier prices are estimates derived from the supplier price range.')}</div>
            </div>
            {attrs.map((x, i) => <div key={i} style={{ marginTop: 14 }}><b>{x.name}:</b> {x.vals[pick(i)][0]}
              <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>{x.vals.map(([n, c], k) => <button key={n} onClick={() => setSel((v) => ({ ...v, [i]: k }))} style={{ ...chip(k === pick(i)), display: 'flex', gap: 8, alignItems: 'center' }}>{c && <span style={{ width: 16, height: 16, borderRadius: 99, background: c, border: '1px solid #ccc' }} />}{n}</button>)}</div></div>)}
            <div style={{ marginTop: 12 }}><b>{t('الكمية', 'Quantity')}</b>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                <button aria-label="-" onClick={() => setQty(Math.max(1, qty - 1))} style={{ ...chip(false), width: 42 }}>−</button>
                <input aria-label="quantity" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value)) || 1))} style={{ ...inp, width: 110, textAlign: 'center' }} />
                <button aria-label="+" onClick={() => setQty(qty + 1)} style={{ ...chip(false), width: 42 }}>+</button>
                <span style={{ color: MUTED }}>{p.moqUnit}</span></div></div>
            <div style={{ marginTop: 12 }}><b>{t('الشحن', 'Shipping')}</b>
              <div style={{ display: 'grid', gap: 8, marginTop: 6 }}>{ships.map(([n, days], i) => <label key={n} style={{ ...chip(i === ship), display: 'flex', justifyContent: 'space-between', gap: 10 }}><span><input type="radio" name="ship" checked={i === ship} onChange={() => setShip(i)} /> {n} · {days}</span><span style={{ color: MUTED }}>≈ {egp(unit * qty * ships[i][2], lang)}</span></label>)}</div></div>
            <div style={{ ...card, marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ color: MUTED }}>{t('الإجمالي التقديري', 'Estimated total')} ({qty} × {egp(unit, lang)})</span><b style={{ fontSize: 22, color: INK }}>{egp(unit * qty, lang)}</b>
              <span style={{ width: '100%', fontSize: 12.5, color: MUTED }}>{t('الشحن التقديري', 'Estimated shipping')}: {egp(shipCost, lang)} · {t('الدفع محمي بضمان التجارة', 'Payment protected by Trade Assurance')}</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr 1fr' : 'repeat(4, auto)', gap: 10, marginTop: 14 }}>
              <button onClick={buyNow} style={btnO}>{t('الشراء المباشر', 'Buy now')}</button>
              <button onClick={() => addToCart(p.id, qty, lang, nav)} style={btnW}>{t('أضف للسلة', 'Add to cart')}</button>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, ...btnW, padding: '6px 14px' }}><FavButton p={p} lang={lang} floating={false} size={36} /><span style={{ fontWeight: 700 }}>{t('المفضلة', 'Favorite')}</span></span>
              <Link to={`/${lang}/rfq?title=${encodeURIComponent(title)}&quantity=${qty}&details=${encodeURIComponent(opts)}`} style={{ ...btnW, borderColor: ORANGE, color: ORANGE }}>{t('اطلب عرض سعر', 'Request quote')}</Link>
              <Link to={`/${lang}/buyer-messages`} style={btnW} onClick={async (e) => { if (!getSession() || !sup) return; e.preventDefault(); const body = window.prompt(t('اكتب رسالتك للمورد:', 'Write your message to the supplier:')); if (!body?.trim()) return; try { await api('/buyer/messages', { method: 'POST', body: { supplierId: sup.id, body: body.trim() } }); toast(t('تم إرسال رسالتك للمورد.', 'Message sent to the supplier.'), { label: t('الرسائل', 'Messages'), href: `/${lang}/buyer-messages` }); } catch { toast(t('تعذّر الإرسال.', 'Could not send.')); } }}>{t('تواصل مع المورد', 'Contact supplier')}</Link>
            </div>
            {/* supplier */}
            <div style={{ ...card, marginTop: 14, display: 'flex', gap: 14, alignItems: 'center' }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: '#E4EEF8', display: 'grid', placeItems: 'center', fontWeight: 800, color: NAVY, fontSize: 20 }}>{supName.charAt(0)}</div>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 800 }}>{supName}</div><div style={{ fontSize: 13, color: MUTED }}>{p.verified && <span style={{ color: '#16A34A', fontWeight: 700 }}>✓ {t('موثّق', 'Verified')} · </span>}{[sup?.city, sup?.country].filter(Boolean).join(', ') || t('مصر', 'Egypt')}</div></div>
              <Link to={`/${lang}/supplier-storefront${sup ? `?id=${sup.id}` : ''}`} style={{ ...btnW, padding: '9px 14px', fontSize: 13.5 }}>{t('زيارة المتجر', 'Visit store')}</Link>
            </div>
          </div>
        </div>
        {/* tabs */}
        <div id="reviews" style={{ marginTop: 28, borderBottom: `1px solid ${LINE}`, display: 'flex', gap: 24 }}>{tabB('details', t('التفاصيل', 'Details'))}{tabB('specs', t('المواصفات', 'Specifications'))}</div>
        <div style={{ paddingTop: 18 }}>
          {tab === 'details' && <div style={{ ...card, lineHeight: 1.9, color: '#2B3A52' }}>{desc || t('لا يوجد وصف.', 'No description.')}<ul style={{ marginTop: 10, paddingInlineStart: 20 }}><li>{t('مصنع مصري موثّق ومراجَع ميدانيًا.', 'Verified Egyptian factory, audited on site.')}</li><li>{t('إمكانية التخصيص: الشعار والتغليف.', 'Customization: logo and packaging.')}</li><li>{t('دفع محمي بضمان التجارة حتى الاستلام.', 'Payment protected by Trade Assurance until delivery.')}</li></ul></div>}
          {tab === 'specs' && <div style={{ ...card, padding: 0, overflow: 'hidden' }}>{specs.map(([k, v], i) => <div key={k} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', padding: '12px 16px', background: i % 2 ? '#fff' : BG, gap: 10 }}><b>{k}</b><span>{v}</span></div>)}</div>}
          <h2 id="reviews-sec" style={{ fontSize: 22, color: INK, margin: '26px 0 12px' }}>{t('التقييمات والمراجعات', 'Ratings & reviews')} ({rev?.count ?? 0})</h2>
          <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '280px 1fr', gap: 18, alignItems: 'start' }}>
            <div style={card}><div style={{ fontSize: 40, fontWeight: 800 }}>{rev?.average || '–'}</div><Stars n={rev?.average ?? 0} size={20} /><div style={{ color: MUTED, fontSize: 13, marginBottom: 8 }}>{rev?.count ?? 0} {t('تقييم', 'reviews')}</div>
              {[5, 4, 3, 2, 1].map((n) => { const c = rev?.dist[n - 1] ?? 0; const pct = rev?.count ? (c / rev.count) * 100 : 0; return <div key={n} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, margin: '4px 0' }}><span style={{ width: 14 }}>{n}</span><div style={{ flex: 1, height: 8, background: '#EEF1F5', borderRadius: 8 }}><div style={{ width: `${pct}%`, height: 8, background: '#E3BC5B', borderRadius: 8 }} /></div><span style={{ width: 22, color: MUTED }}>{c}</span></div>; })}</div>
            <div style={{ display: 'grid', gap: 12 }}>
              {(rev?.items ?? []).map((r) => <div key={r.id} style={card}><div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap' }}><b>{r.authorName}</b><span style={{ color: MUTED, fontSize: 12.5 }}>{new Date(r.createdAt).toLocaleDateString(en ? 'en-GB' : 'ar-EG')}</span></div><Stars n={r.rating} />{r.title && <div style={{ fontWeight: 800, marginTop: 4 }}>{r.title}</div>}<div style={{ marginTop: 4, lineHeight: 1.8 }}>{r.body}</div></div>)}
              {!rev?.items.length && <div style={{ ...card, color: MUTED }}>{t('لا توجد تقييمات بعد. كن أول من يقيّم هذا المنتج.', 'No reviews yet. Be the first to review this product.')}</div>}
              <div style={card}><b>{t('اكتب تقييمًا', 'Write a review')}</b>
                <div style={{ margin: '8px 0' }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} stars`} onClick={() => setRf({ ...rf, rating: n })} style={{ border: 0, background: 'none', fontSize: 30, cursor: 'pointer', padding: '0 3px', color: n <= rf.rating ? '#E3BC5B' : '#D5DBE5', fontFamily: 'Arial, sans-serif', lineHeight: 1 }}>★</button>)}</div>
                <input style={{ ...inp, marginBottom: 8 }} placeholder={t('عنوان التقييم (اختياري)', 'Review title (optional)')} value={rf.title} onChange={(e) => setRf({ ...rf, title: e.target.value })} />
                <textarea style={{ ...inp, minHeight: 90 }} placeholder={t('اكتب تجربتك مع المنتج والمورد', 'Share your experience with the product and supplier')} value={rf.body} onChange={(e) => setRf({ ...rf, body: e.target.value })} />
                {rmsg && <div style={{ margin: '8px 0', color: rmsg.startsWith(t('شكرًا', 'Thanks')) ? '#15803D' : '#B91C1C', fontSize: 14 }}>{rmsg}</div>}
                <button onClick={submitReview} style={{ ...btnO, marginTop: 8 }}>{t('إرسال التقييم', 'Submit review')}</button></div>
            </div></div>
        </div>
        {/* related */}
        {rel.length > 0 && <div style={{ marginTop: 30 }}><style>{'@keyframes relSlide{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}@media (prefers-reduced-motion:reduce){.rel-ln i{animation:none!important}}'}</style><h2 style={{ fontSize: 22, color: INK, margin: '0 0 12px' }}>{t('منتجات ذات صلة', 'Related products')}</h2><div className="rel-ln" style={{ position: 'relative', height: 4, width: 120, borderRadius: 4, background: '#F1E3BD', overflow: 'hidden', margin: '-4px 0 16px' }}><i style={{ position: 'absolute', top: 0, insetInlineStart: 0, height: 4, width: 44, borderRadius: 4, background: 'linear-gradient(90deg,#C0922B,#E3BC5B)', animation: 'relSlide 2s ease-in-out infinite' }} /></div>
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8, scrollSnapType: 'x proximity' }}>{rel.map((r) => <div key={r.id} style={{ flex: `0 0 ${mob ? 200 : 230}px`, scrollSnapAlign: 'start' }}><ProductCard p={r} lang={lang} cats={cats} /></div>)}</div></div>}
      </div>
    </SiteShell>
  );
}

/* ---------- Checkout ---------- */
interface CartRes { items: { id: number; quantity: number; product: Prod }[]; total: number }
export function CheckoutPage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const nav = useNavigate(); const [sp] = useSearchParams(); const w = useViewportWidth(); const mob = w < 820;
  const buy = Number(sp.get('buy')) || 0; const bqty = Number(sp.get('qty')) || 0; const opts = sp.get('opts') ?? '';
  const [lines, setLines] = useState<{ p: Prod; q: number }[] | null>(null);
  const me = getSession()?.user; const payList = usePayMethods();
  const [proof, setProof] = useState(''); const [proofBusy, setProofBusy] = useState(false); const [proofErr, setProofErr] = useState('');
  const [f, setF] = useState({ fullName: me?.fullName ?? '', phone: '', email: me?.email ?? '', address: '', note: '', payment: 'cod', coords: '' });
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [err, setErr] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [top, setTop] = useState('');
  useEffect(() => {
    if (!getSession()) { ensureGuest().then((ok) => { if (ok) window.location.reload(); else setLines([]); }); return; }
    if (buy) api<{ product: Prod }>(`/products/${buy}`).then((r) => setLines([{ p: r.product, q: Math.max(bqty, 1) }])).catch(() => setLines([]));
    else api<CartRes>('/buyer/cart').then((c) => setLines(c.items.map((i) => ({ p: i.product, q: i.quantity })))).catch(() => setLines([]));
  }, [buy, bqty]);
  useEffect(() => { if (payList && payList.length && !payList.some((m) => m.code === f.payment)) setF((v) => ({ ...v, payment: payList[0].code })); }, [payList]); // eslint-disable-line
  const set = (k: string) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const useMyLoc = () => {
    if (!navigator.geolocation) { setTop(t('المتصفح لا يدعم تحديد الموقع.', 'This browser does not support location.')); return; }
    navigator.geolocation.getCurrentPosition((pos) => { const l = { lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) }; setLoc(l); setF((v) => ({ ...v, coords: `${l.lat}, ${l.lng}` })); }, () => setTop(t('تعذّر الحصول على موقعك. اسمح بالوصول للموقع أو الصق الإحداثيات.', 'Could not get your location. Allow location access or paste coordinates.')), { timeout: 8000 });
  };
  const applyCoords = (s: string) => { setF((v) => ({ ...v, coords: s })); const m = s.match(/(-?\d{1,3}\.\d+)\s*[,،\s]\s*(-?\d{1,3}\.\d+)/); setLoc(m ? { lat: +m[1], lng: +m[2] } : null); };
  if (!getSession()) return <SiteShell lang={lang}><div style={{ ...wrap, padding: 50, textAlign: 'center' }}><p>{t('جاري تجهيز الطلب...', 'Preparing your order...')}</p></div></SiteShell>;
  const total = (lines ?? []).reduce((a, l) => a + l.p.priceMin * l.q, 0);
  const [cpCode, setCpCode] = useState(''); const [cp, setCp] = useState<{ code: string; discount: number } | null>(null); const [cpMsg, setCpMsg] = useState('');
  const applyCp = () => { setCpMsg(''); api<{ code: string; discount: number }>('/buyer/coupon/check', { method: 'POST', body: { code: cpCode, subtotal: total } }).then((r) => { setCp(r); setCpMsg(''); }).catch((x) => { setCp(null); setCpMsg(String((x as Error).message || '')); }); };
  const submit = async () => {
    const e: Record<string, string> = {};
    if (f.fullName.trim().length < 2) e.fullName = t('اكتب الاسم الكامل', 'Enter your full name');
    if (f.phone.replace(/\D/g, '').length < 7) e.phone = t('اكتب رقم هاتف صحيح', 'Enter a valid phone number');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = t('اكتب بريدًا إلكترونيًا صحيحًا', 'Enter a valid email');
    if (f.address.trim().length < 6) e.address = t('اكتب العنوان بالكامل', 'Enter the full address');
    setErr(e); if (Object.keys(e).length) { setTop(t('راجع الحقول المطلوبة.', 'Please check the highlighted fields.')); return; }
    if (PROOF_CODES.includes(f.payment) && !proof) { setTop(t('ارفع صورة التحويل أولًا.', 'Please upload the transfer screenshot first.')); setProofErr(t('صورة التحويل مطلوبة.', 'Transfer screenshot is required.')); return; }
    setBusy(true); setTop('');
    const info = { fullName: f.fullName, phone: f.phone, email: f.email, address: f.address, lat: loc?.lat, lng: loc?.lng, note: (f.note + (proof && PROOF_CODES.includes(f.payment) ? `\n[[proof:${proof}]]` : '')).trim(), payment: f.payment, options: opts };
    try {
      const r = buy ? await api<{ orders: { id: number }[] }>('/buyer/buy-now', { method: 'POST', body: { productId: buy, quantity: lines![0].q, info, coupon: cp?.code } }) : await api<{ orders: { id: number }[] }>('/buyer/checkout', { method: 'POST', body: { info, coupon: cp?.code } });
      nav(`/${lang}/order-complete?ids=${r.orders.map((o) => o.id).join(',')}`);
    } catch (x) { setTop(String((x as Error).message || t('تعذّر إتمام الطلب.', 'Could not place the order.'))); } finally { setBusy(false); }
  };
  const fld = (k: keyof typeof f, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label style={{ display: 'block' }}><span style={{ fontWeight: 700, fontSize: 14 }}>{label} *</span><input {...extra} value={f[k]} onChange={set(k)} style={{ ...inp, marginTop: 5, borderColor: err[k] ? '#DC2626' : '#D5DCE6' }} />{err[k] && <span style={{ color: '#DC2626', fontSize: 12.5 }}>{err[k]}</span>}</label>;
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, paddingTop: 20, paddingBottom: 40 }}>
        <h1 style={{ color: NAVY, fontSize: 28, margin: '0 0 14px' }}>{t('إتمام الطلب', 'Checkout')}</h1>
        {top && <div role="alert" style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 14px', borderRadius: 10, marginBottom: 12 }}>{top}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '1.5fr 1fr', gap: 18, alignItems: 'start' }}>
          <div style={{ ...card, display: 'grid', gap: 12 }}>
            <b style={{ fontSize: 17 }}>{t('بيانات التوصيل', 'Delivery details')}</b>
            {fld('fullName', t('الاسم الكامل', 'Full name'))}
            <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '1fr 1fr', gap: 12 }}>{fld('phone', t('رقم الهاتف', 'Phone'), { type: 'tel', inputMode: 'tel', dir: 'ltr' })}{fld('email', t('البريد الإلكتروني', 'Email'), { type: 'email', dir: 'ltr' })}</div>
            {fld('address', t('العنوان بالكامل', 'Full address'))}
            <div><span style={{ fontWeight: 700, fontSize: 14 }}>{t('الموقع على الخريطة', 'Location on map')}</span>
              <div style={{ display: 'flex', gap: 8, margin: '6px 0', flexWrap: 'wrap' }}>
                <button type="button" onClick={useMyLoc} style={{ ...btnW, padding: '9px 14px', fontSize: 14 }}>📍 {t('استخدم موقعي الحالي', 'Use my current location')}</button>
                <a href="https://www.openstreetmap.org" target="_blank" rel="noreferrer" style={{ ...btnW, padding: '9px 14px', fontSize: 14 }}>🗺️ {t('اختر من الخريطة', 'Pick on map')}</a></div>
              <input dir="ltr" placeholder={t('الصق الإحداثيات (مثال: 31.0409, 31.3785)', 'Paste coordinates (e.g. 31.0409, 31.3785)')} value={f.coords} onChange={(e) => applyCoords(e.target.value)} style={inp} />
              {loc && <iframe title="map" style={{ width: '100%', height: 190, border: `1px solid ${LINE}`, borderRadius: 12, marginTop: 8 }} src={`https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng - 0.01}%2C${loc.lat - 0.007}%2C${loc.lng + 0.01}%2C${loc.lat + 0.007}&layer=mapnik&marker=${loc.lat}%2C${loc.lng}`} />}
              <div style={{ fontSize: 12.5, color: MUTED, marginTop: 4 }}>{t('افتح الخريطة، اضغط مطولًا على موقعك، وانسخ الإحداثيات هنا.', 'Open the map, right-click your spot, copy the coordinates and paste them here.')}</div></div>
            <label><span style={{ fontWeight: 700, fontSize: 14 }}>{t('اترك ملاحظتك', 'Leave your note')}</span><textarea value={f.note} onChange={set('note')} style={{ ...inp, marginTop: 5, minHeight: 80 }} placeholder={t('أي تعليمات للتسليم أو للمورد', 'Any delivery or supplier instructions')} /></label>
            <b style={{ fontSize: 17, marginTop: 6 }}>{t('طريقة الدفع', 'Payment method')}</b>
            {(payList ?? []).map((m) => <label key={m.code} style={{ border: `1.5px solid ${f.payment === m.code ? ORANGE : '#D5DCE6'}`, background: f.payment === m.code ? '#FBF3DC' : '#fff', borderRadius: 12, padding: '11px 14px', display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer' }}><input type="radio" name="pay" checked={f.payment === m.code} onChange={() => setF({ ...f, payment: m.code })} /><PayIcon k={m.icon} size={26} color={f.payment === m.code ? ORANGE : NAVY} /><span style={{ minWidth: 0 }}><b>{nameOf(m, en)}</b>{feeText(m, en) && <span style={{ color: ORANGE, fontSize: 12.5, marginInlineStart: 8 }}>{feeText(m, en)}</span>}<br /><span style={{ fontSize: 12.5, color: MUTED }}>{instrOf(m, en)}</span></span></label>)}
            {PROOF_CODES.includes(f.payment) && <div style={{ border: `1.5px dashed ${proofErr ? '#C0392B' : '#D9B45B'}`, borderRadius: 12, padding: 12, background: '#FFFBF1' }}>
              <b style={{ fontSize: 14 }}>{t('ارفع صورة التحويل (سكرين)', 'Upload the transfer screenshot')} *</b>
              <input type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'block', marginTop: 8, fontSize: 13 }} onChange={async (e) => {
                const file = e.target.files?.[0]; if (!file) return; setProofErr(''); setProofBusy(true); setProof('');
                try { const fd = new FormData(); fd.append('file', file); const res = await fetch('/api/buyer/payment-proof', { method: 'POST', headers: { Authorization: `Bearer ${getSession()?.token ?? ''}` }, body: fd }); const j = await res.json().catch(() => ({})) as { url?: string; error?: string }; if (res.ok && j.url) setProof(j.url); else setProofErr(j.error || t('فشل رفع الصورة.', 'Image upload failed.')); } catch { setProofErr(t('فشل رفع الصورة.', 'Image upload failed.')); }
                setProofBusy(false); e.target.value = ''; }} />
              {proofBusy && <div style={{ fontSize: 13, color: MUTED, marginTop: 6 }}>{t('جاري الرفع...', 'Uploading...')}</div>}
              {proof && <ProofImg url={proof} label={t('تم رفع الصورة', 'Screenshot uploaded')} />}
              {proofErr && <div role="alert" style={{ color: '#C0392B', fontSize: 13, marginTop: 6 }}>{proofErr}</div>}
            </div>}
          </div>
          <div style={{ ...card, position: mob ? 'static' : 'sticky', top: 150 }}>
            <b style={{ fontSize: 17 }}>{t('ملخص الطلب', 'Order summary')}</b>
            {lines === null && <div style={{ color: MUTED, padding: 10 }}>…</div>}
            {lines?.length === 0 && <div style={{ color: MUTED, padding: 10 }}>{t('السلة فارغة.', 'Your cart is empty.')} <Link to={`/${lang}/products`}>{t('تصفح المنتجات', 'Browse products')}</Link></div>}
            {(lines ?? []).map((l) => <div key={l.p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{en ? l.p.titleEn : l.p.titleAr} <span style={{ color: MUTED }}>× {l.q}</span></span><b style={{ flexShrink: 0 }}>{egp(l.p.priceMin * l.q, lang)}</b></div>)}
            {opts && <div style={{ fontSize: 12.5, color: MUTED, padding: '8px 0' }}>{opts}</div>}
            <div style={{ padding: '10px 0', borderTop: `1px solid ${LINE}` }}>
              <div style={{ display: 'flex', gap: 8 }}><input aria-label={t('كود الخصم', 'Coupon code')} dir="ltr" placeholder={t('كود الخصم', 'Coupon code')} value={cpCode} onChange={(e) => { setCpCode(e.target.value.toUpperCase()); setCp(null); }} style={{ ...inp, flex: 1, minWidth: 0 }} /><button type="button" onClick={applyCp} disabled={!cpCode.trim() || !lines?.length} style={{ ...btnW, padding: '9px 14px', fontSize: 14 }}>{t('تطبيق', 'Apply')}</button></div>
              {cpMsg && <div role="alert" style={{ color: '#B91C1C', fontSize: 13, marginTop: 5 }}>{cpMsg}</div>}
              {cp && <div style={{ color: '#15803D', fontSize: 13.5, marginTop: 5, fontWeight: 700 }}>{t('تم تطبيق الكود', 'Coupon applied')} {cp.code}: −{egp(cp.discount, lang)}</div>}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', fontSize: 18 }}><b>{t('الإجمالي', 'Total')}</b><b style={{ color: ORANGE }}>{egp(Math.max(0, total - (cp?.discount ?? 0)), lang)}</b></div>
            <button disabled={busy || !lines?.length} onClick={submit} style={{ ...btnO, width: '100%', opacity: busy || !lines?.length ? .6 : 1 }}>{busy ? '…' : t('تأكيد وإرسال الطلب', 'Place order')}</button>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{t('الدفع محاكى في هذه النسخة التجريبية.', 'Payments are simulated in this demo.')}</div>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}

/* ---------- Order completed ---------- */
interface OrderD { id: number; number: string; status: string; total: number; createdAt: string; supplier: string; supplierAr: string; info?: { fullName: string; phone: string; email: string; address: string; note: string; payment: string; options: string }; lines: { titleEn: string; titleAr: string; quantity: number; unitPrice: number }[] }
export function OrderCompletePage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const [sp] = useSearchParams(); const [os, setOs] = useState<OrderD[]>([]); const allPay = usePayMethodAll();
  useEffect(() => { Promise.all((sp.get('ids') ?? '').split(',').filter(Boolean).map((i) => api<OrderD>(`/buyer/orders/${i}`))).then(setOs).catch(() => undefined); }, [sp]);
  const pm = (k?: string) => (allPay ?? []).find((m) => m.code === k);
  const payName = (k?: string) => { const m = pm(k); return m ? nameOf(m, en) : k === 'cod' ? t('الدفع عند الاستلام', 'Cash on delivery') : k === 'escrow' ? t('ضمان الدفع (ضمان التجارة)', 'Secure escrow (Trade Assurance)') : k === 'lc' ? t('خطاب اعتماد', 'Letter of credit') : t('تحويل بنكي', 'Bank transfer'); };
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, maxWidth: 760, paddingTop: 30, paddingBottom: 50 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}><div style={{ width: 70, height: 70, borderRadius: 99, background: '#DCFCE7', color: '#15803D', fontSize: 38, display: 'grid', placeItems: 'center', margin: '0 auto 10px' }}>✓</div>
          <h1 style={{ color: NAVY, margin: 0 }}>{t('تم إتمام الطلب', 'Order completed')}</h1><p style={{ color: MUTED }}>{t('شكرًا لك! أرسلنا طلبك إلى المورد وسنوافيك بالتحديثات.', 'Thank you! Your order was sent to the supplier and we will keep you updated.')}</p></div>
        {os.map((o) => <div key={o.id} style={{ ...card, marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}><div>{t('رقم الطلب', 'Order number')}: <b style={{ color: ORANGE, fontSize: 20 }}>{o.number}</b></div><span style={{ background: '#E4EEF8', borderRadius: 99, padding: '3px 12px', fontWeight: 700, fontSize: 13 }}>{statusLabel(o.status, o.info?.payment, en)}</span></div>
          <div style={{ color: MUTED, fontSize: 13.5, margin: '4px 0 8px' }}>{t('المورد', 'Supplier')}: {en ? o.supplier : o.supplierAr} · {new Date(o.createdAt).toLocaleString(en ? 'en-GB' : 'ar-EG')}</div>
          {o.lines.map((l, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: `1px solid ${LINE}` }}><span>{en ? l.titleEn : l.titleAr} × {l.quantity}</span><b>{egp(l.unitPrice * l.quantity, lang)}</b></div>)}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: `1px solid ${LINE}`, fontSize: 18 }}><b>{t('الإجمالي', 'Total')}</b><b style={{ color: ORANGE }}>{egp(o.total, lang)}</b></div>
          {o.info && <div style={{ background: BG, borderRadius: 12, padding: 12, fontSize: 14, lineHeight: 1.9 }}><b>{o.info.fullName}</b> · {o.info.phone} · {o.info.email}<br />{o.info.address}<br />{t('الدفع', 'Payment')}: {payName(o.info.payment)}{splitProof(o.info.note).text && <><br />{t('ملاحظتك', 'Your note')}: {splitProof(o.info.note).text}</>}{o.info.options && <><br />{o.info.options}</>}{splitProof(o.info.note).proof && <ProofImg url={splitProof(o.info.note).proof} label={t('صورة التحويل', 'Transfer screenshot')} />}</div>}
          {o.info && (() => { const m = pm(o.info.payment); if (!m || m.kind === 'cod' || !instrOf(m, en)) return null; return <div style={{ border: `1.5px solid ${ORANGE}`, background: '#FDF8EA', borderRadius: 12, padding: 12, marginTop: 10, fontSize: 14, lineHeight: 1.9, display: 'flex', gap: 10 }}><PayIcon k={m.icon} size={26} color={ORANGE} /><span><b>{t('الخطوة التالية للدفع', 'Next step to pay')}: {nameOf(m, en)}</b><br />{instrOf(m, en)}<br /><span style={{ color: MUTED, fontSize: 12.5 }}>{t('لا يوجد خصم من الموقع. يتم تأكيد الدفع يدويًا.', 'Nothing is charged on the site. Payment is confirmed manually.')}</span></span></div>; })()}
        </div>)}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}><Link to={`/${lang}/buyer-orders`} style={btnO}>{t('طلباتي', 'My orders')}</Link><Link to={`/${lang}/products`} style={btnW}>{t('متابعة التسوق', 'Continue shopping')}</Link></div>
      </div>
    </SiteShell>
  );
}

/* ---------- Order details + review moderation (dashboards) ---------- */
interface AO { id: number; number: string; status: string; total: number; createdAt: string; buyer: string; supplier?: string; info?: { fullName: string; phone: string; email: string; address: string; lat?: number; lng?: number; note: string; payment: string; options?: string } }
interface AR { id: number; productId: number; productEn: string; productAr: string; authorName: string; rating: number; title: string; body: string; status: string; createdAt: string }
const PAYN: Record<string, [string, string]> = { cod: ['الدفع عند الاستلام', 'Cash on delivery'], escrow: ['ضمان الدفع (Escrow)', 'Secure escrow'], bank: ['تحويل بنكي', 'Bank transfer'], lc: ['اعتماد مستندي', 'Letter of credit'] };
export function statusLabel(st: string, pay: string | undefined, en: boolean) {
  const m: Record<string, [string, string]> = { Pending: ['قيد الانتظار', 'Pending'], Paid: ['مدفوع', 'Paid'], InProduction: ['قيد التصنيع', 'In production'], Shipped: ['تم الشحن', 'Shipped'], Delivered: ['تم التسليم', 'Delivered'], Cancelled: ['ملغي', 'Cancelled'], Disputed: ['متنازع عليه', 'Disputed'] };
  const a = (m[st] ?? [st, st])[en ? 1 : 0]; const pm = pay && PAYN[pay] ? PAYN[pay][en ? 1 : 0] : '';
  return pm ? `${pm} · ${a}` : a;
}
export function OrdersToolsPage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const s = getSession(); const role = s?.user.role; const [tab, setTab] = useState<'orders' | 'reviews'>('orders');
  const [orders, setOrders] = useState<AO[]>([]); const [revs, setRevs] = useState<AR[]>([]); const nav = useNavigate();
  const load = () => {
    if (role === 'Admin') { api<AO[]>('/admin/orders').then(setOrders).catch(() => undefined); api<AR[]>('/admin/reviews').then(setRevs).catch(() => undefined); }
    else if (role === 'Supplier') api<AO[]>('/supplier/orders').then(setOrders).catch(() => undefined);
    else if (role === 'Buyer') api<{ items: (AO & { supplier: string })[] }>('/buyer/orders').then((r) => setOrders(r.items)).catch(() => undefined);
  };
  useEffect(() => { if (!s) { nav(`/${lang}/sign-in`); return; } load(); }, []);
  const mod = async (id: number, a: 'approve' | 'reject') => { await api(`/admin/reviews/${id}/${a}`, { method: 'PUT' }); load(); };
  const pending = revs.filter((r) => r.status === 'Pending').length;
  const tb = (k: typeof tab, a: string) => <button onClick={() => setTab(k)} style={{ ...btnW, padding: '9px 18px', background: tab === k ? NAVY : '#fff', color: tab === k ? '#fff' : NAVY }}>{a}</button>;
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, paddingTop: 22, paddingBottom: 50 }}>
        <h1 style={{ color: NAVY, margin: '0 0 12px' }}>{role === 'Admin' ? t('الطلبات والتقييمات', 'Orders and reviews') : t('تفاصيل الطلبات', 'Order details')}</h1>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>{tb('orders', `${t('الطلبات', 'Orders')} (${orders.length})`)}{role === 'Admin' && <Link to={`/${lang}/admin-orders-disputes`} style={{ ...btnW, padding: '9px 18px', textDecoration: 'none', background: '#fff', color: NAVY }}>{t('النزاعات', 'Disputes')}</Link>}{role === 'Admin' && tb('reviews', `${t('مراجعة التقييمات', 'Review moderation')} (${pending})`)}</div>
        {tab === 'orders' && <div style={{ display: 'grid', gap: 12 }}>
          {orders.map((o) => <div key={o.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}><b style={{ color: ORANGE }}>{o.number}</b><span style={{ background: '#E4EEF8', borderRadius: 99, padding: '2px 12px', fontSize: 13, fontWeight: 700 }}>{statusLabel(o.status, o.info?.payment, en)}</span></div>
            <div style={{ color: MUTED, fontSize: 13.5 }}>{new Date(o.createdAt).toLocaleString(en ? 'en-GB' : 'ar-EG')} · {egp(o.total, lang)}{o.supplier ? ` · ${o.supplier}` : ''}{role !== 'Buyer' ? ` · ${o.buyer}` : ''}</div>
            {o.info ? <div style={{ background: BG, borderRadius: 10, padding: 10, marginTop: 8, fontSize: 14, lineHeight: 1.9 }}>{o.info.fullName} · {o.info.phone} · {o.info.email}<br />{o.info.address}{o.info.lat != null && <> · <a href={`https://www.openstreetmap.org/?mlat=${o.info.lat}&mlon=${o.info.lng}#map=16/${o.info.lat}/${o.info.lng}`} target="_blank" rel="noreferrer">{t('الموقع على الخريطة', 'Map location')}</a></>}<br />{t('الدفع', 'Payment')}: {o.info.payment === 'cod' ? t('عند الاستلام', 'Cash on delivery') : o.info.payment}{splitProof(o.info.note).text && <><br />{t('ملاحظة', 'Note')}: {splitProof(o.info.note).text}</>}{o.info.options && <><br />{o.info.options}</>}{splitProof(o.info.note).proof && <ProofImg url={splitProof(o.info.note).proof} label={t('صورة التحويل', 'Transfer screenshot')} />}</div> : <div style={{ color: MUTED, fontSize: 13, marginTop: 6 }}>{t('لا توجد بيانات توصيل (طلب قديم).', 'No delivery details (older order).')}</div>}
          </div>)}
          {!orders.length && <div style={{ ...card, color: MUTED }}>{t('لا توجد طلبات بعد.', 'No orders yet.')}</div>}</div>}
        {tab === 'reviews' && <div style={{ display: 'grid', gap: 12 }}>
          {revs.map((r) => <div key={r.id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}><b>{en ? r.productEn : r.productAr}</b><span style={{ fontWeight: 700, color: r.status === 'Approved' ? '#15803D' : r.status === 'Rejected' ? '#B91C1C' : '#B45309' }}>{r.status}</span></div>
            <div><Stars n={r.rating} /> <span style={{ color: MUTED, fontSize: 13 }}>{r.authorName} · {new Date(r.createdAt).toLocaleDateString(en ? 'en-GB' : 'ar-EG')}</span></div>
            {r.title && <b>{r.title}</b>}<div style={{ lineHeight: 1.8 }}>{r.body}</div>
            {r.status === 'Pending' && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button onClick={() => mod(r.id, 'approve')} style={{ ...btnO, background: '#16A34A', padding: '8px 18px' }}>{t('اعتماد', 'Approve')}</button><button onClick={() => mod(r.id, 'reject')} style={{ ...btnO, background: '#DC2626', padding: '8px 18px' }}>{t('رفض', 'Reject')}</button></div>}
          </div>)}
          {!revs.length && <div style={{ ...card, color: MUTED }}>{t('لا توجد تقييمات.', 'No reviews.')}</div>}</div>}
      </div>
    </SiteShell>
  );
}

/* ---------- Help center (live search) ---------- */
const HELP: { k: string; ar: string; en: string; items: [string, string, string, string][] }[] = [
  { k: 'buy', ar: 'الشراء من إكسيو', en: 'Buying on Exeu', items: [
    ['كيف أطلب عرض سعر؟', 'How do I request a quote?', 'من صفحة طلب عروض الأسعار اكتب المنتج والكمية والوجهة وسيصلك الرد من الموردين خلال 24 ساعة.', 'Open Request for quotation, describe the product, quantity and destination, and suppliers reply within 24 hours.'],
    ['كيف أتابع طلبي؟', 'How do I track my order?', 'من لوحة المشتري ثم الطلبات والتتبع، أو من صفحة تفاصيل الطلبات.', 'From your buyer dashboard under Orders and tracking, or from the order details page.'],
    ['ما هي طرق الدفع؟', 'Which payment methods are available?', 'الدفع عند الاستلام، وبطاقة بنكية، وتحويل بنكي (الدفع محاكى في النسخة التجريبية).', 'Cash on delivery, bank card and bank transfer (payments are simulated in the demo).'],
    ['ما هو ضمان التجارة؟', 'What is Trade Assurance?', 'دفعك محمي حتى تستلم الطلب مطابقًا للمواصفات.', 'Your payment is protected until you receive an order that matches the specs.'] ] },
  { k: 'sell', ar: 'البيع على إكسيو', en: 'Selling on Exeu', items: [
    ['كيف أصبح موردًا؟', 'How do I become a supplier?', 'اختر باقة من صفحة البيع وأنشئ حساب مورد، ثم اطلب التوثيق من لوحة المورد.', 'Pick a plan on the Sell page, create a supplier account, then request verification from the supplier dashboard.'],
    ['كم عدد المنتجات في الباقة المجانية؟', 'How many products does the free plan allow?', 'الباقة المجانية تسمح بنشر 10 منتجات.', 'The free plan allows up to 10 listed products.'],
    ['كيف يتم توثيق حسابي؟', 'How is my account verified?', 'نراجع السجل التجاري والمصنع وبعدها تظهر علامة موثّق.', 'We review your business registration and factory, then show the Verified badge.'] ] },
  { k: 'ship', ar: 'الشحن والارتجاع', en: 'Shipping and returns', items: [
    ['كم يستغرق الشحن؟', 'How long does shipping take?', 'شحن عادي 10-20 يومًا، شحن سريع 3-5 أيام (تقديري).', 'Normal shipping 10-20 days, fast shipping 3-5 days (estimates).'],
    ['ما سياسة الارتجاع؟', 'What is the return policy?', 'راجع صفحة سياسة الارتجاع للتفاصيل.', 'See the Return policy page for details.'],
    ['كيف أبلّغ عن مشكلة؟', 'How do I report a problem?', 'استخدم صفحة الإبلاغ عن إساءة أو تواصل معنا برقم الطلب.', 'Use the Report abuse page or contact us with your order number.'] ] },
];
export function HelpCenterPage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const nq = norm(q.trim());
  const groups = HELP.filter((g) => !cat || g.k === cat).map((g) => ({ ...g, items: g.items.filter((i) => !nq || norm(i.join(' ')).includes(nq)) })).filter((g) => g.items.length);
  return (
    <SiteShell lang={lang}>
      <div style={{ background: `linear-gradient(120deg, ${NAVY}, #164a7e)`, color: '#fff', padding: '40px 16px 34px', textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 34 }}>{t('مركز المساعدة', 'Help Center')}</h1>
        <p style={{ color: '#D4DFEE', margin: '8px 0 0' }}>{t('كيف يمكننا مساعدتك اليوم؟ ابحث أو اختر موضوعًا.', 'How can we help today? Search or pick a topic.')}</p>
      </div>
      <div style={{ ...wrap, maxWidth: 1000, paddingTop: 22, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
        {([['contact', 'تواصل معنا', 'Contact us', 'M4 5h16v11H9l-5 4z'], ['returns', 'سياسة الارتجاع', 'Returns', 'M3 12a9 9 0 109-9M3 4v5h5'], ['shipping', 'سياسة الشحن', 'Shipping', 'M3 7h11v9H3zM14 10h4l3 3v3h-7z'], ['verification', 'التوثيق والمراجعة', 'Verification', 'M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z'], ['report-abuse', 'الإبلاغ عن إساءة', 'Report abuse', 'M12 3l10 18H2zM12 10v5M12 18v.5']] as [string, string, string, string][]).map(([k, a, e, d]) => <Link key={k} to={`/${lang}/${k}`} style={{ ...card, textDecoration: 'none', color: INK, display: 'flex', gap: 10, alignItems: 'center', fontWeight: 700, padding: 14 }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ORANGE} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{t(a, e)}</Link>)}
      </div>
      <div style={{ ...wrap, maxWidth: 860, paddingTop: 24, paddingBottom: 50 }}>
        <input aria-label="search help" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ابحث في مقالات المساعدة', 'Search help articles')} style={{ ...inp, borderRadius: 99, padding: '14px 20px', fontSize: 16 }} />
        <div style={{ display: 'flex', gap: 8, margin: '12px 0', flexWrap: 'wrap' }}>
          {[{ k: '', ar: 'الكل', en: 'All' }, ...HELP].map((g) => <button key={g.k} onClick={() => setCat(g.k)} style={{ padding: '8px 16px', borderRadius: 99, border: `1.5px solid ${cat === g.k ? ORANGE : '#D5DCE6'}`, background: cat === g.k ? '#FBF3DC' : '#fff', fontFamily: 'inherit', fontWeight: 700, cursor: 'pointer' }}>{en ? g.en : g.ar}</button>)}</div>
        {groups.map((g) => <div key={g.k} style={{ ...card, marginBottom: 14 }}><h2 style={{ margin: '0 0 6px', fontSize: 19 }}>{en ? g.en : g.ar}</h2>
          {g.items.map((i) => <details key={i[1]} open={!!nq} style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0' }}><summary style={{ cursor: 'pointer', fontWeight: 700 }}>{en ? i[1] : i[0]}</summary><div style={{ color: MUTED, marginTop: 6, lineHeight: 1.8 }}>{en ? i[3] : i[2]}</div></details>)}</div>)}
        {!groups.length && <div style={{ ...card, color: MUTED, textAlign: 'center' }}>{t('لا توجد نتائج. جرّب كلمات أخرى أو', 'No results. Try other words or')} <Link to={`/${lang}/contact`} style={{ color: ORANGE, fontWeight: 700 }}>{t('تواصل معنا', 'contact us')}</Link></div>}
      </div>
    </SiteShell>
  );
}

/* ---------- Sell plans ---------- */
interface PlanT { id: number; code: string; nameEn: string; nameAr: string; priceEgp: number; months: number; maxProducts: number; prices?: { m1: number; m3: number; m6: number; m12: number }; featuresAr?: string[]; featuresEn?: string[] }
export function SellPlansPage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const nav = useNavigate(); const mob = useViewportWidth() < 760; const [plans, setPlans] = useState<PlanT[]>([]); const [sel, setSel] = useState<PlanT | null>(null); const [haveAcc, setHaveAcc] = useState(false); const [mo, setMo] = useState<1 | 3 | 6 | 12>(1);
  const [f, setF] = useState({ fullName: '', company: '', email: '', password: '', phone: '' }); const [msg, setMsg] = useState(''); const [done, setDone] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api<PlanT[]>('/plans').then((r) => setPlans(r.filter((p) => (p.prices?.m1 ?? p.priceEgp) > 0 || ((p as PlanT & { days?: number }).days ?? 0) > 0))).catch(() => undefined); }, []);
  const pick = async (p: PlanT, m: 1 | 3 | 6 | 12 = mo) => { setTimeout(() => document.getElementById('plan-next')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150); setSel(p); setMsg(''); setDone(''); const s = getSession(); if (s?.user.role === 'Supplier') window.location.href = `/${lang}/supplier-welcome?plan=${p.code}&m=${m}`; };
  const request = async (p: PlanT) => {
    setBusy(true);
    try { await api(`/supplier/plan/${p.code}/request`, { method: 'POST' }); setDone(p.priceEgp === 0 ? t(`تم تفعيل باقة "${p.nameAr}" على حسابك.`, `The "${p.nameEn}" plan is now active on your account.`) : t(`تم إرسال طلب باقة "${p.nameAr}". سيتم التفعيل بعد تأكيد الدفع (محاكى في هذه النسخة).`, `Your request for the "${p.nameEn}" plan was sent. It activates after payment confirmation (simulated in this demo).`)); }
    catch (e) { setMsg(String((e as Error).message || t('تعذّر تنفيذ الطلب.', 'Could not complete the request.'))); } finally { setBusy(false); }
  };
  const signup = async () => {
    if (!sel) return;
    if (f.fullName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(f.email) || f.password.length < 8) { setMsg(t('اكتب الاسم وبريدًا صحيحًا وكلمة مرور من 8 أحرف على الأقل.', 'Enter your name, a valid email and a password of 8+ characters.')); return; }
    if (f.phone.replace(/\D/g, '').length < 8) { setMsg(t('اكتب رقم الواتساب (مطلوب).', 'Enter your WhatsApp phone number (required).')); return; }
    setBusy(true); setMsg('');
    try { const r = await api<{ token: string; user: never }>('/auth/register', { method: 'POST', body: { ...f, role: 'Supplier' } }); localStorage.setItem('exeu.session', JSON.stringify(r)); if ((sel.prices?.m1 ?? sel.priceEgp) <= 0) { try { await api('/supplier/pay', { method: 'POST', body: { code: sel.code, months: 1, method: '', reference: '', proofUrl: '' } }); } catch { /* welcome screen shows the trial step again */ } } window.location.href = `/${lang}/supplier-welcome?registered=1&plan=${sel.code}&m=${mo}`; }
    catch (e) { setMsg(String((e as Error).message || '')); setBusy(false); }
  };
  const signin = async () => {
    if (!sel) return; setBusy(true); setMsg('');
    try { const r = await api<{ token: string; user: { role: string } }>('/auth/login', { method: 'POST', body: { email: f.email, password: f.password } });
      if (r.user.role !== 'Supplier') { setMsg(t('هذا الحساب ليس حساب مورد. أنشئ حساب مورد.', 'This is not a supplier account. Create a supplier account.')); setBusy(false); return; }
      localStorage.setItem('exeu.session', JSON.stringify(r));
      if ((sel.prices?.m1 ?? sel.priceEgp) <= 0) { try { await api('/supplier/pay', { method: 'POST', body: { code: sel.code, months: 1, method: '', reference: '', proofUrl: '' } }); } catch { /* shown on next screen */ } }
      window.location.href = `/${lang}/supplier-welcome?plan=${sel.code}&m=${mo}`; }
    catch (e) { setMsg(String((e as Error).message || t('البريد أو كلمة المرور غير صحيحة.', 'Wrong email or password.'))); setBusy(false); }
  };
  const s = getSession();
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, maxWidth: 1080, paddingTop: 28, paddingBottom: 50 }}>
        <div style={{ textAlign: 'center', margin: '4px 0 26px' }}>
          <span style={{ display: 'inline-block', background: '#FBF3DC', color: ORANGE, fontWeight: 800, borderRadius: 99, padding: '5px 16px', fontSize: 14, marginBottom: 10 }}>{t('باقات الموردين', 'Supplier plans')}</span>
          <h1 style={{ margin: 0, fontSize: 'clamp(28px, 6vw, 46px)', lineHeight: 1.3, fontWeight: 900, background: `linear-gradient(90deg,${NAVY},${ORANGE})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{t('ابدأ البيع لمشترين حول العالم', 'Start selling to buyers worldwide')}</h1>
          <p style={{ color: MUTED, margin: '10px auto 0', maxWidth: 620, lineHeight: 1.9, fontSize: 16 }}>{t('جرّب أسبوعًا مجانًا، أو اختر باقة تناسب نشاطك. كل الباقات ظاهرة أمامك بوضوح: حوّل المبلغ فودافون كاش، ارفع صورة التحويل، وبعد تأكيد الإدارة يتفعّل حسابك. بدون عمولة على مبيعاتك.', 'Try one week free, or pick the plan that fits your business. Every plan is shown below: pay by Vodafone Cash, upload the transfer screenshot, and your account is activated after admin confirmation. No commission on your sales.')}</p>
        </div>
        <style>{PLAN_CSS}</style>
        <OfferCards plans={plans as OfferPlan[]} en={en} selCode={sel?.code ?? ''} selMonths={mo} onPick={(c, m) => { setMo(m); const p = plans.find((x) => x.code === c); if (p) void pick(p, m); }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, margin: '30px 0 0' }}>
          {([['🌍', t('مشترون حول العالم', 'Buyers worldwide'), t('اعرض منتجاتك لمشترين من مختلف الدول.', 'Show your products to buyers in many countries.')], ['🛡️', t('بدون عمولة', 'No commission'), t('البيع مباشر بينك وبين المشتري، والباقة هي التكلفة الوحيدة.', 'You sell directly to the buyer. The plan is your only cost.')], ['✅', t('شارة موثّق', 'Verified badge'), t('وثّق مصنعك لتزيد ثقة المشترين وتظهر أولًا.', 'Verify your factory to build trust and rank higher.')], ['💬', t('عروض أسعار ورسائل', 'Quotes and chat'), t('استقبل طلبات العروض وردّ مباشرة داخل الموقع.', 'Receive RFQs and reply right inside the site.')]] as const).map(([ic, h, d]) => <div key={h} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, padding: 18 }}><div style={{ fontSize: 30 }}>{ic}</div><b style={{ display: 'block', color: NAVY, fontSize: 16.5, margin: '6px 0 4px' }}>{h}</b><span style={{ color: MUTED, fontSize: 14, lineHeight: 1.7 }}>{d}</span></div>)}
        </div>
        <div style={{ margin: '34px 0 10px', textAlign: 'center' }}><h2 style={{ color: NAVY, margin: 0 }}>{t('كيف تبدأ في 3 خطوات', 'Get started in 3 steps')}</h2></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {[[t('أنشئ حساب مورد', 'Create a supplier account'), t('الاسم والشركة والبريد فقط.', 'Name, company and email only.')], [t('أضف منتجاتك', 'Add your products'), t('صور وأسعار.', 'Photos and prices.')], [t('استقبل الطلبات', 'Receive orders'), t('عروض أسعار ورسائل وطلبات شراء.', 'Quotes, messages and purchase orders.')]].map(([h, d], i) => <div key={h} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: '#F4F7FB', borderRadius: 16, padding: 16 }}><span style={{ flex: '0 0 40px', height: 40, borderRadius: '50%', background: ORANGE, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 18 }}>{i + 1}</span><div><b style={{ color: NAVY }}>{h}</b><div style={{ color: MUTED, fontSize: 14, marginTop: 2 }}>{d}</div></div></div>)}
        </div>
        <div style={{ margin: '26px 0 0', background: `linear-gradient(135deg,${NAVY},#17406B)`, color: '#fff', borderRadius: 20, padding: '24px 22px', display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
          <div><b style={{ fontSize: 20 }}>{t('جاهز تبيع على إكسيو؟', 'Ready to sell on Exeu?')}</b><div style={{ opacity: 0.85, fontSize: 14, marginTop: 4 }}>{t('تسجيل مجاني · بدون التزام · دعم support@exeu.example', 'Free sign-up · No commitment · Support: support@exeu.example')}</div></div>
          <button onClick={() => window.scrollTo({ top: 300, behavior: 'smooth' })} style={{ background: ORANGE, color: '#fff', border: 0, borderRadius: 12, padding: '13px 26px', fontWeight: 800, fontSize: 16, cursor: 'pointer', fontFamily: 'inherit' }}>{t('اختر باقتك وابدأ', 'Pick a plan and start')}</button>
        </div>
        {sel && <div id="plan-next" style={{ ...card, marginTop: 18, border: `2px solid ${ORANGE}` }}>
          <b style={{ fontSize: 18 }}>{t('الباقة المختارة', 'Selected plan')}: {en ? sel.nameEn : sel.nameAr}{sel.code !== 'trial' && ` · ${t(mo === 12 ? 'سنة' : mo + ' شهر', mo === 12 ? '1 year' : mo + ' mo')}`}</b>
          {done ? <div style={{ marginTop: 10 }}><div style={{ background: '#DCFCE7', color: '#166534', padding: 12, borderRadius: 10 }}>✓ {done}</div><div style={{ marginTop: 12 }}><button onClick={() => nav(`/${lang}/supplier-dashboard`)} style={btnO}>{t('اذهب للوحة المورد', 'Go to supplier dashboard')}</button></div></div>
            : s ? (s.user.role === 'Supplier' ? <div style={{ marginTop: 8, color: MUTED }}>…</div> : <div style={{ marginTop: 8, color: '#B91C1C' }}>{t('أنت مسجّل كمشترٍ. اخرج وأنشئ حساب مورد لاختيار باقة.', 'You are signed in as a buyer. Sign out and create a supplier account to choose a plan.')}</div>)
            : <div style={{ display: 'grid', gap: 8, marginTop: 10, maxWidth: 420 }}>
              <div style={{ display: 'flex', gap: 8 }}>{([[false, t('حساب جديد', 'New account')], [true, t('لدي حساب', 'I have an account')]] as const).map(([v, lb]) => <button key={lb} onClick={() => { setHaveAcc(v); setMsg(''); }} style={{ flex: 1, padding: '9px 6px', borderRadius: 10, border: `2px solid ${haveAcc === v ? ORANGE : LINE}`, background: haveAcc === v ? '#FBF3DC' : '#fff', fontWeight: 800, color: NAVY, fontFamily: 'inherit', cursor: 'pointer' }}>{lb}</button>)}</div>
              <div style={{ color: MUTED, fontSize: 14 }}>{haveAcc ? t('سجّل الدخول لإكمال الباقة المختارة', 'Sign in to continue with the selected plan') : t('أنشئ حساب مورد مجانًا لإكمال اختيار الباقة', 'Create a free supplier account to finish choosing your plan')}</div>
              {!haveAcc && <input style={inp} placeholder={t('الاسم الكامل', 'Full name')} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />}
              {!haveAcc && <input style={inp} placeholder={t('اسم الشركة', 'Company name')} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />}
              {!haveAcc && <input style={inp} dir="ltr" type="tel" placeholder={t('رقم الواتساب (مطلوب) +20…', 'WhatsApp phone (required) +20…')} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />}
              <input style={inp} dir="ltr" placeholder={t('البريد الإلكتروني', 'Email')} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              <input style={inp} type="password" placeholder={t('كلمة المرور (8 أحرف على الأقل)', 'Password (8+ characters)')} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
              {haveAcc && <button disabled={busy} onClick={signin} style={btnO}>{t('تسجيل الدخول ومتابعة الباقة', 'Sign in and continue')}</button>}
              {!haveAcc && <button disabled={busy} onClick={signup} style={btnO}>{t('إنشاء الحساب وتأكيد الباقة', 'Create account and confirm plan')}</button>}
              {haveAcc && <Link to={`/${lang}/sign-in`} style={{ color: ORANGE, fontWeight: 700, fontSize: 13 }}>{t('نسيت كلمة المرور؟', 'Forgot password?')}</Link>}
            </div>}
          {msg && <div role="alert" style={{ color: '#B91C1C', marginTop: 8 }}>{msg}</div>}
        </div>}
      </div>
    </SiteShell>
  );
}

/* ---------------- Messages (native, real input) ---------------- */
interface MConv { id: number; supplier?: string; supplierAr?: string; buyer?: string; last: string | null }
interface MMsg { id: number; body: string; mine: boolean }
export const WA_NUMBER = '201009891335';
function MessengerInner() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const w = useViewportWidth(); const mob = w < 820;
  const s = getSession(); const base = s?.user.role === 'Supplier' ? '/supplier' : '/buyer';
  const [convs, setConvs] = useState<MConv[]>([]); const [sel, setSel] = useState(0); const [msgs, setMsgs] = useState<MMsg[]>([]);
  const [text, setText] = useState(''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!s) return; api<MConv[]>(base + '/conversations').then((c) => { setConvs(c); if (c[0]) setSel(c[0].id); }).catch(() => undefined); }, []);
  useEffect(() => { if (!s || !sel) return; api<MMsg[]>(`${base}/conversations/${sel}`).then(setMsgs).catch(() => undefined); }, [sel]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [msgs]);
  const send = async () => {
    const body = text.trim();
    if (!body) { setNote(t('اكتب رسالتك أولاً.', 'Type your message first.')); return; }
    setBusy(true); setNote('');
    // Open WhatsApp first, inside the tap, so the browser allows it.
    setMsgs((m) => [...m, { id: -Date.now(), body, mine: true }]); setText('');
    try {
      if (s && sel) { if (s.user.role === 'Supplier') await api(`/supplier/conversations/${sel}/messages`, { method: 'POST', body: { body } }); else await api('/buyer/messages', { method: 'POST', body: { conversationId: sel, body } }); }
      else setNote(t('سجّل الدخول وافتح صفحة مورد لبدء محادثة داخل الموقع.', 'Sign in and open a supplier page to start a chat inside the site.'));
    } catch { setNote(t('تعذّر إرسال الرسالة، حاول مرة أخرى.', 'Could not send the message, please try again.')); }
    setBusy(false);
  };
  const name = (c: MConv) => (en ? c.supplier ?? c.buyer : c.supplierAr ?? c.supplier ?? c.buyer) ?? '';
  const cur = convs.find((c) => c.id === sel);
  const title = cur ? name(cur) : t('إكسيو', 'Exeu');
  const fileRef = useRef<HTMLInputElement>(null);
  const [nch, setNch] = useState('none');
  useEffect(() => { if (s?.user.role === 'Supplier') api<{ channel: string }>('/supplier/notify-pref').then((r) => setNch(r.channel)).catch(() => undefined); }, []);
  const setN = (c: string) => { setNch(c); api('/supplier/notify-pref', { method: 'PUT', body: { channel: c } }).catch(() => undefined); };
  return (
    <SiteShell lang={lang}>
      {s?.user.role === 'Supplier' && <div style={{ ...wrap, padding: '10px 14px 0', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13.5, color: INK }}>
        <b>{t('تنبيه الرسائل الجديدة:', 'New-message alerts:')}</b>
        {([['none', t('بدون', 'Off')], ['email', t('بريد', 'Email')], ['whatsapp', t('واتساب', 'WhatsApp')], ['both', t('الاثنان', 'Both')]] as const).map(([k, l]) => <button key={k} onClick={() => setN(k)} style={{ padding: '5px 12px', borderRadius: 16, border: `1px solid ${nch === k ? ORANGE : LINE}`, background: nch === k ? '#FFF3EC' : '#fff', color: nch === k ? ORANGE : INK, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>{l}</button>)}
        <span style={{ color: MUTED, fontSize: 12 }}>{t('(تجريبي: لا يوجد مزوّد إرسال متصل)', '(demo: no sending provider connected)')}</span>
      </div>}
      <div style={{ ...wrap, padding: mob ? '0 0 150px' : '18px 16px 28px' }}>
        {!mob && <h1 style={{ margin: '0 0 14px', fontSize: 32, color: NAVY }}>{t('الرسائل', 'Messages')}</h1>}
        <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '300px 1fr', gap: mob ? 0 : 14, alignItems: 'start' }}>
          {s && convs.length > 0 && <div style={{ background: '#fff', border: mob ? 0 : `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, borderRadius: mob ? 0 : 16, padding: mob ? '10px 12px' : 8, display: 'flex', flexDirection: mob ? 'row' : 'column', gap: 8, overflowX: mob ? 'auto' : 'visible', scrollbarWidth: 'none' }}>
            {convs.map((c) => <button key={c.id} onClick={(e) => { setSel(c.id); (e.currentTarget as HTMLElement).scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }} style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'start', border: 0, borderRadius: 14, padding: '8px 14px 8px 10px', fontFamily: 'inherit', cursor: 'pointer', background: c.id === sel ? '#FFF0E8' : '#F4F6FA', color: NAVY, fontWeight: 700, fontSize: 14 }}>
              <span style={{ width: 34, height: 34, borderRadius: '50%', background: c.id === sel ? ORANGE : NAVY, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{(name(c) || '?').trim().charAt(0)}</span>{name(c)}</button>)}
          </div>}
          <div style={{ background: '#fff', border: mob ? 0 : `1px solid ${LINE}`, borderRadius: mob ? 0 : 16, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: mob ? 'calc(100vh - 330px)' : 520 }}>
            <div style={{ background: `linear-gradient(135deg,${NAVY},#17406B)`, color: '#fff', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 42, height: 42, borderRadius: '50%', background: ORANGE, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 18 }}>{title.trim().charAt(0)}</span>
              <div style={{ lineHeight: 1.4 }}><div style={{ fontWeight: 800, fontSize: 16 }}>{title}</div><div style={{ fontSize: 12, opacity: 0.8 }}>{cur ? t('مورد موثّق', 'Verified supplier') : t('فريق الدعم · نرد بسرعة', 'Support team · replies fast')}</div></div>
            </div>
            <div style={{ flex: 1, padding: '14px 14px 8px', display: 'flex', flexDirection: 'column', gap: 8, maxHeight: mob ? 'none' : 460, overflowY: 'auto', background: '#F3EFEA' }}>
              {msgs.length === 0 && <div style={{ alignSelf: 'center', background: '#fff', color: MUTED, textAlign: 'center', marginTop: 30, lineHeight: 1.8, padding: '10px 16px', borderRadius: 12, fontSize: 14, maxWidth: 320 }}>{s ? t('لا توجد رسائل بعد. اكتب أول رسالة.', 'No messages yet. Write the first one.') : t('اكتب رسالتك وسيُفتح واتساب لإرسالها. سجّل الدخول لحفظ محادثاتك مع الموردين.', 'Write your message and WhatsApp opens to send it. Sign in to keep your supplier chats.')}</div>}
              {msgs.map((m) => <div key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '80%', background: m.mine ? '#FFE2D2' : '#fff', color: INK, borderRadius: m.mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px', padding: '9px 14px', lineHeight: 1.7, fontSize: 15, wordBreak: 'break-word', boxShadow: '0 1px 1px rgba(0,0,0,.08)' }}>{m.body}</div>)}
              <div ref={end} />
            </div>
            {note && <div role="status" style={{ padding: '8px 16px', color: '#1C5BB5', fontSize: 13.5, background: '#F0F6FD' }}>{note}</div>}
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} style={{ position: 'sticky', bottom: mob ? 68 : 0, zIndex: 30, display: 'flex', gap: 8, padding: '10px 12px', borderTop: `1px solid ${LINE}`, background: '#fff', alignItems: 'center' }}>
              <input ref={fileRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setText((x) => (x ? x + ' ' : '') + `[${f.name}]`); }} />
              <button type="button" aria-label={t('إرفاق ملف', 'Attach file')} onClick={() => fileRef.current?.click()} style={{ flex: '0 0 auto', width: 42, height: 46, border: 0, background: 'none', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6B7A90" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11l-8.5 8.5a5 5 0 01-7-7L14 4a3.3 3.3 0 014.7 4.7l-8.5 8.5a1.7 1.7 0 01-2.4-2.4L15 7" /></svg></button>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('اكتب رسالتك', 'Type your message')} aria-label={t('رسالتك', 'Your message')} autoComplete="off" enterKeyHint="send" style={{ flex: 1, minWidth: 0, height: 46, borderRadius: 999, border: `1.5px solid ${LINE}`, padding: '0 18px', fontSize: 16, fontFamily: 'inherit', outline: 'none', background: '#F7F9FC', color: INK }} />
              <button type="submit" disabled={busy} aria-label={t('إرسال', 'Send')} style={{ flex: '0 0 auto', width: 46, height: 46, borderRadius: '50%', border: 0, background: ORANGE, cursor: 'pointer', display: 'grid', placeItems: 'center', boxShadow: '0 4px 10px rgba(192,146,43,.35)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" style={{ transform: en ? 'none' : 'scaleX(-1)' }}><path d="M3 20l18-8L3 4v6l11 2-11 2z" /></svg>
              </button>
            </form>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}

interface AIn { conversations: { id: number; buyer?: string; supplier?: string; supplierAr?: string; last?: string; lastAt: string; count: number; unread: boolean }[]; contacts: { id: number; name: string; email: string; subject: string; message: string; createdAt: string; unread: boolean }[]; unread: number }
function Wrap({ bare, lang, children }: { bare?: boolean; lang: 'ar' | 'en'; children: React.ReactNode }) { return bare ? <>{children}</> : <SiteShell lang={lang}>{children}</SiteShell>; }
export function AdminInbox({ bare }: { bare?: boolean } = {}) {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const [txt, setTxt] = useState(''); const [sending, setSending] = useState(false);
  const [d, setD] = useState<AIn | null>(null); const [tab, setTab] = useState<'c' | 'm'>('c'); const [sel, setSel] = useState(0); const [msgs, setMsgs] = useState<MMsg[]>([]);
  const load = () => api<AIn>('/admin/inbox').then(setD).catch(() => undefined);
  useEffect(() => { void load(); }, []);
  useEffect(() => { if (sel) api<MMsg[]>('/admin/conversations/' + sel).then((m) => { setMsgs(m); void load(); window.dispatchEvent(new Event('exeu-unread')); }).catch(() => undefined); }, [sel]);
  useEffect(() => { if (tab === 'm' && d && d.contacts.some((x) => x.unread)) api('/admin/contact-messages/seen', { method: 'POST' }).then(() => { window.dispatchEvent(new Event('exeu-unread')); }).catch(() => undefined); }, [tab, d]);
  const un = (n: number) => n > 0 ? <span style={{ background: '#E5392B', color: '#fff', borderRadius: 10, minWidth: 18, height: 18, padding: '0 5px', fontSize: 11, fontWeight: 800, display: 'inline-grid', placeItems: 'center', marginInlineStart: 6 }}>{n}</span> : null;
  const cu = d?.conversations.filter((x) => x.unread).length ?? 0; const mu = d?.contacts.filter((x) => x.unread).length ?? 0;
  const tb = (k: 'c' | 'm', label: string, n: number) => <button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: '12px 8px', border: 0, borderBottom: `3px solid ${tab === k ? ORANGE : 'transparent'}`, background: '#fff', color: tab === k ? NAVY : MUTED, fontWeight: 800, fontSize: 15, cursor: 'pointer' }}>{label}{un(n)}</button>;
  const fmt = (x: string) => new Date(x + (x.endsWith('Z') ? '' : 'Z')).toLocaleString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <Wrap bare={bare} lang={lang}>
      <div style={{ ...wrap, padding: bare ? 0 : '18px 14px 150px', maxWidth: bare ? 'none' : undefined }}>
        {!bare && <h1 style={{ margin: '0 0 12px', fontSize: 28, color: NAVY }}>{t('رسائل الإدارة', 'Admin messages')}{un(cu + mu)}</h1>}
        <div style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ display: 'flex', borderBottom: `1px solid ${LINE}` }}>{tb('c', t('محادثات المشترين والموردين', 'Buyer / supplier chats'), cu)}{tb('m', t('رسائل التواصل والدعم', 'Contact & support'), mu)}</div>
          {tab === 'c' && <div style={{ display: 'grid', gridTemplateColumns: window.innerWidth >= 820 ? '340px 1fr' : '1fr', minHeight: bare ? 520 : undefined }}>
            <div>{!d && <div style={{ padding: 16, color: MUTED }}>…</div>}{d && d.conversations.length === 0 && <div style={{ padding: 16, color: MUTED }}>{t('لا توجد محادثات بعد.', 'No conversations yet.')}</div>}
              {d?.conversations.map((c) => <button key={c.id} onClick={() => setSel(c.id)} style={{ display: 'block', width: '100%', textAlign: 'start', padding: '12px 14px', border: 0, borderBottom: `1px solid ${LINE}`, background: c.id === sel ? '#FFF3EC' : '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: c.unread ? 800 : 600, color: NAVY, fontSize: 14.5 }}><span>{c.buyer} ↔ {en ? c.supplier : c.supplierAr ?? c.supplier}</span>{c.unread && <span style={{ width: 10, height: 10, borderRadius: 5, background: '#E5392B', flex: '0 0 auto', marginTop: 5 }} />}</div>
                <div style={{ color: MUTED, fontSize: 13, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last}</div><div style={{ color: MUTED, fontSize: 11.5, marginTop: 2 }}>{fmt(c.lastAt)} · {c.count}</div></button>)}</div>
            {sel === 0 && window.innerWidth >= 820 && <div style={{ display: 'grid', placeItems: 'center', background: '#F3EFEA', color: MUTED, minHeight: 240, padding: 20, textAlign: 'center' }}>{t('اختر محادثة من القائمة لعرضها والرد عليها', 'Pick a conversation to read and reply')}</div>}
            {sel > 0 && <div style={{ padding: 12, background: '#F3EFEA', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 240 }}>
              {msgs.map((m) => <div key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '80%', background: m.mine ? '#FFE2D2' : '#fff', color: INK, borderRadius: 14, padding: '8px 12px', fontSize: 14.5, lineHeight: 1.6 }}><div style={{ fontSize: 11, color: MUTED }}>{m.mine ? t('المورد', 'Supplier') : t('المشتري / الإدارة', 'Buyer / Admin')}</div>{m.body}</div>)}
              <form onSubmit={(e) => { e.preventDefault(); const body = txt.trim(); if (!body || sending) return; setSending(true); api('/admin/conversations/' + sel + '/messages', { method: 'POST', body: { body } }).then(() => { setTxt(''); return api<MMsg[]>('/admin/conversations/' + sel).then(setMsgs); }).then(() => load()).catch((er) => alert((lang === 'en' ? 'Could not send: ' : 'تعذّر الإرسال: ') + (er?.message ?? ''))).finally(() => setSending(false)); }} style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
                <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={2} placeholder={t('اكتب ردك هنا…', 'Write your reply…')} style={{ flex: 1, border: `1px solid ${LINE}`, borderRadius: 12, padding: 10, fontFamily: 'inherit', fontSize: 14.5, resize: 'vertical' }} />
                <button disabled={sending || !txt.trim()} style={{ background: ORANGE, color: '#fff', border: 0, borderRadius: 12, padding: '0 20px', fontWeight: 800, fontSize: 15, cursor: 'pointer', opacity: sending || !txt.trim() ? 0.6 : 1 }}>{t('إرسال', 'Send')}</button>
              </form></div>}
          </div>}
          {tab === 'm' && <div>{d?.contacts.length === 0 && <div style={{ padding: 16, color: MUTED }}>{t('لا توجد رسائل.', 'No messages.')}</div>}
            {d?.contacts.map((m) => <div key={m.id} style={{ padding: '12px 14px', borderBottom: `1px solid ${LINE}`, background: m.unread ? '#FDF8EA' : '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 800, color: NAVY, fontSize: 14.5 }}><span>{m.subject || t('(بدون عنوان)', '(no subject)')}</span>{m.unread && <span style={{ color: '#E5392B', fontSize: 12 }}>{t('جديد', 'New')}</span>}</div>
              <div style={{ color: MUTED, fontSize: 12.5, margin: '2px 0 6px' }}>{m.name} · <a href={`mailto:${m.email}`} style={{ color: '#1C5BB5' }}>{m.email}</a> · {fmt(m.createdAt)}</div><div style={{ color: INK, fontSize: 14.5, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{m.message}</div></div>)}</div>}
        </div>
      </div>
    </Wrap>
  );
}

export function MessengerPage() { return getSession()?.user.role === 'Admin' ? <AdminInbox /> : <MessengerInner />; }

/* Cart count badge over every header cart icon (scene headers and site headers). */
export function CartBadges() {
  const [n, setN] = useState(0); const [pos, setPos] = useState<{ x: number; y: number }[]>([]);
  useEffect(() => {
    let live = true;
    const load = () => { if (!getSession()) { setN(0); return; } api<{ items: { quantity?: number }[] }>('/buyer/cart').then((c) => { if (live) setN(c.items.length); }).catch(() => undefined); };
    const onEv = (e: Event) => { const d = (e as CustomEvent).detail; if (typeof d === 'number') setN(d); else load(); };
    load(); window.addEventListener('exeu-cart', onEv); const iv = window.setInterval(load, 6000);
    return () => { live = false; window.removeEventListener('exeu-cart', onEv); window.clearInterval(iv); };
  }, []);
  useEffect(() => {
    const upd = () => {
      const out: { x: number; y: number }[] = [];
      document.querySelectorAll('a[href$="/shopping-cart"]').forEach((a) => {
        const r = a.getBoundingClientRect();
        if (r.width < 8 || r.width > 90 || r.height > 90 || r.bottom < 0 || r.top > 140 || r.top > window.innerHeight - 80) return;
        const cs = getComputedStyle(a); if (cs.visibility === 'hidden') return;
        out.push({ x: Math.round(window.innerWidth < 760 && r.width > 40 ? r.left + 30 : r.right - 8), y: Math.round(r.top - 2) });
      });
      out.sort((a, b) => a.y - b.y);
      const uniq = out.filter((p, i) => !out.slice(0, i).some((q) => Math.abs(q.x - p.x) < 40 && Math.abs(q.y - p.y) < 90));
      setPos((o) => (JSON.stringify(o) === JSON.stringify(uniq) ? o : uniq));
    };
    upd(); const iv = window.setInterval(upd, 400); window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    return () => { window.clearInterval(iv); window.removeEventListener('scroll', upd); window.removeEventListener('resize', upd); };
  }, []);
  if (n <= 0) return null;
  return <>{pos.map((p, i) => <span key={i} aria-label={`${n}`} style={{ position: 'fixed', left: p.x - 9, top: p.y, minWidth: 18, height: 18, padding: '0 5px', boxSizing: 'border-box', borderRadius: 9, background: '#E5392B', color: '#fff', fontSize: 11, fontWeight: 800, lineHeight: '18px', textAlign: 'center', zIndex: 1500, pointerEvents: 'none', fontFamily: 'inherit' }}>{n > 99 ? '99+' : n}</span>)}</>;
}

/* ---------------- Supplier profile (native) ---------------- */
interface SupD { id: number; companyNameEn: string; companyNameAr: string; city?: string; descriptionEn?: string; descriptionAr?: string; verified: boolean; audited: boolean; rating: number; yearsInBusiness: number }
export function SupplierProfilePage() {
  const lang = useLang(); const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const [sp] = useSearchParams(); const id = Number(sp.get('id')) || 0; const w = useViewportWidth(); const mob = w < 820;
  const [d, setD] = useState<{ supplier: SupD; products: Prod[] } | null>(null); const [cats, setCats] = useState<Cat[]>([]);
  useEffect(() => { window.scrollTo(0, 0); const go = async () => { let pid = id; if (!pid) { const l = await api<{ id: number }[]>('/suppliers?verified=true').catch(() => []); pid = l[0]?.id ?? 0; } if (pid) api<{ supplier: SupD; products: Prod[] }>(`/suppliers/${pid}`).then(setD).catch(() => setD(null)); }; void go(); api<Cat[]>('/categories').then(setCats).catch(() => undefined); }, [id]);
  if (!d) return <SiteShell lang={lang}><div style={{ ...wrap, padding: 60, color: MUTED }}>{t('جارٍ تحميل المورد…', 'Loading supplier…')}</div></SiteShell>;
  const s = d.supplier;
  return (
    <SiteShell lang={lang}>
      <div style={{ ...wrap, padding: '18px 16px 40px' }}>
        <div style={{ ...card, display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 76, height: 76, borderRadius: 18, background: NAVY, color: '#E3BC5B', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 32 }}>{(en ? s.companyNameEn : s.companyNameAr).charAt(0)}</div>
          <div style={{ flex: '1 1 240px' }}>
            <h1 style={{ margin: 0, fontSize: mob ? 24 : 30, color: NAVY }}>{en ? s.companyNameEn : s.companyNameAr}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {s.verified && <span style={{ background: '#E4EEF8', color: '#1C5BB5', borderRadius: 99, padding: '3px 12px', fontWeight: 700, fontSize: 13 }}>✓ {t('موثّق', 'Verified')}</span>}
              {s.audited && <span style={{ background: '#FFF3DC', color: '#9A6A00', borderRadius: 99, padding: '3px 12px', fontWeight: 700, fontSize: 13 }}>{t('مُراجَع', 'Audited')}</span>}
              <span style={{ color: MUTED, fontSize: 14 }}>{s.city ? `${s.city} · ` : ''}{t(`${s.yearsInBusiness} سنة في السوق`, `${s.yearsInBusiness} yrs in business`)} · ★ {s.rating?.toFixed?.(1) ?? s.rating}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to={`/${lang}/rfq`} style={btnO}>{t('اطلب عرض سعر', 'Request quote')}</Link>
            <Link to={`/${lang}/messenger`} style={btnW}>{t('تواصل مع المورد', 'Contact supplier')}</Link>
          </div>
        </div>
        {(en ? s.descriptionEn : s.descriptionAr) && <p style={{ lineHeight: 1.9, color: '#2B3A52' }}>{en ? s.descriptionEn : s.descriptionAr}</p>}
        <h2 style={{ fontSize: 22, color: INK, margin: '22px 0 12px' }}>{t('منتجات المورد', 'Products')} ({d.products.length})</h2>
        <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 12 }}>{d.products.map((p) => <ProductCard key={p.id} p={p} lang={lang} cats={cats} />)}</div>
        {d.products.length === 0 && <div style={{ ...card, color: MUTED }}>{t('لا توجد منتجات منشورة بعد.', 'No published products yet.')}</div>}
      </div>
    </SiteShell>
  );
}
