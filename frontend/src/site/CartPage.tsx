import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getSession } from '../lib/api';
import { LINE, MUTED, NAVY, ORANGE, INK, BG, SiteShell, type Lang } from './SiteShell';
import { egp } from './money';
import { ProductThumb } from './ProductThumb';
import { useViewportWidth } from '../lib/useViewportWidth';
import type { Prod } from './pages';

interface Line { id: number; quantity: number; product: Prod }
interface CartRes { items: Line[]; total: number }
const GRAD = 'linear-gradient(135deg,#E3BC5B 0%,#C0922B 55%,#8A6414 100%)';
const round = (disabled = false): React.CSSProperties => ({ width: 34, height: 34, borderRadius: 999, border: `1.5px solid ${disabled ? '#D5DCE6' : ORANGE}`, background: '#fff', color: disabled ? '#B6C0CE' : ORANGE, fontSize: 20, lineHeight: 1, fontWeight: 800, cursor: disabled ? 'default' : 'pointer', display: 'grid', placeItems: 'center', padding: 0, fontFamily: 'inherit', flex: '0 0 auto' });

export function CartPage() {
  const lang: Lang = useParams().lang === 'en' ? 'en' : 'ar'; const en = lang === 'en'; const t = (a: string, e: string) => (en ? e : a);
  const w = useViewportWidth(); const mob = w < 820; const nav = useNavigate();
  const [cart, setCart] = useState<CartRes | null>(null); const [busy, setBusy] = useState(0); const [err, setErr] = useState('');
  const signed = !!getSession();
  const load = () => api<CartRes>('/buyer/cart').then((c) => { setCart(c); window.dispatchEvent(new CustomEvent('exeu-cart', { detail: c.items.length })); }).catch(() => setCart({ items: [], total: 0 }));
  useEffect(() => { if (signed) load(); else setCart({ items: [], total: 0 }); }, [signed]); // eslint-disable-line
  const setQty = async (l: Line, q: number) => {
    if (q < 1 || busy) return; setBusy(l.id); setErr('');
    try { await api('/buyer/cart', { method: 'POST', body: { productId: l.product.id, quantity: q } }); await load(); } catch (e) { setErr(String((e as Error).message || t('تعذّر تحديث الكمية.', 'Could not update the quantity.'))); } finally { setBusy(0); }
  };
  const remove = async (l: Line) => { if (busy) return; setBusy(l.id); try { await api(`/buyer/cart/${l.id}`, { method: 'DELETE' }); await load(); } catch { setErr(t('تعذّر حذف المنتج.', 'Could not remove the item.')); } finally { setBusy(0); } };
  const items = cart?.items ?? []; const count = items.reduce((a, l) => a + l.quantity, 0);
  const total = items.reduce((a, l) => a + l.product.priceMin * l.quantity, 0);
  const groups = new Map<string, Line[]>(); items.forEach((l) => { const k = en ? l.product.supplierNameEn : l.product.supplierNameAr; groups.set(k, [...(groups.get(k) ?? []), l]); });
  const cartIc = <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke={ORANGE} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 4h2l2.4 11h10.2L20 7H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01" /></svg>;
  return (
    <SiteShell lang={lang}>
      <div data-testid="cart-page" style={{ maxWidth: 1180, margin: '0 auto', padding: mob ? '14px 12px 110px' : '22px 24px 50px' }}>
        <h1 style={{ color: NAVY, fontSize: mob ? 24 : 28, margin: '0 0 6px' }}>{t('سلة المشتريات', 'Shopping cart')}</h1>
        {cart && items.length > 0 && <div style={{ color: MUTED, fontSize: 14, marginBottom: 14 }}>{en ? `${items.length} product${items.length === 1 ? '' : 's'} from ${groups.size} supplier${groups.size === 1 ? '' : 's'}` : `${items.length} منتج من ${groups.size} مورد`}</div>}
        {err && <div role="alert" style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 14px', borderRadius: 12, marginBottom: 12 }}>{err}</div>}
        {!cart && <div style={{ color: MUTED, padding: 30, textAlign: 'center' }}>…</div>}
        {cart && items.length === 0 && (
          <div data-testid="cart-empty" style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 22, padding: mob ? '38px 18px' : '56px 24px', textAlign: 'center', boxShadow: '0 10px 30px rgba(10,50,112,.06)' }}>
            <div style={{ width: 96, height: 96, borderRadius: 999, margin: '0 auto 16px', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle at 50% 35%,#FFE9DC,#FFF6F0)', boxShadow: 'inset 0 0 0 1.5px #FFD2B8' }}>{cartIc}</div>
            <div style={{ fontWeight: 800, fontSize: 21, color: NAVY }}>{signed ? t('سلتك فاضية', 'Your cart is empty') : t('سجّل الدخول لعرض السلة', 'Sign in to see your cart')}</div>
            <p style={{ color: MUTED, margin: '8px auto 18px', maxWidth: 380, lineHeight: 1.8 }}>{signed ? t('ابدأ بإضافة منتجات من الموردين الموثّقين، وهتلاقيها هنا.', 'Add products from verified suppliers and they will show up here.') : t('سجّل دخولك علشان تشوف المنتجات اللي أضفتها.', 'Sign in to see the products you added.')}</p>
            <Link to={signed ? `/${lang}/products` : `/${lang}/sign-in`} style={{ display: 'inline-block', background: GRAD, color: '#fff', textDecoration: 'none', fontWeight: 800, padding: '13px 30px', borderRadius: 14, boxShadow: '0 8px 20px rgba(192,146,43,.35)' }}>{signed ? t('تصفح المنتجات', 'Browse products') : t('تسجيل الدخول', 'Sign in')}</Link>
          </div>
        )}
        {cart && items.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: mob ? '1fr' : '1.7fr 1fr', gap: 18, alignItems: 'start' }}>
            <div style={{ display: 'grid', gap: 14, minWidth: 0 }}>
              {[...groups.entries()].map(([sup, ls]) => (
                <div key={sup} style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 18, overflow: 'hidden', boxShadow: '0 6px 22px rgba(10,50,112,.06)' }}>
                  <div style={{ background: `linear-gradient(135deg,${NAVY},#17497D)`, color: '#fff', padding: '10px 16px', fontWeight: 800, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 8, borderBottom: `3px solid ${ORANGE}` }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFB27A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 21V9l9-6 9 6v12M9 21v-6h6v6" /></svg><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{sup}</span></div>
                  {ls.map((l, i) => { const p = l.product; const off = busy === l.id; return (
                    <div key={l.id} data-testid="cart-line" style={{ display: 'flex', gap: 12, padding: mob ? 12 : 16, borderTop: i ? `1px solid ${LINE}` : 0, opacity: off ? .6 : 1, flexWrap: mob ? 'wrap' : 'nowrap', alignItems: 'center' }}>
                      <Link to={`/${lang}/product-detail?id=${p.id}`} style={{ width: mob ? 78 : 92, height: mob ? 78 : 92, borderRadius: 14, overflow: 'hidden', background: BG, flex: '0 0 auto', display: 'block' }}><ProductThumb imageUrl={p.imageUrl} lang={lang} title={en ? p.titleEn : p.titleAr} seed={p.id} /></Link>
                      <div style={{ flex: 1, minWidth: mob ? 'calc(100% - 100px)' : 180 }}>
                        <Link to={`/${lang}/product-detail?id=${p.id}`} style={{ color: INK, textDecoration: 'none', fontWeight: 800, fontSize: 15, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{en ? p.titleEn : p.titleAr}</Link>
                        <div data-testid="cart-calc" style={{ color: MUTED, fontSize: 13.5, marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'baseline' }}><span>{egp(p.priceMin, lang)}</span><span>×</span><span>{l.quantity}</span><span>=</span><b style={{ color: ORANGE, fontSize: 15 }}>{egp(p.priceMin * l.quantity, lang)}</b></div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginInlineStart: mob ? 'auto' : 0 }} dir="ltr">
                        <button aria-label={t('إنقاص', 'Decrease')} disabled={l.quantity <= 1 || off} onClick={() => void setQty(l, l.quantity - 1)} style={round(l.quantity <= 1 || off)}>−</button>
                        <span aria-label={t('الكمية', 'Quantity')} style={{ minWidth: 46, textAlign: 'center', background: BG, border: `1px solid ${LINE}`, borderRadius: 999, padding: '6px 10px', fontWeight: 800, color: NAVY }}>{l.quantity}</span>
                        <button aria-label={t('زيادة', 'Increase')} disabled={off} onClick={() => void setQty(l, l.quantity + 1)} style={round(off)}>+</button>
                      </div>
                      <button aria-label={t('حذف', 'Remove')} title={t('حذف', 'Remove')} disabled={off} onClick={() => void remove(l)} style={{ border: 0, background: '#FEF2F2', width: 36, height: 36, borderRadius: 999, cursor: 'pointer', display: 'grid', placeItems: 'center', flex: '0 0 auto' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg></button>
                    </div>); })}
                </div>
              ))}
            </div>
            <div data-testid="cart-summary" style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 18, padding: 18, boxShadow: '0 10px 30px rgba(10,50,112,.08)', position: mob ? 'static' : 'sticky', top: 150 }}>
              <b style={{ fontSize: 18, color: NAVY }}>{t('ملخص الطلب', 'Order summary')}</b>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 6px', color: '#3B4A60', fontSize: 14.5 }}><span>{t('عدد القطع', 'Items')}</span><b>{count}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#3B4A60', fontSize: 14.5 }}><span>{t('المجموع', 'Subtotal')}</span><b>{egp(total, lang)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '14px 0', marginTop: 6, borderTop: `1px dashed ${LINE}`, fontSize: 18 }}><b>{t('الإجمالي', 'Total')}</b><b style={{ color: ORANGE, fontSize: 24 }}>{egp(total, lang)}</b></div>
              <button onClick={() => nav(`/${lang}/checkout`)} style={{ width: '100%', border: 0, background: GRAD, color: '#fff', fontWeight: 800, fontSize: 16, padding: '14px 18px', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 8px 20px rgba(192,146,43,.38)' }}>{t('متابعة إلى إتمام الطلب', 'Continue to checkout')}</button>
              <Link to={`/${lang}/products`} style={{ display: 'block', textAlign: 'center', marginTop: 12, color: NAVY, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>{t('متابعة التسوق', 'Continue shopping')}</Link>
            </div>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
